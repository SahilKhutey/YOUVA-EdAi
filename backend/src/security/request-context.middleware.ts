import { Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,64}$/;
const httpLogger = new Logger('HTTP');

export type RequestWithId = Request & { requestId?: string };

/**
 * Normalizes/generates an x-request-id correlation header and writes a concise access log line
 * on finish without logging request bodies, headers, cookies, or query parameters (no PII/secrets).
 */
export function requestContextMiddleware(req: RequestWithId, res: Response, next: NextFunction) {
  const incoming = req.headers?.['x-request-id'];
  const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
  const requestId = candidate && SAFE_REQUEST_ID.test(candidate.trim()) ? candidate.trim() : randomUUID();

  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);

  const startedAt = Date.now();
  const path = (req.originalUrl || req.url || '').split('?')[0];

  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const durationMs = Date.now() - startedAt;
    httpLogger.log(`${requestId} ${req.method} ${path} ${res.statusCode} ${durationMs}ms`);
  });

  next();
}
