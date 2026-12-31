import { AnnouncementService } from './announcement.service';

describe('AnnouncementService', () => {
  const makePrisma = () => ({
    announcement: {
      findMany: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
  });

  it('orders announcements with pinned items first and limits to 20', async () => {
    const prisma = makePrisma();
    prisma.announcement.findMany.mockResolvedValue([{ id: 'a1', title: 'Notice', isPinned: true }]);
    const svc = new AnnouncementService(prisma as any);

    const rows = await svc.findAll();
    expect(rows).toHaveLength(1);
    expect(prisma.announcement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        take: 20,
      }),
    );
  });

  it('creates and removes announcements cleanly', async () => {
    const prisma = makePrisma();
    prisma.announcement.create.mockResolvedValue({ id: 'a2', title: 'Test', body: 'Body', isPinned: false });
    prisma.announcement.delete.mockResolvedValue({ id: 'a2' });
    const svc = new AnnouncementService(prisma as any);

    await svc.create('teacher-1', 'Test', 'Body', false);
    expect(prisma.announcement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { authorId: 'teacher-1', title: 'Test', body: 'Body', isPinned: false },
      }),
    );

    await svc.remove('a2');
    expect(prisma.announcement.delete).toHaveBeenCalledWith({ where: { id: 'a2' } });
  });
});
