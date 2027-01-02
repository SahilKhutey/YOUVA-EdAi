import { ForbiddenException } from '@nestjs/common';
import { TeacherAnalyticsController } from './teacher-analytics.controller';
import { TeacherAnalyticsService } from './teacher-analytics.service';

const req = (id = 't1', role = 'TEACHER') => ({ user: { id, userId: id, role } });

describe('teacher analytics are limited to the teacher\'s own students', () => {
  function setup(scoped: string[] = ['s1', 's2']) {
    const service: any = {
      getCohortOverview: jest.fn(async () => ({})), getAllStudents: jest.fn(async () => []),
      getStudentDetail: jest.fn(async () => ({})), exportStudentsCsv: jest.fn(async () => 'a,b'),
    };
    const scope: any = {
      getScopedStudentIds: jest.fn(async () => scoped),
      assertTeacherStudentScope: jest.fn(async (_t: string, s: string) => { if (!scoped.includes(s)) throw new ForbiddenException(); return true; }),
    };
    return { service, scope, ctrl: new TeacherAnalyticsController(service, scope) };
  }

  it('passes only the scoped student ids to the cohort overview, the list and the CSV export', async () => {
    const { ctrl, service, scope } = setup(['s1', 's2']);
    await ctrl.getCohortOverview(req());
    await ctrl.getAllStudents(req());
    const res: any = { set: jest.fn(), send: jest.fn() };
    await ctrl.exportCsv(req(), res);
    expect(scope.getScopedStudentIds).toHaveBeenCalledWith('t1');
    expect(service.getCohortOverview).toHaveBeenCalledWith(['s1', 's2']);
    expect(service.getAllStudents).toHaveBeenCalledWith(['s1', 's2']);
    expect(service.exportStudentsCsv).toHaveBeenCalledWith(['s1', 's2']);
  });

  it('refuses a student detail outside the teacher\'s scope and never queries it', async () => {
    const { ctrl, service } = setup(['s1']);
    await expect(ctrl.getStudentDetail(req(), 's9')).rejects.toBeInstanceOf(ForbiddenException);
    expect(service.getStudentDetail).not.toHaveBeenCalled();
    await ctrl.getStudentDetail(req(), 's1');
    expect(service.getStudentDetail).toHaveBeenCalledWith('s1');
  });

  it('the service restricts every query it runs to the given ids', async () => {
    const calls: any = {};
    const prisma: any = {
      subject: { findMany: jest.fn(async () => []) },
      userTopicMastery: { findMany: jest.fn(async (a: any) => { calls.mastery = a.where; return []; }) },
      engagementLog: { findMany: jest.fn(async (a: any) => { calls.engagement = a.where; return []; }) },
      user: {
        count: jest.fn(async (a: any) => { (calls.counts ||= []).push(a.where); return 0; }),
        findMany: jest.fn(async (a: any) => { calls.students = a.where; return []; }),
      },
    };
    const svc = new TeacherAnalyticsService(prisma);
    await svc.getCohortOverview(['s1']);
    await svc.getAllStudents(['s1']);
    expect(calls.mastery).toEqual({ userId: { in: ['s1'] } });
    expect(calls.engagement).toEqual({ userId: { in: ['s1'] } });
    expect(calls.counts.every((w: any) => w.id.in[0] === 's1')).toBe(true);
    expect(calls.students).toEqual({ role: 'STUDENT', id: { in: ['s1'] } });
  });

  it('a teacher with no students sees an empty cohort, not everyone', async () => {
    const calls: any[] = [];
    const prisma: any = {
      user: { findMany: jest.fn(async (a: any) => { calls.push(a.where); return []; }) },
    };
    await new TeacherAnalyticsService(prisma).getAllStudents([]);
    expect(calls[0]).toEqual({ role: 'STUDENT', id: { in: [] } });
  });

  it('maps difficultyState to targetDifficulty in getStudentDetail', async () => {
    const prisma: any = {
      user: {
        findUnique: jest.fn(async () => ({
          id: 's1',
          name: 'Student One',
          topicMastery: [
            { id: 'm1', difficultyState: 0.75, masteryProbability: 0.4, topic: { id: 't1', title: 'Equations', subject: { name: 'Math' } } },
          ],
          practiceSessions: [],
          mistakeLogs: [],
          badges: [],
        })),
      },
    };
    const detail = await new TeacherAnalyticsService(prisma).getStudentDetail('s1');
    expect(detail?.topicMastery[0].targetDifficulty).toBe(0.75);
    expect(detail?.topicMastery[0].difficultyState).toBe(0.75);
  });

  it('getPilotReport computes scoped metrics and item flags using pilot-metrics helpers', async () => {
    const t0 = new Date('2026-10-01T10:00:00Z');
    const t1 = new Date('2026-10-02T10:00:00Z');
    const prisma: any = {
      topic: { findUnique: jest.fn(async () => ({ id: 't1', title: 'Equations', subject: { id: 'sub1', name: 'Math' } })) },
      practiceSession: {
        findMany: jest.fn(async ({ where }: any) => {
          expect(where.userId).toEqual({ in: ['s1'] });
          return [
            { id: 'ps1', userId: 's1', score: 40, startTime: t0, endTime: t0, durationSeconds: 300, servedQuestionIds: '["q1"]' },
            { id: 'ps2', userId: 's1', score: 80, startTime: t1, endTime: t1, durationSeconds: 300, servedQuestionIds: '["q1"]' },
          ];
        }),
      },
      userAnswer: { findMany: jest.fn(async () => []) },
      question: { findMany: jest.fn(async () => [{ id: 'q1', content: 'Q1', difficulty: 0.5, correctAnswer: 'A' }]) },
      teacherIntervention: { findMany: jest.fn(async () => [{ teacherId: 'teacher1', studentId: 's1' }]) },
      consentRecord: { findMany: jest.fn(async () => [{ studentId: 's1' }]) },
      user: { findMany: jest.fn(async () => [{ id: 's1', name: 'Student One' }]) },
    };

    const report = await new TeacherAnalyticsService(prisma).getPilotReport('t1', ['s1']);
    expect(report.totals).toMatchObject({
      enrolledStudents: 1,
      sessionsStarted: 2,
      sessionsCompleted: 2,
      completionRate: 1,
      improvedCount: 1,
      improvedEligible: 1,
      overrideCount: 1,
      studentsWithoutConsent: 0,
    });
    expect(report.students[0]).toMatchObject({ pseudonym: 'S1', name: 'Student One', firstScore: 40, lastScore: 80, delta: 40 });
  });
});
