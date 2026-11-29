import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    const incomingId = request.header('x-request-id');
    const requestId = incomingId && /^[a-zA-Z0-9._-]{1,100}$/.test(incomingId)
      ? incomingId
      : randomUUID();

    response.setHeader('x-request-id', requestId);
    (request as Request & { requestId: string }).requestId = requestId;
    next();
  }
}