import { z } from 'zod';

import { getPool } from './db';
import { RequestError } from './http';
import type { QualityDefinitions } from './quality-definitions';
import { PAGE_SIZE, riskSql } from './quality-queries';

export const batchIdSchema = z.string().regex(/^B-\d{4,10}$/i).transform(id => id.toUpperCase());
export const scopeSchema = z.enum(['all', 'risky']);
export type BatchScope = z.infer<typeof scopeSchema>;

export type Batch = {
  id: string;
  volume: number;
  defectRate: string;
  qualityScore: string;
  risky: boolean | null;
  hasAction: boolean;
};

export async function listBatches(
  definitions: QualityDefinitions | null, scope: BatchScope, page: number,
) {
  if (!definitions && scope === 'risky') throw new RequestError(503, '위험 배치를 분류할 수 없습니다.');
  const values: number[] = [];
  const risk = definitions ? riskSql(definitions.batchRisk, values) : 'NULL::boolean';
  const { rows } = await getPool().query<{
    id: string | null;
    volume: number;
    defectRate: string;
    qualityScore: string;
    risky: boolean | null;
    hasAction: boolean;
    total: number;
  }>(`
    WITH matching AS (
      SELECT b.source_row, b.batch_id AS id, b.production_volume AS volume,
        b.defect_rate AS "defectRate", b.quality_score AS "qualityScore", ${risk} AS risky
      FROM public.production_batches b
      ${scope === 'risky' ? `WHERE ${risk}` : ''}
    ), paged AS (
      SELECT * FROM matching ORDER BY source_row LIMIT ${PAGE_SIZE} OFFSET $${values.push((page - 1) * PAGE_SIZE)}
    )
    SELECT paged.*, (a.batch_id IS NOT NULL) AS "hasAction", totals.total
    FROM (SELECT count(*)::int AS total FROM matching) totals
    LEFT JOIN paged ON true
    LEFT JOIN quality_workflow.corrective_actions a ON a.batch_id = paged.id
    ORDER BY paged.source_row`, values);
  const batches: Batch[] = rows.flatMap(({ id, volume, defectRate, qualityScore, risky, hasAction }) =>
    id === null ? [] : [{ id, volume, defectRate, qualityScore, risky, hasAction }]);
  return { batches, total: rows[0].total, page, pageSize: PAGE_SIZE, scope };
}
