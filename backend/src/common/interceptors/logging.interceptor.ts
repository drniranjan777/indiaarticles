import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { RequestWithId } from '../middleware/correlation.middleware';

/** Structured request logging with method, path, status, duration and request id. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<RequestWithId>();
    const res = http.getResponse<Response>();
    const start = Date.now();
    const { method, url } = req;

    return next.handle().pipe(
      tap({
        next: () =>
          this.logger.log(`${method} ${url} ${res.statusCode} ${Date.now() - start}ms [${req.id}]`),
        error: () =>
          this.logger.warn(`${method} ${url} errored in ${Date.now() - start}ms [${req.id}]`),
      }),
    );
  }
}
