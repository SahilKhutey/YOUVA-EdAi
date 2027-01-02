import { requestContextMiddleware, RequestWithId } from './request-context.middleware';

function invoke(headers: Record<string, string> = {}) {
  const req = { headers, method: 'GET', originalUrl: '/health?foo=secret', url: '/health' } as unknown as RequestWithId;
  const setHeaders: Record<string, string> = {};
  const res: any = {
    statusCode: 200,
    setHeader: (k: string, v: string) => {
      setHeaders[k] = v;
    },
    on: jest.fn(),
  };
  const next = jest.fn();
  requestContextMiddleware(req, res, next);
  return { req, setHeaders, next };
}

describe('requestContextMiddleware', () => {
  it('propagates a valid x-request-id header', () => {
    const { req, setHeaders, next } = invoke({ 'x-request-id': 'abc-123_XYZ.1' });
    expect(req.requestId).toBe('abc-123_XYZ.1');
    expect(setHeaders['x-request-id']).toBe('abc-123_XYZ.1');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('generates a fresh UUID when missing or malformed (prevents log/header injection)', () => {
    const missing = invoke();
    expect(missing.req.requestId).toMatch(/^[0-9a-f-]{36}$/);

    const bad = invoke({ 'x-request-id': 'bad\r\ninjected header!' });
    expect(bad.req.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(bad.setHeaders['x-request-id']).not.toContain('\n');
  });
});
