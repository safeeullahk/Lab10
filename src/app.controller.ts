import { Controller, Get } from '@nestjs/common';
import { CurrentUser, AuthenticatedUser } from './common/decorators/current-user.decorator';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get('health')
  health(): { status: string; service: string } {
    return { status: 'ok', service: 'lab9-store-nestjs-request-pipeline' };
  }

  @Get('pipeline')
  pipeline(@CurrentUser() user: AuthenticatedUser): { stages: string[]; user: AuthenticatedUser } {
    return {
      stages: [
        'HTTP request',
        'request-context middleware',
        'route matching and handler resolution',
        'global guards (API-key authentication)',
        'global interceptors (before)',
        'parameter extraction and DTO validation pipes',
        'controller handler',
        'injected service',
        'global interceptors (response envelope)',
        'HTTP response',
      ],
      user,
    };
  }
}