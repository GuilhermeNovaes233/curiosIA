import { Global, Injectable, Logger, Module, ServiceUnavailableException, type OnApplicationShutdown } from '@nestjs/common';
import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { poolConfigFromEnv } from './config';
import * as schema from './schema';

export type Db = NodePgDatabase<typeof schema>;

/**
 * Connection pool and Drizzle client. Inject `Database` and use `database.db`.
 * Without DB_HOST the API still starts (handy for front-end work), but any
 * route that touches data answers 503.
 */
@Injectable()
export class Database implements OnApplicationShutdown {
  private readonly logger = new Logger(Database.name);
  readonly pool: Pool | null;
  private readonly client: Db | null;

  constructor() {
    const config = poolConfigFromEnv();
    if (!config) {
      this.logger.warn('DB_HOST missing: running without a database');
      this.pool = null;
      this.client = null;
      return;
    }
    this.pool = new Pool(config);
    this.pool.on('error', (error) => this.logger.error(`Idle database connection failed: ${error.message}`));
    this.client = drizzle({ client: this.pool, schema });
  }

  get configured(): boolean {
    return this.pool !== null;
  }

  get db(): Db {
    if (!this.client) throw new ServiceUnavailableException('Database unavailable');
    return this.client;
  }

  /** Round trip to the server, for the readiness check. */
  async ping(): Promise<boolean> {
    if (!this.pool) return false;
    try {
      await this.pool.query('select 1');
      return true;
    } catch {
      return false;
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool?.end();
  }
}

@Global()
@Module({ providers: [Database], exports: [Database] })
export class DatabaseModule {}
