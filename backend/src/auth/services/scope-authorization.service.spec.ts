import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ScopeAuthorizationService } from './scope-authorization.service';

describe('ScopeAuthorizationService', () => {
  const makePrisma = () => ({
    user: { findUnique: jest.fn(), findMany: jest.fn() },
    teacherClass: { findUnique: jest.fn() },
    teacherStudentAssignment: { findFirst: jest.fn(), findMany: jest.fn() },
    teacherClassEnrollment: { findFirst: jest.fn(), findMany: jest.fn() },
    digitalClassroomSession: { findFirst: jest.fn(), findMany: jest.fn() },
    worksheetSubmission: { findFirst: jest.fn(), findMany: jest.fn() },
  });

  it('assertTeacherStudentScope allows classroom session and worksheet submission links', async () => {
    const prisma = makePrisma();
    const svc = new ScopeAuthorizationService(prisma as any);
    prisma.user.findUnique.mockResolvedValue({ id: 't1', role: 'TEACHER' });
    prisma.teacherStudentAssignment.findFirst.mockResolvedValue(null);
    prisma.teacherClassEnrollment.findFirst.mockResolvedValue(null);
    prisma.digitalClassroomSession.findFirst.mockResolvedValueOnce({ id: 'dcs-1' });

    await expect(svc.assertTeacherStudentScope('t1', 's1')).resolves.toBe(true);

    prisma.digitalClassroomSession.findFirst.mockResolvedValueOnce(null);
    prisma.worksheetSubmission.findFirst.mockResolvedValueOnce({ id: 'ws-1' });
    await expect(svc.assertTeacherStudentScope('t1', 's2')).resolves.toBe(true);
  });

  it('assertTeacherClassScope enforces owner, admin, missing user, and missing class', async () => {
    const prisma = makePrisma();
    const svc = new ScopeAuthorizationService(prisma as any);

    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(svc.assertTeacherClassScope('missing', 'c1')).rejects.toThrow(NotFoundException);

    prisma.user.findUnique.mockResolvedValueOnce({ id: 'admin', role: 'ADMIN' });
    await expect(svc.assertTeacherClassScope('admin', 'c1')).resolves.toBe(true);

    prisma.user.findUnique.mockResolvedValueOnce({ id: 't1', role: 'TEACHER' });
    prisma.teacherClass.findUnique.mockResolvedValueOnce(null);
    await expect(svc.assertTeacherClassScope('t1', 'missing')).rejects.toThrow(NotFoundException);

    prisma.user.findUnique.mockResolvedValueOnce({ id: 't1', role: 'TEACHER' });
    prisma.teacherClass.findUnique.mockResolvedValueOnce({ id: 'c1', teacherId: 't2' });
    await expect(svc.assertTeacherClassScope('t1', 'c1')).rejects.toThrow(ForbiddenException);

    prisma.user.findUnique.mockResolvedValueOnce({ id: 't1', role: 'TEACHER' });
    prisma.teacherClass.findUnique.mockResolvedValueOnce({ id: 'c1', teacherId: 't1' });
    await expect(svc.assertTeacherClassScope('t1', 'c1')).resolves.toBe(true);
  });

  it('getScopedStudentIds returns all students for ADMIN and deduplicates across 4 links for TEACHER', async () => {
    const prisma = makePrisma();
    const svc = new ScopeAuthorizationService(prisma as any);

    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(svc.getScopedStudentIds('ghost')).rejects.toThrow(NotFoundException);

    prisma.user.findUnique.mockResolvedValueOnce({ id: 'admin', role: 'ADMIN' });
    prisma.user.findMany.mockResolvedValueOnce([{ id: 's1' }, { id: 's2' }]);
    await expect(svc.getScopedStudentIds('admin')).resolves.toEqual(['s1', 's2']);

    prisma.user.findUnique.mockResolvedValueOnce({ id: 't1', role: 'TEACHER' });
    prisma.teacherStudentAssignment.findMany.mockResolvedValueOnce([{ studentId: 's1' }]);
    prisma.teacherClassEnrollment.findMany.mockResolvedValueOnce([{ studentId: 's1' }, { studentId: 's2' }]);
    prisma.digitalClassroomSession.findMany.mockResolvedValueOnce([{ studentId: 's3' }]);
    prisma.worksheetSubmission.findMany.mockResolvedValueOnce([{ studentId: 's2' }, { studentId: 's4' }]);

    await expect(svc.getScopedStudentIds('t1')).resolves.toEqual(['s1', 's2', 's3', 's4']);
  });
});
