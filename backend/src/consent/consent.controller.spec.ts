import { ForbiddenException } from '@nestjs/common';
import { ConsentController } from './consent.controller';

describe('ConsentController', () => {
  const makeController = () => {
    const consent = {
      getMyConsentStatus: jest.fn().mockResolvedValue({ enforcementEnabled: true, active: false, signedAt: null, formVersion: null }),
      record: jest.fn().mockResolvedValue({ id: 'cr-1' }),
      list: jest.fn().mockResolvedValue([]),
      exportStudent: jest.fn().mockResolvedValue({ studentId: 's1' }),
      revoke: jest.fn().mockResolvedValue({ revoked: 1 }),
      eraseStudent: jest.fn().mockResolvedValue({ studentId: 's1', deletedFrom: [] }),
    };
    const scope = {
      assertTeacherStudentScope: jest.fn().mockResolvedValue(true),
    };
    return { controller: new ConsentController(consent as any, scope as any), consent, scope };
  };

  it('myStatus returns only the caller status without scope check', async () => {
    const { controller, consent, scope } = makeController();
    const res = await controller.myStatus({ user: { id: 'student-1' } });
    expect(consent.getMyConsentStatus).toHaveBeenCalledWith('student-1');
    expect(scope.assertTeacherStudentScope).not.toHaveBeenCalled();
    expect(res.active).toBe(false);
  });

  it('checks teacher-student scope before record, list, export, and revoke', async () => {
    const { controller, consent, scope } = makeController();
    const req = { user: { id: 'teacher-1' } };
    const signedAt = '2026-01-15T10:00:00.000Z';

    await controller.record(req, {
      studentId: 's1',
      guardianName: 'Guardian Test',
      guardianRelation: 'parent',
      formVersion: 'v1',
      signedAt,
    } as any);
    expect(scope.assertTeacherStudentScope).toHaveBeenCalledWith('teacher-1', 's1');
    expect(consent.record).toHaveBeenCalledWith(
      'teacher-1',
      expect.objectContaining({ studentId: 's1', signedAt: new Date(signedAt) }),
    );

    await controller.list(req, 's1');
    await controller.export(req, 's1');
    await controller.revoke(req, 's1');
    expect(scope.assertTeacherStudentScope).toHaveBeenCalledTimes(4);
  });

  it('blocks record/export/revoke when teacher scope throws ForbiddenException', async () => {
    const { controller, consent, scope } = makeController();
    scope.assertTeacherStudentScope.mockRejectedValue(new ForbiddenException('out of scope'));

    await expect(controller.list({ user: { id: 't2' } }, 's1')).rejects.toThrow(ForbiddenException);
    expect(consent.list).not.toHaveBeenCalled();
    await expect(controller.export({ user: { id: 't2' } }, 's1')).rejects.toThrow(ForbiddenException);
    expect(consent.exportStudent).not.toHaveBeenCalled();
  });

  it('delegates erase directly to consent.eraseStudent', async () => {
    const { controller, consent } = makeController();
    await controller.erase({ user: { id: 'admin-1' } }, 's1', { confirm: 'ERASE' });
    expect(consent.eraseStudent).toHaveBeenCalledWith('admin-1', 's1');
  });
});
