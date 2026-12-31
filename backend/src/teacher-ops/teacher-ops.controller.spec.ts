import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Role } from '../auth/role.enum';
import { TeacherOpsController } from './teacher-ops.controller';

describe('TeacherOpsController', () => {
  const makeController = () => {
    const dashboardService = { getDashboardOverview: jest.fn(), getScopedStudents: jest.fn() };
    const student360Service = { getStudent360: jest.fn() };
    const recommendationService = { getRecommendations: jest.fn(), approveRecommendation: jest.fn(), overrideRecommendation: jest.fn() };
    const interventionService = { getInterventionQueue: jest.fn(), resolveIntervention: jest.fn() };
    const contentOpsService = { getTeacherContent: jest.fn(), publishContent: jest.fn(), assignContent: jest.fn() };
    const analyticsService = { getScopedAnalytics: jest.fn() };
    const scopeAuth = { assertTeacherClassScope: jest.fn().mockResolvedValue(true) };
    const difficultyOverride = { override: jest.fn().mockResolvedValue({ current: 0.3 }) };
    const prisma = {
      teacherClass: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn(), delete: jest.fn().mockResolvedValue({ id: 'c1' }) },
      teacherClassEnrollment: { upsert: jest.fn(), deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
      user: { findMany: jest.fn() },
    };
    const controller = new TeacherOpsController(
      dashboardService as any,
      student360Service as any,
      recommendationService as any,
      interventionService as any,
      contentOpsService as any,
      analyticsService as any,
      scopeAuth as any,
      prisma as any,
      difficultyOverride as any,
    );
    return { controller, prisma, scopeAuth, difficultyOverride };
  };

  it('filters getClasses by teacherId for teachers and returns all for admins', async () => {
    const { controller, prisma } = makeController();
    await controller.getClasses({ user: { id: 't1', role: Role.TEACHER } });
    expect(prisma.teacherClass.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { teacherId: 't1' } }),
    );

    await controller.getClasses({ user: { id: 'a1', role: Role.ADMIN } });
    expect(prisma.teacherClass.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: {} }),
    );
  });

  it('rejects enrollStudents when neither studentIds nor emails are provided', async () => {
    const { controller } = makeController();
    await expect(
      controller.enrollStudents({ user: { id: 't1' } }, 'c1', { studentIds: [], emails: [] }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces class scope before removing a student or deleting a class', async () => {
    const { controller, prisma, scopeAuth } = makeController();

    await expect(
      controller.removeStudentFromClass({ user: { id: 't1' } }, 'c1', 's1'),
    ).resolves.toEqual({ removed: 1 });
    expect(scopeAuth.assertTeacherClassScope).toHaveBeenCalledWith('t1', 'c1');

    await expect(
      controller.deleteClass({ user: { id: 't1' } }, 'c1'),
    ).resolves.toEqual({ deleted: true, id: 'c1' });
    expect(prisma.teacherClass.delete).toHaveBeenCalledWith({ where: { id: 'c1' } });

    scopeAuth.assertTeacherClassScope.mockRejectedValueOnce(new ForbiddenException('not owner'));
    await expect(
      controller.deleteClass({ user: { id: 't2' } }, 'c1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('delegates overrideDifficulty to TeacherDifficultyOverrideService', async () => {
    const { controller, difficultyOverride } = makeController();
    await controller.overrideDifficulty({ user: { id: 't1' } }, 's1', 'top1', {
      value: 0.3,
      reason: 'Need easier warm-up',
    });
    expect(difficultyOverride.override).toHaveBeenCalledWith('t1', 's1', 'top1', 0.3, 'Need easier warm-up');
  });
});
