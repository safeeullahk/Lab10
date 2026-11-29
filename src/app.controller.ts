import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get('health')
  health(): { status: string; service: string } {
    return { status: 'ok', service: 'lab10-nestjs-request-pipeline' };
  }

  @Get('pipeline')
  pipeline(): { stages: string[] } {
    return {
      stages: [
        'HTTP request',
        'middleware',
        'route matching and handler resolution',
        'global guards',
        'global interceptors (before)',
        'parameter extraction, pipes and validation',
        'controller',
        'service and dependency injection',
        'global interceptors (after)',
        'HTTP response',
      ],
    };
  }
}