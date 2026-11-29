import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: { apiKey: string } }>();
    const suppliedKey = request.header('x-api-key');
    const expectedKey = process.env.API_KEY ?? 'development-key';

    if (!suppliedKey || suppliedKey !== expectedKey) {
      throw new UnauthorizedException('A valid x-api-key header is required');
    }

    request.user = { apiKey: suppliedKey };
    return true;
  }
}