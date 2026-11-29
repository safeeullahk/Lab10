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
        'global guards',
        'global interceptors (before)',
        'route matching and parameter extraction',
        'pipes and validation',
        'controller',
        'service and dependency injection',
        'global interceptors (after)',
        'HTTP response',
      ],
    };
  }
}