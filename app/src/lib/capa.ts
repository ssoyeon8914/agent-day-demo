import { z } from 'zod';

import { getPool } from './db';
import { RequestError } from './http';
import { getDefinitions } from './quality-definitions';
import { riskSql } from './quality-queries';

export const capaSchema = z.strictObject({
  action: z.string().trim().min(1).max(4000),
  cause: z.string().trim().max(4000).nullish().transform(value => value || null),
  assignee: z.string().trim().max(200).nullish().transform(value => value || null),
  dueDate: z.iso.date().refine(value => !value.startsWith('0000-')).nullish().transform(value => value ?? null),
  status: z.enum(['in_progress', 'completed']),
});
export type CapaFields = z.output<typeof capaSchema>;
type Capa = CapaFields & { batchId: string };
const columns = 'batch_id AS "batchId", action, cause, assignee, to_char(due_date, \'YYYY-MM-DD\') AS "dueDate", status';
const table = 'quality_workflow.corrective_actions';

async function requireBatch(batchId: string) {
  const batch = await getPool().query('SELECT 1 FROM public.production_batches WHERE batch_id = $1', [batchId]);
  if (!batch.rowCount) throw new RequestError(404, '배치를 찾을 수 없습니다.');
}

export async function getCapa(batchId: string) {
  await requireBatch(batchId);
  const result = await getPool().query<Capa>(`SELECT ${columns} FROM ${table} WHERE batch_id = $1`, [batchId]);
  return result.rows[0] ?? null;
}

export async function saveCapa(batchId: string, fields: CapaFields, create: boolean) {
  const values = [batchId, fields.action, fields.cause, fields.assignee, fields.dueDate, fields.status];
  if (!create) {
    const { rows } = await getPool().query<Capa>(`
      UPDATE ${table} SET action = $2, cause = $3, assignee = $4, due_date = $5, status = $6
      WHERE batch_id = $1 RETURNING ${columns}`, values);
    if (!rows[0]) throw new RequestError(404, '수정할 시정조치 기록이 없습니다.');
    return rows[0];
  }
  if (await getCapa(batchId)) throw new RequestError(409, '이미 기록이 있습니다. 화면을 다시 열어 수정해 주세요.');
  const definitions = await getDefinitions();
  const risk = riskSql(definitions.batchRisk, values);
  const { rows } = await getPool().query<Capa & { eligible: boolean }>(`
    WITH eligible AS (
      SELECT 1 FROM public.production_batches b WHERE b.batch_id = $1 AND ${risk}
    ), inserted AS (
      INSERT INTO ${table} (batch_id, action, cause, assignee, due_date, status)
      SELECT $1, $2, $3, $4, $5::date, $6 FROM eligible
      ON CONFLICT (batch_id) DO NOTHING RETURNING ${columns}
    )
    SELECT inserted.*, EXISTS (SELECT 1 FROM eligible) AS eligible
    FROM (VALUES (1)) AS seed(n) LEFT JOIN inserted ON true`, values);
  const { eligible, ...record } = rows[0];
  if (!eligible) throw new RequestError(422, '위험 배치에만 새 시정조치를 등록할 수 있습니다.');
  if (!record.batchId) throw new RequestError(409, '이미 기록이 있습니다. 화면을 다시 열어 수정해 주세요.');
  return record;
}
