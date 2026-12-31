import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * Global HTTP exception filter returning a consistent JSON error envelope.
 * Never leaks raw stack traces, Prisma internals, or unexpected error objects on 500s.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();
    const requestId = request.requestId ?? (request.headers?.['x-request-id'] as string | undefined) ?? null;

    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = 'Internal server error';
    let error = HttpStatus[status] ?? 'Error';

    if (isHttp) {
      const payload = exception.getResponse();
      if (typeof payload === 'string') {
        message = payload;
      } else if (payload && typeof payload === 'object') {
        const body = payload as Record<string, unknown>;
        if (typeof body.message === 'string' || Array.isArray(body.message)) {
          message = body.message as string | string[];
        }
        if (typeof body.error === 'string') {
          error = body.error;
        }
        // Preserve structured domain metadata (e.g., ConsentService 409 blocking tables list)
        if (Array.isArray(body.tables) || Array.isArray(body.errors)) {
          response.status(status).json({
            statusCode: status,
            error,
            message,
            ...(Array.isArray(body.tables) ? { tables: body.tables } : {}),
            ...(Array.isArray(body.errors) ? { errors: body.errors } : {}),
            requestId,
            path: request.url,
            timestamp: new Date().toISOString(),
          });
          return;
        }
      }
    } else {
      const errText = exception instanceof Error ? exception.stack ?? exception.message : String(exception);
      this.logger.error(`[${requestId ?? 'no-id'}] ${request.method} ${request.url} -> 500: ${errText}`);
    }

    response.status(status).json({
      statusCode: status,
      error,
      message,
      requestId,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
