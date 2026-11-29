import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{ method: string; url: string }>();
    const startedAt = Date.now();
    this.logger.log(`--> ${request.method} ${request.url}`);

    return next.handle().pipe(
      tap({
        next: () => this.logger.log(`<-- ${request.method} ${request.url} ${Date.now() - startedAt}ms`),
        error: () => this.logger.warn(`<-- ${request.method} ${request.url} failed after ${Date.now() - startedAt}ms`),
      }),
    );
  }
}