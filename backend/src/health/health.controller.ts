import { Controller, Get } from '@nestjs/common';

/** Load balancer health check: GET /api/health */
@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', version: process.env.APP_VERSION ?? 'local' };
  }
}
