import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SubjectsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.subject.findMany({
      include: {
        topics: {
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.subject.findUnique({
      where: { id },
      include: {
        topics: {
          orderBy: { order: 'asc' },
        },
      },
    });
  }

  async createSubject(name: string, description?: string) {
    const cleanName = name.trim();
    const existing = await this.prisma.subject.findUnique({ where: { name: cleanName } });
    if (existing) {
      throw new ConflictException(`Subject "${cleanName}" already exists.`);
    }
    return this.prisma.subject.create({
      data: { name: cleanName, description: description?.trim() || null },
      include: { topics: true },
    });
  }

  async createTopic(subjectId: string, title: string, description?: string) {
    const subject = await this.prisma.subject.findUnique({
      where: { id: subjectId },
      include: { topics: { select: { title: true, order: true } } },
    });
    if (!subject) {
      throw new NotFoundException('Subject not found.');
    }
    const cleanTitle = title.trim();
    if (subject.topics.some((t) => t.title.toLowerCase() === cleanTitle.toLowerCase())) {
      throw new ConflictException(`Topic "${cleanTitle}" already exists in this subject.`);
    }
    const maxOrder = subject.topics.reduce((max, t) => Math.max(max, t.order), 0);
    return this.prisma.topic.create({
      data: {
        subjectId,
        title: cleanTitle,
        description: description?.trim() || null,
        order: maxOrder + 1,
      },
    });
  }
}
