import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PracticeService } from './practice.service';

describe('PracticeService question bank management', () => {
  function setup() {
    let seq = 0;
    const subjects: any[] = [{ id: 'sub1', name: 'Mathematics', description: null }];
    const topics: any[] = [{ id: 't1', subjectId: 'sub1', title: 'One-Step Equations', description: null, order: 1 }];
    const questions: any[] = [];
    const answers: any[] = [];

    const prisma: any = {
      subject: {
        upsert: jest.fn(async ({ where, create }: any) => {
          let s = subjects.find((x) => x.name === where.name);
          if (!s) {
            s = { id: `sub${++seq}`, ...create };
            subjects.push(s);
          }
          return s;
        }),
      },
      topic: {
        findUnique: jest.fn(async ({ where }: any) => topics.find((t) => t.id === where.id) ?? null),
        findFirst: jest.fn(async ({ where }: any) =>
          topics.find((t) => t.subjectId === where.subjectId && t.title === where.title) ?? null,
        ),
        create: jest.fn(async ({ data }: any) => {
          const t = { id: `t${++seq}`, ...data };
          topics.push(t);
          return t;
        }),
      },
      question: {
        findMany: jest.fn(async ({ where }: any) =>
          questions
            .filter((q) => q.topicId === where.topicId && q.source === where.source)
            .map((q) => ({ ...q, _count: { answers: answers.filter((a) => a.questionId === q.id).length } })),
        ),
        findFirst: jest.fn(async ({ where }: any) =>
          questions.find((q) => q.topicId === where.topicId && q.source === where.source && q.content === where.content) ?? null,
        ),
        findUnique: jest.fn(async ({ where }: any) => questions.find((q) => q.id === where.id) ?? null),
        create: jest.fn(async ({ data }: any) => {
          const q = { id: `q${++seq}`, ...data };
          questions.push(q);
          return q;
        }),
        delete: jest.fn(async ({ where }: any) => {
          const idx = questions.findIndex((q) => q.id === where.id);
          if (idx >= 0) questions.splice(idx, 1);
        }),
      },
      userAnswer: {
        count: jest.fn(async ({ where }: any) => answers.filter((a) => a.questionId === where.questionId).length),
      },
    };

    const svc = new PracticeService(prisma, {} as any, {} as any, {} as any, {} as any, {} as any);
    return { svc, questions, answers, subjects, topics };
  }

  const validItem = {
    content: 'Solve: x + 3 = 8',
    options: ['5', '11', '-5', '3'],
    correctAnswer: '5',
    difficulty: 0.3,
    explanation: 'Subtract 3 from both sides.',
    reviewed: true,
    reviewedBy: 'Test Teacher',
  };

  it('adds, lists, and deduplicates reviewed bank questions', async () => {
    const { svc } = setup();
    const created = await svc.addBankQuestion('t1', validItem);
    expect(created.correctAnswer).toBe('5');
    expect(created.options).toEqual(['5', '11', '-5', '3']);

    await expect(svc.addBankQuestion('t1', validItem)).rejects.toBeInstanceOf(ConflictException);
    const list = await svc.listBankQuestions('t1');
    expect(list).toHaveLength(1);
    expect(list[0].answerCount).toBe(0);
  });

  it('rejects unreviewed items and missing topics', async () => {
    const { svc } = setup();
    await expect(svc.addBankQuestion('t1', { ...validItem, reviewed: false })).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.addBankQuestion('missing', validItem)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('bulk-imports valid bank files and skips duplicates', async () => {
    const { svc, topics } = setup();
    const file = {
      subject: 'Mathematics',
      topic: 'Two-Step Equations',
      items: [validItem, { ...validItem, content: 'Solve: 2x + 1 = 9', options: ['4', '5', '3', '8'], correctAnswer: '4' }],
    };
    const first = await svc.importBankFile(file);
    expect(first).toMatchObject({ created: 2, skipped: 0, topicTitle: 'Two-Step Equations' });
    expect(topics).toHaveLength(2);

    const second = await svc.importBankFile(file);
    expect(second).toMatchObject({ created: 0, skipped: 2 });
  });

  it('refuses to delete a bank question that already has student answers', async () => {
    const { svc, answers } = setup();
    const q = await svc.addBankQuestion('t1', validItem);
    answers.push({ questionId: q.id });

    await expect(svc.deleteBankQuestion(q.id)).rejects.toBeInstanceOf(ConflictException);

    answers.length = 0;
    const res = await svc.deleteBankQuestion(q.id);
    expect(res).toEqual({ deleted: true, id: q.id });
  });
});
