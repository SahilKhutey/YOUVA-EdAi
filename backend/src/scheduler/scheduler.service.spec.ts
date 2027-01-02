import { SchedulerService } from './scheduler.service';

describe('SchedulerService', () => {
  const makePrisma = () => ({
    studySession: {
      findMany: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  });

  it('lists and creates study sessions scoped to userId', async () => {
    const prisma = makePrisma();
    prisma.studySession.findMany.mockResolvedValue([{ id: 'ss1' }]);
    prisma.studySession.create.mockResolvedValue({ id: 'ss2' });
    const svc = new SchedulerService(prisma as any);
    const when = new Date('2026-02-01T14:00:00Z');

    await svc.findAll('u1');
    expect(prisma.studySession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'u1' }, orderBy: { scheduledAt: 'asc' } }),
    );

    await svc.create('u1', 't1', 'Review Equations', when, 30, 'Focus on signs');
    expect(prisma.studySession.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          userId: 'u1',
          topicId: 't1',
          title: 'Review Equations',
          scheduledAt: when,
          durationMinutes: 30,
          notes: 'Focus on signs',
        },
      }),
    );
  });

  it('scopes complete and remove strictly by id and userId', async () => {
    const prisma = makePrisma();
    prisma.studySession.updateMany.mockResolvedValue({ count: 1 });
    prisma.studySession.deleteMany.mockResolvedValue({ count: 1 });
    const svc = new SchedulerService(prisma as any);

    await svc.complete('ss1', 'u1');
    expect(prisma.studySession.updateMany).toHaveBeenCalledWith({
      where: { id: 'ss1', userId: 'u1' },
      data: { isCompleted: true },
    });

    await svc.remove('ss1', 'u1');
    expect(prisma.studySession.deleteMany).toHaveBeenCalledWith({
      where: { id: 'ss1', userId: 'u1' },
    });
  });
});
