import { GoalService } from './goal.service';

describe('GoalService', () => {
  const makePrisma = () => ({
    studyGoal: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
    },
    userStats: { findUnique: jest.fn() },
    practiceSession: { findMany: jest.fn() },
  });

  it('deactivates existing active goals before creating a new goal', async () => {
    const prisma = makePrisma();
    prisma.studyGoal.updateMany.mockResolvedValue({ count: 1 });
    prisma.studyGoal.create.mockResolvedValue({ id: 'g1', weeklyXpTarget: 200, weeklyStudyMinutes: 120 });
    const svc = new GoalService(prisma as any);

    const created = await svc.setGoal('s1', 200, 120);
    expect(prisma.studyGoal.updateMany).toHaveBeenCalledWith({
      where: { userId: 's1', isActive: true },
      data: { isActive: false },
    });
    expect(created.id).toBe('g1');
  });

  it('returns null progress when no active goal exists', async () => {
    const prisma = makePrisma();
    prisma.studyGoal.findFirst.mockResolvedValue(null);
    const svc = new GoalService(prisma as any);

    await expect(svc.getProgress('s1')).resolves.toBeNull();
  });

  it('computes weekly progress and caps percentages at 100%', async () => {
    const prisma = makePrisma();
    prisma.studyGoal.findFirst.mockResolvedValue({ id: 'g1', weeklyXpTarget: 100, weeklyStudyMinutes: 30 });
    prisma.userStats.findUnique.mockResolvedValue({ totalXp: 500 });
    prisma.practiceSession.findMany
      .mockResolvedValueOnce([{ durationSeconds: 2400 }])
      .mockResolvedValueOnce([{ xpEarned: 80 }, { xpEarned: 50 }]);
    const svc = new GoalService(prisma as any);

    const out = await svc.getProgress('s1');
    expect(out?.progress.weeklyXp).toBe(130);
    expect(out?.progress.xpPct).toBe(100);
    expect(out?.progress.weeklyStudyMinutes).toBe(40);
    expect(out?.progress.studyPct).toBe(100);
  });
});
