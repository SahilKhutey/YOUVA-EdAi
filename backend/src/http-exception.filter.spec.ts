import { ArgumentsHost, ConflictException, HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './http-exception.filter';

function makeHost(req: Record<string, unknown> = {}) {
  let statusCode = 0;
  let body: Record<string, unknown> | undefined;
  const response = {
    status: (code: number) => {
      statusCode = code;
      return response;
    },
    json: (payload: Record<string, unknown>) => {
      body = payload;
      return response;
    },
  };
  const request = { method: 'GET', url: '/test', headers: {}, requestId: 'req-123', ...req };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;
  return { host, getStatus: () => statusCode, getBody: () => body };
}

describe('AllExceptionsFilter', () => {
  it('hides internal details and stack traces on unexpected errors (500)', () => {
    const filter = new AllExceptionsFilter();
    const { host, getStatus, getBody } = makeHost();
    const errorSpy = jest.spyOn((filter as any).logger, 'error').mockImplementation(() => undefined);

    filter.catch(new Error('secret database password leaked'), host);

    expect(getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(getBody()).toMatchObject({
      statusCode: 500,
      message: 'Internal server error',
      requestId: 'req-123',
      path: '/test',
    });
    expect(JSON.stringify(getBody())).not.toContain('secret database password');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('preserves HTTP exception messages and structured domain metadata (tables/errors)', () => {
    const filter = new AllExceptionsFilter();
    const h1 = makeHost();
    filter.catch(new HttpException('Forbidden action', HttpStatus.FORBIDDEN), h1.host);
    expect(h1.getStatus()).toBe(403);
    expect(h1.getBody()).toMatchObject({ statusCode: 403, message: 'Forbidden action', requestId: 'req-123' });

    const h2 = makeHost();
    filter.catch(
      new ConflictException({
        message: 'Erasure stopped',
        tables: [{ model: 'Feedback', rows: 1 }],
      }),
      h2.host,
    );
    expect(h2.getStatus()).toBe(409);
    expect(h2.getBody()).toMatchObject({
      statusCode: 409,
      message: 'Erasure stopped',
      tables: [{ model: 'Feedback', rows: 1 }],
    });
  });
});
