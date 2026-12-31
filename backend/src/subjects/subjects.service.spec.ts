import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SubjectsService } from './subjects.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SubjectsService', () => {
  let service: SubjectsService;
  let prisma: {
    subject: { findMany: jest.Mock; findUnique: jest.Mock; create: jest.Mock };
    topic: { create: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      subject: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      topic: {
        create: jest.fn(),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubjectsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<SubjectsService>(SubjectsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates subjects and rejects duplicates', async () => {
    prisma.subject.findUnique.mockResolvedValueOnce(null);
    prisma.subject.create.mockResolvedValueOnce({ id: 'sub1', name: 'Mathematics', topics: [] });
    const created = await service.createSubject('  Mathematics  ', 'Middle school math');
    expect(created.name).toBe('Mathematics');

    prisma.subject.findUnique.mockResolvedValueOnce({ id: 'sub1', name: 'Mathematics' });
    await expect(service.createSubject('Mathematics')).rejects.toBeInstanceOf(ConflictException);
  });

  it('creates topics in sequence and rejects duplicates or missing subjects', async () => {
    prisma.subject.findUnique.mockResolvedValueOnce(null);
    await expect(service.createTopic('missing', 'Algebra')).rejects.toBeInstanceOf(NotFoundException);

    prisma.subject.findUnique.mockResolvedValueOnce({
      id: 'sub1',
      topics: [{ title: 'One-Step Equations', order: 2 }],
    });
    await expect(service.createTopic('sub1', 'one-step equations')).rejects.toBeInstanceOf(ConflictException);

    prisma.subject.findUnique.mockResolvedValueOnce({
      id: 'sub1',
      topics: [{ title: 'One-Step Equations', order: 2 }],
    });
    prisma.topic.create.mockResolvedValueOnce({ id: 't2', title: 'Two-Step Equations', order: 3 });
    const created = await service.createTopic('sub1', 'Two-Step Equations');
    expect(prisma.topic.create).toHaveBeenCalledWith({
      data: {
        subjectId: 'sub1',
        title: 'Two-Step Equations',
        description: null,
        order: 3,
      },
    });
    expect(created.order).toBe(3);
  });
});
