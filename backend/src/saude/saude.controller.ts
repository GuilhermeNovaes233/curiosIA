import { Controller, Get } from '@nestjs/common';

/** Usado pelo health check do load balancer: /api/health */
@Controller('health')
export class SaudeController {
  @Get()
  verificar() {
    return { status: 'ok', versao: process.env.APP_VERSION ?? 'local' };
  }
}
