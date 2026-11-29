import { defineConfig } from 'drizzle-kit';

// Used only by drizzle-kit to generate migrations from the schema
// (pnpm --filter @curiosia/backend db:generate). It does not connect to any database.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
});
