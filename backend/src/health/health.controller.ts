import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Database } from '../database/database';

@Controller('health')
export class HealthController {
  constructor(private readonly database: Database) {}

  /**
   * Load balancer health check: GET /api/health
   * Does not touch the database on purpose: a database hiccup must not make the
   * ALB kill every task at once.
   */
  @Get()
  check() {
    return { status: 'ok', version: process.env.APP_VERSION ?? 'local' };
  }

  /** Database readiness, for people and alarms: GET /api/health/db */
  @Get('db')
  async db() {
    if (!(await this.database.ping())) throw new ServiceUnavailableException('Database unreachable');
    return { status: 'ok' };
  }
}
