import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  const makePrisma = () => ({
    feedback: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
  });

  it('stores submitted feedback with caller userId', async () => {
    const prisma = makePrisma();
    prisma.feedback.create.mockResolvedValue({ id: 'f1', rating: 5 });
    const svc = new FeedbackService(prisma as any);

    await svc.submitFeedback('u1', { rating: 5, comments: 'Clear', context: 'practice', sessionId: 'ps1' });
    expect(prisma.feedback.create).toHaveBeenCalledWith({
      data: { userId: 'u1', rating: 5, comments: 'Clear', context: 'practice', sessionId: 'ps1' },
    });
  });

  it('returns 0 average when empty and rounds to 1 decimal place otherwise', async () => {
    const prisma = makePrisma();
    const svc = new FeedbackService(prisma as any);

    prisma.feedback.findMany.mockResolvedValueOnce([]);
    await expect(svc.getFeedbackOverview()).resolves.toEqual({
      averageRating: 0,
      totalCount: 0,
      recentFeedbacks: [],
    });

    prisma.feedback.findMany.mockResolvedValueOnce([
      { rating: 5 },
      { rating: 4 },
      { rating: 4 },
    ]);
    const overview = await svc.getFeedbackOverview();
    expect(overview.averageRating).toBe(4.3);
    expect(overview.totalCount).toBe(3);
  });
});
