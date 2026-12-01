import { readFileSync } from 'node:fs';
import type { PoolConfig } from 'pg';

/**
 * Connection settings from the environment.
 * In AWS the task definition sets DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_SSL, the
 * password comes from Secrets Manager (DB_PASSWORD) and the image ships the RDS
 * certificate bundle (DB_SSL_CA), so the server certificate is verified.
 * Returns null when no database is configured (neither DATABASE_URL nor DB_HOST).
 */
export function poolConfigFromEnv(env: NodeJS.ProcessEnv = process.env): PoolConfig | null {
  // A single URL (tests, local tools) takes precedence over the DB_* variables.
  if (env.DATABASE_URL) return { connectionString: env.DATABASE_URL, max: Number(env.DB_POOL_MAX || 10) };
  if (!env.DB_HOST) return null;
  return {
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 5432),
    database: env.DB_NAME || 'curiosia',
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    ssl: sslConfig(env),
    max: Number(env.DB_POOL_MAX || 10),
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    application_name: 'curiosia-backend',
  };
}

function sslConfig(env: NodeJS.ProcessEnv): PoolConfig['ssl'] {
  if (env.DB_SSL !== 'true') return false;
  return {
    rejectUnauthorized: true,
    ca: env.DB_SSL_CA ? readFileSync(env.DB_SSL_CA, 'utf8') : undefined,
  };
}
