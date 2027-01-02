import { NotFoundException } from '@nestjs/common';
import { TeacherAnalyticsService } from './teacher-analytics.service';

describe('TeacherAnalyticsService', () => {
  const makePrisma = () => ({
    subject: { findMany: jest.fn() },
    userTopicMastery: { findMany: jest.fn() },
    engagementLog: { findMany: jest.fn() },
    user: { count: jest.fn(), findMany: jest.fn(), findUnique: jest.fn() },
    topic: { findUnique: jest.fn() },
    practiceSession: { findMany: jest.fn() },
    userAnswer: { findMany: jest.fn() },
    question: { findMany: jest.fn() },
    teacherIntervention: { findMany: jest.fn() },
    consentRecord: { findMany: jest.fn() },
    generatedContent: { findMany: jest.fn() },
    worksheet: { findMany: jest.fn() },
  });

  it('computes cohort overview mastery, engagement, and counts', async () => {
    const prisma = makePrisma();
    prisma.subject.findMany.mockResolvedValue([
      { id: 'sub1', name: 'Math', topics: [{ id: 't1' }] },
      { id: 'sub2', name: 'Science', topics: [{ id: 't2' }] },
    ]);
    prisma.userTopicMastery.findMany.mockResolvedValue([
      { topicId: 't1', masteryProbability: 0.6 },
      { topicId: 't1', masteryProbability: 0.8 },
    ]);
    prisma.engagementLog.findMany.mockResolvedValue([
      { topicId: 't1', finalEngagementScore: 0.75 },
    ]);
    prisma.user.count.mockResolvedValueOnce(1).mockResolvedValueOnce(2);

    const svc = new TeacherAnalyticsService(prisma as any);
    const out = await svc.getCohortOverview(['s1', 's2']);

    expect(out.subjectMastery).toEqual([
      { subject: 'Math', avgMastery: 70 },
      { subject: 'Science', avgMastery: 0 },
    ]);
    expect(out.subjectEngagement).toEqual([
      { subject: 'Math', avgEngagement: 0.75 },
      { subject: 'Science', avgEngagement: 0 },
    ]);
    expect(out.activeStudentCount).toBe(1);
    expect(out.totalStudentCount).toBe(2);
  });

  it('maps getAllStudents defaults and exports RFC-4180 escaped CSV', async () => {
    const prisma = makePrisma();
    prisma.user.findMany.mockResolvedValue([
      {
        id: 's1',
        name: 'Doe, "Alex"',
        email: 'alex@example.test',
        createdAt: new Date('2026-01-10T00:00:00Z'),
        stats: null,
        topicMastery: [{ masteryProbability: 0.5 }, { masteryProbability: 0.9 }],
      },
    ]);

    const svc = new TeacherAnalyticsService(prisma as any);
    const students = await svc.getAllStudents(['s1']);
    expect(students[0]).toMatchObject({
      totalXp: 0,
      currentLevel: 1,
      currentStreak: 0,
      avgMastery: 70,
    });

    const csv = await svc.exportStudentsCsv(['s1']);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('Name,Email,Joined,Level,Total XP,Current Streak,Avg Mastery %');
    expect(lines[1]).toContain('"Doe, ""Alex"""');
  });

  it('maps difficultyState to targetDifficulty in getStudentDetail and returns null if missing', async () => {
    const prisma = makePrisma();
    const svc = new TeacherAnalyticsService(prisma as any);

    prisma.user.findUnique.mockResolvedValueOnce(null);
    expect(await svc.getStudentDetail('ghost')).toBeNull();

    prisma.user.findUnique.mockResolvedValueOnce({
      id: 's1',
      name: 'Fake Student',
      topicMastery: [{ topicId: 't1', difficultyState: 0.35, masteryProbability: 0.4 }],
    });
    const detail = await svc.getStudentDetail('s1');
    expect(detail?.topicMastery[0].targetDifficulty).toBe(0.35);
  });

  it('throws NotFoundException when pilot report topic is missing', async () => {
    const prisma = makePrisma();
    prisma.topic.findUnique.mockResolvedValue(null);
    const svc = new TeacherAnalyticsService(prisma as any);

    await expect(svc.getPilotReport('missing', ['s1'])).rejects.toThrow(NotFoundException);
  });

  it('builds scoped pilot report with missing consent count and item flags', async () => {
    const prisma = makePrisma();
    prisma.topic.findUnique.mockResolvedValue({
      id: 't1',
      title: 'One-Step Equations',
      subject: { id: 'sub1', name: 'Math' },
    });
    prisma.practiceSession.findMany.mockResolvedValue([
      {
        id: 'ps1',
        userId: 's1',
        score: 40,
        startTime: new Date('2026-01-01T10:00:00Z'),
        endTime: new Date('2026-01-01T10:10:00Z'),
        durationSeconds: 600,
        servedQuestionIds: JSON.stringify(['q1']),
      },
      {
        id: 'ps2',
        userId: 's1',
        score: 80,
        startTime: new Date('2026-01-02T10:00:00Z'),
        endTime: new Date('2026-01-02T10:05:00Z'),
        durationSeconds: 300,
        servedQuestionIds: JSON.stringify(['q1']),
      },
    ]);
    prisma.question.findMany.mockResolvedValue([
      { id: 'q1', content: 'x + 1 = 3', difficulty: 0.3, correctAnswer: '2' },
    ]);
    prisma.userAnswer.findMany.mockResolvedValue([
      { sessionId: 'ps1', questionId: 'q1', answer: '0', isCorrect: false },
      { sessionId: 'ps2', questionId: 'q1', answer: '2', isCorrect: true },
    ]);
    prisma.teacherIntervention.findMany.mockResolvedValue([
      { teacherId: 't1', studentId: 's1' },
    ]);
    prisma.consentRecord.findMany.mockResolvedValue([]);
    prisma.user.findMany.mockResolvedValue([{ id: 's1', name: 'Student One' }]);

    const svc = new TeacherAnalyticsService(prisma as any);
    const report = await svc.getPilotReport('t1', ['s1', 's2']);

    expect(report.totals.enrolledStudents).toBe(2);
    expect(report.totals.sessionsStarted).toBe(2);
    expect(report.totals.sessionsCompleted).toBe(2);
    expect(report.totals.improvedCount).toBe(1);
    expect(report.totals.overrideCount).toBe(1);
    expect(report.totals.studentsWithoutConsent).toBe(1);
    expect(report.students[0]).toMatchObject({ name: 'Student One', sessions: 2, delta: 40 });
    expect(report.items[0].id).toBe('q1');
  });
});
