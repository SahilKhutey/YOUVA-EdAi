import { TeacherAnalyticsController } from './teacher-analytics.controller';

describe('TeacherAnalyticsController', () => {
  const makeController = () => {
    const service = {
      getCohortOverview: jest.fn().mockResolvedValue({ activeStudentCount: 1 }),
      getAllStudents: jest.fn().mockResolvedValue([{ id: 's1' }]),
      getStudentDetail: jest.fn().mockResolvedValue({ id: 's1' }),
      getPilotReport: jest.fn().mockResolvedValue({ topic: { id: 't1' } }),
      getContentPerformance: jest.fn().mockResolvedValue([]),
      getWorksheetPerformance: jest.fn().mockResolvedValue([]),
      exportStudentsCsv: jest.fn().mockResolvedValue('Name,Email\r\nTest,test@example.test'),
    };
    const scope = {
      getScopedStudentIds: jest.fn().mockResolvedValue(['s1', 's2']),
      assertTeacherStudentScope: jest.fn().mockResolvedValue(true),
    };
    return { controller: new TeacherAnalyticsController(service as any, scope as any), service, scope };
  };

  it('scopes cohort, roster, pilot report, and CSV export to authorized student IDs', async () => {
    const { controller, service, scope } = makeController();
    const req = { user: { id: 'teacher-1', userId: 'teacher-1' } };

    await controller.getCohortOverview(req);
    await controller.getAllStudents(req);
    await controller.getPilotReport(req, 'topic-1');

    expect(scope.getScopedStudentIds).toHaveBeenCalledTimes(3);
    expect(service.getCohortOverview).toHaveBeenCalledWith(['s1', 's2']);
    expect(service.getAllStudents).toHaveBeenCalledWith(['s1', 's2']);
    expect(service.getPilotReport).toHaveBeenCalledWith('topic-1', ['s1', 's2']);

    const res = { set: jest.fn(), send: jest.fn() };
    await controller.exportCsv(req, res as any);
    expect(res.set).toHaveBeenCalledWith(
      expect.objectContaining({ 'Content-Type': 'text/csv; charset=utf-8' }),
    );
    expect(res.send).toHaveBeenCalledWith('\uFEFFName,Email\r\nTest,test@example.test');
  });

  it('checks assertTeacherStudentScope before returning student detail', async () => {
    const { controller, service, scope } = makeController();
    await controller.getStudentDetail({ user: { id: 'teacher-1' } }, 's1');
    expect(scope.assertTeacherStudentScope).toHaveBeenCalledWith('teacher-1', 's1');
    expect(service.getStudentDetail).toHaveBeenCalledWith('s1');
  });
});
