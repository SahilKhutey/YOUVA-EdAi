import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { configureApp } from '../src/security/configure-app';
import { MANUAL_CHECK, lowerFirst } from '../src/consent/erasure-map';

const USE_REAL_DB = process.env.RUN_REAL_DB_E2E === 'true';

/**
 * In-memory relational stand-in covering the exact Prisma calls used by the MVP launch path
 * when no PostgreSQL instance is attached (RUN_REAL_DB_E2E !== 'true').
 */
function createInMemoryPrisma() {
  let seq = 0;
  const nextId = (p: string) => `${p}-${++seq}`;

  const state = {
    users: [] as any[],
    subjects: [] as any[],
    topics: [] as any[],
    questions: [] as any[],
    practiceSessions: [] as any[],
    userAnswers: [] as any[],
    userTopicMastery: [] as any[],
    teacherClasses: [] as any[],
    teacherClassEnrollments: [] as any[],
    teacherStudentAssignments: [] as any[],
    teacherInterventions: [] as any[],
    consentRecords: [] as any[],
    userStats: [] as any[],
    badges: [] as any[],
    userBadges: [] as any[],
    mistakeLogs: [] as any[],
    studyGoals: [] as any[],
    notifications: [] as any[],
    digitalClassroomSessions: [] as any[],
    worksheetSubmissions: [] as any[],
  };

  const pick = (row: any, select?: any) => {
    if (!row || !select) return row ? { ...row } : null;
    const out: any = {};
    for (const [k, v] of Object.entries(select)) {
      if (v) out[k] = row[k];
    }
    return out;
  };

  const matchesWhere = (row: any, where: any): boolean => {
    if (!where) return true;
    for (const [k, v] of Object.entries(where)) {
      if (v === undefined) continue;
      if (k === 'session' && typeof v === 'object' && v !== null) {
        const s = state.practiceSessions.find((x) => x.id === row.sessionId);
        if (!s || !matchesWhere(s, v)) return false;
      } else if (k === 'class' && typeof v === 'object' && v !== null) {
        const c = state.teacherClasses.find((x) => x.id === row.classId);
        if (!c || !matchesWhere(c, v)) return false;
      } else if (k === 'worksheet' && typeof v === 'object' && v !== null) {
        return false;
      } else if (v === null) {
        if (row[k] !== null && row[k] !== undefined) return false;
      } else if (typeof v === 'object' && !(v instanceof Date)) {
        if ('in' in v) {
          if (!(v as any).in.includes(row[k])) return false;
        }
      } else {
        if (row[k] !== v) return false;
      }
    }
    return true;
  };

  const makeBasicTable = (arr: any[], prefix: string) => ({
    findMany: async ({ where, select, orderBy, include }: any = {}) => {
      let rows = arr.filter((r) => matchesWhere(r, where));
      if (orderBy?.createdAt === 'desc') rows = [...rows].sort((a, b) => b.createdAt - a.createdAt);
      if (orderBy?.startTime === 'desc') rows = [...rows].sort((a, b) => b.startTime - a.startTime);
      if (orderBy?.startTime === 'asc') rows = [...rows].sort((a, b) => a.startTime - b.startTime);
      if (orderBy?.masteryProbability === 'asc') rows = [...rows].sort((a, b) => a.masteryProbability - b.masteryProbability);
      return rows.map((r) => {
        const base = select ? pick(r, select) : { ...r };
        if (include?.enrollments) {
          base.enrollments = state.teacherClassEnrollments
            .filter((e) => e.classId === r.id)
            .map((e) => ({
              ...e,
              student: pick(state.users.find((u) => u.id === e.studentId), include.enrollments.include?.student?.select),
            }));
        }
        if (include?.answers) {
          base.answers = state.userAnswers
            .filter((a) => a.sessionId === r.id)
            .map((a) => ({
              ...a,
              question: include.answers.include?.question
                ? state.questions.find((q) => q.id === a.questionId)
                : undefined,
            }));
        }
        if (include?.topic) {
          const t = state.topics.find((x) => x.id === r.topicId);
          base.topic = t ? { ...t, ...(include.topic.include?.subject ? { subject: state.subjects.find((s) => s.id === t.subjectId) } : {}) } : null;
        }
        if (include?.topics) {
          base.topics = state.topics.filter((t) => t.subjectId === r.id);
        }
        if (include?.questions) {
          base.questions = state.questions
            .filter((q) => q.topicId === r.id && matchesWhere(q, include.questions.where))
            .map((q) => pick(q, include.questions.select));
        }
        if (include?.practiceSessions) {
          base.practiceSessions = state.practiceSessions.filter(
            (s) => s.topicId === r.id && matchesWhere(s, include.practiceSessions.where),
          );
        }
        if (include?.subject) {
          base.subject = state.subjects.find((s) => s.id === r.subjectId);
        }
        return base;
      });
    },
    findFirst: async ({ where, select }: any = {}) => pick(arr.find((r) => matchesWhere(r, where)) ?? null, select),
    findUnique: async ({ where, select, include }: any = {}) => {
      const row = arr.find((r) => {
        if (where.userId_topicId) {
          return r.userId === where.userId_topicId.userId && r.topicId === where.userId_topicId.topicId;
        }
        if (where.classId_studentId) {
          return r.classId === where.classId_studentId.classId && r.studentId === where.classId_studentId.studentId;
        }
        return matchesWhere(r, where);
      });
      if (!row) return null;
      const out = select ? pick(row, select) : { ...row };
      const relations = select ?? include ?? {};
      if (relations.topicMastery) {
        out.topicMastery = state.userTopicMastery
          .filter((m) => m.userId === row.id)
          .map((m) => {
            const t = state.topics.find((x) => x.id === m.topicId);
            return { ...m, topic: t ? { ...t, subject: state.subjects.find((s) => s.id === t.subjectId) } : null };
          });
      }
      if (relations.practiceSessions) {
        out.practiceSessions = state.practiceSessions
          .filter((s) => s.userId === row.id)
          .map((s) => ({
            ...pick(s, relations.practiceSessions.select),
            topic: { title: state.topics.find((t) => t.id === s.topicId)?.title ?? '' },
          }));
      }
      if (relations.mistakeLogs) out.mistakeLogs = [];
      if (relations.badges) out.badges = [];
      if (relations.studentInterventions) {
        out.studentInterventions = state.teacherInterventions.filter((i) => i.studentId === row.id);
      }
      if (relations.subject) {
        out.subject = state.subjects.find((s) => s.id === row.subjectId) ?? null;
      }
      if (relations.stats) out.stats = state.userStats.find((st) => st.userId === row.id) ?? null;
      return out;
    },
    create: async ({ data, select }: any) => {
      if (prefix === 'u' && state.users.some((u) => u.email === data.email)) {
        const err: any = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
      const now = new Date();
      const row = {
        id: data.id ?? nextId(prefix),
        createdAt: data.createdAt ?? now,
        updatedAt: data.updatedAt ?? now,
        ...(prefix === 'ps' ? { startTime: now, endTime: null, isCompleted: false } : {}),
        ...(prefix === 'u' ? { name: null, avatarUrl: null, cognitiveLevel: 'TEEN', gradeLevel: null, onboardingComplete: false } : {}),
        ...(prefix === 'us' ? { totalXp: 0, currentLevel: 1, currentStreak: 0, bestStreak: 0, lastActivityDate: null } : {}),
        ...(prefix === 'cr' ? { revokedAt: null, revokedById: null, erasedAt: null, notes: null } : {}),
        ...data,
      };
      arr.push(row);
      return select ? pick(row, select) : { ...row };
    },
    update: async ({ where, data, select }: any) => {
      const row = arr.find((r) => matchesWhere(r, where));
      if (!row) throw new Error(`Record not found in ${prefix}`);
      Object.assign(row, data, { updatedAt: new Date() });
      return select ? pick(row, select) : { ...row };
    },
    updateMany: async ({ where, data }: any) => {
      let count = 0;
      for (const r of arr) {
        if (matchesWhere(r, where)) {
          Object.assign(r, data);
          count++;
        }
      }
      return { count };
    },
    upsert: async ({ where, create, update }: any) => {
      const existing = arr.find((r) => {
        if (where.classId_studentId) {
          return r.classId === where.classId_studentId.classId && r.studentId === where.classId_studentId.studentId;
        }
        return matchesWhere(r, where);
      });
      if (existing) {
        Object.assign(existing, update);
        return { ...existing };
      }
      const row = { id: nextId(prefix), enrolledAt: new Date(), ...create };
      arr.push(row);
      return { ...row };
    },
    deleteMany: async ({ where }: any = {}) => {
      const before = arr.length;
      for (let i = arr.length - 1; i >= 0; i--) {
        if (matchesWhere(arr[i], where)) arr.splice(i, 1);
      }
      return { count: before - arr.length };
    },
    delete: async ({ where }: any) => {
      const idx = arr.findIndex((r) => matchesWhere(r, where));
      if (idx < 0) throw new Error(`Record not found in ${prefix}`);
      const [removed] = arr.splice(idx, 1);
      return removed;
    },
    count: async ({ where }: any = {}) => arr.filter((r) => matchesWhere(r, where)).length,
  });

  const prisma: any = {
    $connect: async () => undefined,
    $disconnect: async () => undefined,
    ping: async () => true,
    $transaction: async (ops: Promise<any>[]) => Promise.all(ops),
    user: makeBasicTable(state.users, 'u'),
    subject: makeBasicTable(state.subjects, 'sub'),
    topic: makeBasicTable(state.topics, 'top'),
    question: makeBasicTable(state.questions, 'q'),
    practiceSession: makeBasicTable(state.practiceSessions, 'ps'),
    userAnswer: makeBasicTable(state.userAnswers, 'ua'),
    userTopicMastery: makeBasicTable(state.userTopicMastery, 'utm'),
    teacherClass: makeBasicTable(state.teacherClasses, 'tc'),
    teacherClassEnrollment: makeBasicTable(state.teacherClassEnrollments, 'tce'),
    teacherStudentAssignment: makeBasicTable(state.teacherStudentAssignments, 'tsa'),
    teacherIntervention: makeBasicTable(state.teacherInterventions, 'ti'),
    consentRecord: makeBasicTable(state.consentRecords, 'cr'),
    userStats: makeBasicTable(state.userStats, 'us'),
    badge: makeBasicTable(state.badges, 'bg'),
    userBadge: makeBasicTable(state.userBadges, 'ub'),
    mistakeLog: makeBasicTable(state.mistakeLogs, 'ml'),
    studyGoal: makeBasicTable(state.studyGoals, 'sg'),
    notification: makeBasicTable(state.notifications, 'nt'),
    digitalClassroomSession: makeBasicTable(state.digitalClassroomSessions, 'dcs'),
    worksheetSubmission: makeBasicTable(state.worksheetSubmissions, 'ws'),
  };

  // Ensure every MANUAL_CHECK table referenced by ConsentService.eraseStudent exists on the mock.
  for (const rule of MANUAL_CHECK) {
    const key = lowerFirst(rule.model);
    if (!prisma[key]) prisma[key] = makeBasicTable([], key);
  }

  return prisma;
}

describe('MVP launch flow (e2e HTTP)', () => {
  let app: NestExpressApplication;
  let prisma: any;
  let teacherEmail = '';
  let otherTeacherEmail = '';
  let adminEmail = '';
  let studentEmail = '';
  let studentId = '';
  let studentToken = '';
  let teacherToken = '';
  let otherTeacherToken = '';
  let adminToken = '';
  let subjectId = '';
  let topicId = '';
  let classId = '';

  const staffPassword = 'StrongTestPassword!123';
  const studentPassword = 'StudentTestPassword!123';

  beforeAll(async () => {
    process.env.JWT_SECRET = 'mvp-e2e-jwt-secret-at-least-32-chars-long';
    process.env.QUESTION_SOURCE = 'BANK';
    process.env.REQUIRE_CONSENT = 'true';
    process.env.ENABLE_AI_FEATURES = 'false';
    process.env.ENABLE_FORUM = 'false';
    process.env.ENABLE_SHARED_BOARD = 'false';
    process.env.ALLOW_PUBLIC_REGISTRATION = 'true';
    process.env.CORS_ORIGINS = 'http://localhost:3000';

    const builder = Test.createTestingModule({ imports: [AppModule] });
    if (!USE_REAL_DB) {
      builder.overrideProvider(PrismaService).useValue(createInMemoryPrisma());
    }
    const moduleFixture: TestingModule = await builder.compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app, process.env);
    await app.init();

    prisma = app.get(PrismaService);

    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    teacherEmail = `e2e-teacher-${suffix}@example.test`;
    otherTeacherEmail = `e2e-teacher2-${suffix}@example.test`;
    adminEmail = `e2e-admin-${suffix}@example.test`;
    studentEmail = `e2e-student-${suffix}@example.test`;

    const hash = await bcrypt.hash(staffPassword, 10);
    await prisma.user.create({ data: { email: teacherEmail, password: hash, role: 'TEACHER', name: 'Test Teacher' } });
    await prisma.user.create({ data: { email: otherTeacherEmail, password: hash, role: 'TEACHER', name: 'Other Teacher' } });
    await prisma.user.create({ data: { email: adminEmail, password: hash, role: 'ADMIN', name: 'Test Admin' } });

    const subject = await prisma.subject.create({
      data: { name: `E2E Math ${suffix}`, description: 'E2E test subject' },
    });
    subjectId = subject.id;
    const topic = await prisma.topic.create({
      data: { subjectId, title: `E2E One-Step Equations ${suffix}`, description: 'Linear basics', order: 1 },
    });
    topicId = topic.id;

    // 8 reviewed BANK items spanning easy (0.2) to hard (0.9), plus 1 unreviewed AI item that must never be served.
    const items = [
      { d: 0.2, c: 'x + 1 = 3', a: '2' },
      { d: 0.25, c: 'x + 2 = 5', a: '3' },
      { d: 0.5, c: 'x - 4 = 6', a: '10' },
      { d: 0.5, c: '2x = 8', a: '4' },
      { d: 0.5, c: '3x = 12', a: '4' },
      { d: 0.55, c: 'x / 2 = 5', a: '10' },
      { d: 0.85, c: '-3x = 15', a: '-5' },
      { d: 0.9, c: 'x / -4 = 3', a: '-12' },
    ];
    for (const it of items) {
      await prisma.question.create({
        data: {
          topicId,
          content: it.c,
          type: 'MCQ',
          difficulty: it.d,
          options: JSON.stringify([it.a, '0', '99', '-99']),
          correctAnswer: it.a,
          explanation: `Answer is ${it.a}.`,
          source: 'BANK',
        },
      });
    }
    await prisma.question.create({
      data: {
        topicId,
        content: 'AI-only question must never appear',
        type: 'MCQ',
        difficulty: 0.5,
        options: JSON.stringify(['A', 'B', 'C', 'D']),
        correctAnswer: 'A',
        explanation: 'AI',
        source: 'AI',
      },
    });
  }, 60_000);

  afterAll(async () => {
    if (USE_REAL_DB && prisma) {
      await prisma.userAnswer.deleteMany({ where: { question: { topicId } } });
      await prisma.practiceSession.deleteMany({ where: { topicId } });
      await prisma.teacherIntervention.deleteMany({ where: { studentId } });
      await prisma.userTopicMastery.deleteMany({ where: { topicId } });
      await prisma.teacherClassEnrollment.deleteMany({ where: { classId } });
      await prisma.teacherClass.deleteMany({ where: { id: classId } });
      await prisma.consentRecord.deleteMany({ where: { studentId } });
      await prisma.question.deleteMany({ where: { topicId } });
      await prisma.topic.deleteMany({ where: { id: topicId } });
      await prisma.subject.deleteMany({ where: { id: subjectId } });
      await prisma.user.deleteMany({
        where: {
          OR: [
            { id: studentId },
            { email: { in: [teacherEmail, otherTeacherEmail, adminEmail, studentEmail] } },
          ],
        },
      });
    }
    if (app) await app.close();
  });

  it('runs the full student, teacher, consent, override, export, revoke, and erase flow', async () => {
    const http = app.getHttpServer();

    // 0. Health & readiness endpoints are public, include x-request-id, and expose no secrets.
    const health = await request(http).get('/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.questionSource).toBe('BANK');
    expect(health.body.aiFeaturesEnabled).toBe(false);
    expect(health.headers['x-request-id']).toBeTruthy();

    const ready = await request(http).get('/health/ready').expect(200);
    expect(ready.body).toEqual({ status: 'ready', db: 'up' });

    // 1. Public registration always creates a STUDENT and strips password hash.
    const reg = await request(http)
      .post('/auth/register')
      .send({ email: studentEmail, password: studentPassword, name: 'Fake Student', role: 'ADMIN' })
      .expect(201);
    expect(reg.body.user.role).toBe('STUDENT');
    expect(reg.body.user.password).toBeUndefined();
    studentToken = reg.body.access_token;
    studentId = reg.body.user.id;

    // 2. GET /users/me never returns the password hash.
    const me = await request(http)
      .get('/users/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(me.body.password).toBeUndefined();
    expect(me.body.email).toBe(studentEmail);

    // 3. PATCH /users/profile validates passwords and rejects role escalation.
    await request(http)
      .patch('/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ password: '123' })
      .expect(400);

    const updatedProfile = await request(http)
      .patch('/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Updated Fake Student', role: 'ADMIN', gradeLevel: '8' })
      .expect(200);
    expect(updatedProfile.body.role).toBe('STUDENT');
    expect(updatedProfile.body.name).toBe('Updated Fake Student');
    expect(updatedProfile.body.password).toBeUndefined();

    // 4. Pilot-disabled AI and forum endpoints stay closed.
    await request(http).get('/analytics/ai-report').set('Authorization', `Bearer ${studentToken}`).expect(403);
    await request(http).post('/assessment/start').set('Authorization', `Bearer ${studentToken}`).send({ topicId }).expect(403);
    await request(http).get('/forum/home').set('Authorization', `Bearer ${studentToken}`).expect(403);

    // 5. Log in as teacher, other teacher, and admin.
    const tLogin = await request(http).post('/auth/login').send({ email: teacherEmail, password: staffPassword }).expect(201);
    teacherToken = tLogin.body.access_token;
    const t2Login = await request(http).post('/auth/login').send({ email: otherTeacherEmail, password: staffPassword }).expect(201);
    otherTeacherToken = t2Login.body.access_token;
    const aLogin = await request(http).post('/auth/login').send({ email: adminEmail, password: staffPassword }).expect(201);
    adminToken = aLogin.body.access_token;

    // 6. Student sees inactive consent status and cannot start practice without active consent.
    const myConsentBefore = await request(http)
      .get('/consent/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(myConsentBefore.body.active).toBe(false);

    await request(http)
      .post('/practice/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ topicId })
      .expect(403);

    // 7. Teacher creates a class, cannot enroll admin, enrolls student by email.
    const cls = await request(http)
      .post('/teacher/classes')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'E2E Math Class', subject: 'Mathematics', gradeLevel: '8' })
      .expect(201);
    classId = cls.body.id;

    await request(http)
      .post(`/teacher/classes/${classId}/enroll`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ emails: [adminEmail] })
      .expect(400);

    await request(http)
      .post(`/teacher/classes/${classId}/enroll`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ emails: [studentEmail] })
      .expect(200);

    // Unrelated teacher still cannot view student detail.
    await request(http)
      .get(`/teacher-analytics/student/${studentId}`)
      .set('Authorization', `Bearer ${otherTeacherToken}`)
      .expect(403);

    // 8. Teacher records consent.
    await request(http)
      .post('/consent')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        studentId,
        guardianName: 'Test Guardian',
        guardianRelation: 'legal guardian',
        formVersion: 'pilot-v1',
        signedAt: new Date(Date.now() - 86_400_000).toISOString(),
        notes: 'E2E synthetic consent',
      })
      .expect(201);

    // 9. Student starts a quiz -> BANK items only, no answer key exposed.
    const quiz1 = await request(http)
      .post('/practice/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ topicId })
      .expect(201);
    expect(quiz1.body.questions).toHaveLength(5);
    expect(quiz1.body.questions.some((q: any) => q.content.includes('AI-only'))).toBe(false);
    expect(quiz1.body.questions[0].correctAnswer).toBeUndefined();

    // 10. Student submits quiz; duplicate submission returns 409.
    const answers = quiz1.body.questions.map((q: any) => ({ questionId: q.id, answer: q.options[0] }));
    const sub = await request(http)
      .post('/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: quiz1.body.sessionId, answers })
      .expect(201);
    expect(sub.body.total).toBe(5);
    expect(sub.body.results).toHaveLength(5);

    await request(http)
      .post('/practice/submit')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ sessionId: quiz1.body.sessionId, answers })
      .expect(409);

    // 11. Teacher sees targetDifficulty on student detail and overrides it to 0.2.
    const detail = await request(http)
      .get(`/teacher-analytics/student/${studentId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    expect(detail.body.topicMastery[0].targetDifficulty).toBeDefined();

    const ov = await request(http)
      .post(`/teacher/students/${studentId}/topics/${topicId}/difficulty`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ value: 0.2, reason: 'E2E test: lower difficulty for practice' })
      .expect(201);
    expect(ov.body.current).toBe(0.2);

    // 12. Next quiz prioritizes unseen easy items near 0.2.
    const quiz2 = await request(http)
      .post('/practice/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ topicId })
      .expect(201);
    expect(quiz2.body.questions.some((q: any) => q.content === 'x + 1 = 3' || q.content === 'x + 2 = 5')).toBe(true);

    // 13. Teacher exports student data.
    const exp = await request(http)
      .get(`/consent/student/${studentId}/export`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    expect(exp.body.sessions.length).toBeGreaterThanOrEqual(2);
    expect(exp.body.consentRecords).toHaveLength(1);

    // 14. Teacher revokes consent -> student is blocked again.
    await request(http)
      .post(`/consent/student/${studentId}/revoke`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(201);
    await request(http)
      .post('/practice/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ topicId })
      .expect(403);

    // 15. Teacher cannot erase; Admin erases and retains consent proof.
    await request(http)
      .post(`/consent/student/${studentId}/erase`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ confirm: 'ERASE' })
      .expect(403);

    const erased = await request(http)
      .post(`/consent/student/${studentId}/erase`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ confirm: 'ERASE' })
      .expect(201);
    expect(erased.body.studentId).toBe(studentId);
    expect(erased.body.deletedFrom).toContain('PracticeSession');

    const consentAfter = await request(http)
      .get(`/consent/student/${studentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(consentAfter.body[0].erasedAt).toBeTruthy();

    // 16. Teacher pilot report and class delete succeed cleanly.
    const report = await request(http)
      .get(`/teacher-analytics/pilot-report/${topicId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    expect(report.body.topic.id).toBe(topicId);

    await request(http)
      .delete(`/teacher/classes/${classId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
  });
});
