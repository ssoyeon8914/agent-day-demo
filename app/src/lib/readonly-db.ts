import { Pool, type PoolClient } from 'pg';
import { z } from 'zod';

import { env } from '@/config/env';
import { batchIdSchema, scopeSchema } from './batches';
import type { QualityDefinitions } from './quality-definitions';
import { PAGE_SIZE, riskSql } from './quality-queries';

const globalForDb: typeof globalThis & { qualityReadonlyPool?: Pool } = globalThis;

export async function readonly<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = globalForDb.qualityReadonlyPool ??= new Pool({
    connectionString: env.readonlyDatabaseUrl, connectionTimeoutMillis: 4000,
  });
  const client = await pool.connect();
  let discard = false;
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      discard = true;
      throw new AggregateError([error, rollbackError], 'Read-only transaction rollback failed');
    }
    throw error;
  } finally {
    client.release(discard);
  }
}

export const batchFilter = z.strictObject({
  scope: scopeSchema,
  batchId: batchIdSchema.optional(),
});
export type BatchFilter = z.infer<typeof batchFilter>;
export type BatchTable = { filter: BatchFilter; risk: QualityDefinitions['batchRisk'] };

const columns = ['배치 번호', '생산량 (개)', '불량률 (1,000개당 개수)', '품질 점수', '판정'];

export async function batchTablePage(query: BatchTable, page: number) {
  return readonly(async client => {
    const filter = batchFilter.parse(query.filter);
    const values: (string | number)[] = [];
    const conditions = [];
    if (filter.batchId) conditions.push(`b.batch_id = $${values.push(filter.batchId)}`);
    const risk = riskSql(query.risk, values);
    if (filter.scope === 'risky') conditions.push(risk);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await client.query<{
      id: string | null; volume: number; defect: number; quality: number; risky: boolean; total: number;
    }>(`
      WITH matching AS (
        SELECT b.source_row, b.batch_id AS id, b.production_volume AS volume,
          round(b.defect_rate, 2)::float8 AS defect, round(b.quality_score, 2)::float8 AS quality, ${risk} AS risky
        FROM public.production_batches b ${where}
      ), paged AS (
        SELECT * FROM matching ORDER BY source_row LIMIT ${PAGE_SIZE} OFFSET $${values.push(page * PAGE_SIZE)}
      )
      SELECT paged.*, totals.total FROM (SELECT count(*)::int AS total FROM matching) totals
      LEFT JOIN paged ON true ORDER BY paged.source_row`, values);
    return {
      columns, page, pageSize: PAGE_SIZE, total: rows[0].total,
      rows: rows.flatMap(row => row.id === null ? [] :
        [[row.id, row.volume, row.defect, row.quality, row.risky ? '위험' : '정상']]),
    };
  });
}
