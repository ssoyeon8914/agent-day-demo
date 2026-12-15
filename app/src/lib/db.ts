import { Pool } from 'pg';

import { env } from '@/config/env';

const globalForDb: typeof globalThis & { qualityPool?: Pool } = globalThis;

export function getPool() {
  return globalForDb.qualityPool ??= new Pool({ connectionString: env.databaseUrl });
}
