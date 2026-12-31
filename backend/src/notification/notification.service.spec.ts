import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  const makePrisma = () => ({
    notification: {
      create: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
  });

  it('serializes metadata on create and parses metadata on findAll', async () => {
    const prisma = makePrisma();
    prisma.notification.create.mockResolvedValue({ id: 'n1' });
    prisma.notification.findMany.mockResolvedValue([
      { id: 'n1', title: 'Hi', metadata: '{"topicId":"t1"}' },
      { id: 'n2', title: 'Plain', metadata: null },
    ]);
    const svc = new NotificationService(prisma as any);

    await svc.create('u1', 'INFO', 'Hi', 'Body', { topicId: 't1' });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        type: 'INFO',
        title: 'Hi',
        body: 'Body',
        metadata: '{"topicId":"t1"}',
      },
    });

    const list = await svc.findAll('u1');
    expect(list[0].metadata).toEqual({ topicId: 't1' });
    expect(list[1].metadata).toBeNull();
  });

  it('scopes markRead, markAllRead, and countUnread strictly to userId', async () => {
    const prisma = makePrisma();
    prisma.notification.updateMany.mockResolvedValue({ count: 1 });
    prisma.notification.count.mockResolvedValue(3);
    const svc = new NotificationService(prisma as any);

    await svc.markRead('n1', 'u1');
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: 'n1', userId: 'u1' },
      data: { isRead: true },
    });

    await svc.markAllRead('u1');
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', isRead: false },
      data: { isRead: true },
    });

    await expect(svc.countUnread('u1')).resolves.toBe(3);
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: 'u1', isRead: false },
    });
  });
});
