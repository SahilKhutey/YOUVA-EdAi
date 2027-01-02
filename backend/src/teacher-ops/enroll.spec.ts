import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { TeacherOpsController } from './teacher-ops.controller';

describe('TeacherOpsController enrollStudents', () => {
  function setup(users: { id: string; email: string; role: string }[], classAllowed = true) {
    const enrollments: { classId: string; studentId: string }[] = [];
    const prisma: any = {
      user: {
        findMany: jest.fn(async ({ where }: any) =>
          users.filter((u) => {
            if (where.role && u.role !== where.role) return false;
            if (where.id?.in && !where.id.in.includes(u.id)) return false;
            if (where.email?.in && !where.email.in.includes(u.email)) return false;
            return true;
          }),
        ),
      },
      teacherClassEnrollment: {
        upsert: jest.fn(async ({ create }: any) => {
          enrollments.push(create);
          return create;
        }),
      },
    };
    const scopeAuth: any = {
      assertTeacherClassScope: jest.fn(async () => {
        if (!classAllowed) throw new ForbiddenException('Not your class');
        return true;
      }),
    };
    const ctrl = new TeacherOpsController(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      scopeAuth,
      prisma,
      {} as any,
    );
    return { ctrl, prisma, enrollments };
  }

  it('enrolls valid students by ID and by email without duplicating', async () => {
    const { ctrl, enrollments } = setup([
      { id: 's1', email: 's1@example.test', role: 'STUDENT' },
      { id: 's2', email: 's2@example.test', role: 'STUDENT' },
    ]);

    await ctrl.enrollStudents(
      { user: { id: 't1', role: 'TEACHER' } },
      'c1',
      { studentIds: ['s1'], emails: ['S1@EXAMPLE.TEST', 's2@example.test'] },
    );
    expect(enrollments).toEqual([
      { classId: 'c1', studentId: 's1' },
      { classId: 'c1', studentId: 's2' },
    ]);
  });

  it('rejects enrolling non-student accounts (e.g. ADMIN or TEACHER) or unknown emails', async () => {
    const { ctrl, enrollments } = setup([
      { id: 'admin1', email: 'admin@example.test', role: 'ADMIN' },
    ]);

    await expect(
      ctrl.enrollStudents({ user: { id: 't1', role: 'TEACHER' } }, 'c1', { studentIds: ['admin1'] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      ctrl.enrollStudents({ user: { id: 't1', role: 'TEACHER' } }, 'c1', { emails: ['missing@example.test'] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(enrollments).toHaveLength(0);
  });

  it('rejects empty enrollment payload and unauthorized class access', async () => {
    const ok = setup([]);
    await expect(
      ok.ctrl.enrollStudents({ user: { id: 't1', role: 'TEACHER' } }, 'c1', {}),
    ).rejects.toBeInstanceOf(BadRequestException);

    const denied = setup([{ id: 's1', email: 's1@example.test', role: 'STUDENT' }], false);
    await expect(
      denied.ctrl.enrollStudents({ user: { id: 't2', role: 'TEACHER' } }, 'c1', { studentIds: ['s1'] }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('removes a student and deletes a class only within teacher class scope', async () => {
    const { ctrl, prisma } = setup([]);
    prisma.teacherClassEnrollment.deleteMany = jest.fn(async () => ({ count: 1 }));
    prisma.teacherClass = { delete: jest.fn(async () => ({ id: 'c1' })) };

    expect(await ctrl.removeStudentFromClass({ user: { id: 't1', role: 'TEACHER' } }, 'c1', 's1')).toEqual({ removed: 1 });
    expect(await ctrl.deleteClass({ user: { id: 't1', role: 'TEACHER' } }, 'c1')).toEqual({ deleted: true, id: 'c1' });

    const denied = setup([], false);
    await expect(
      denied.ctrl.deleteClass({ user: { id: 't2', role: 'TEACHER' } }, 'c1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
