import { z } from 'zod';

import { getPool } from './db';
import { RequestError } from './http';
import { PAGE_SIZE } from './quality-queries';

export const improvementRequestSchema = z.strictObject({
  content: z.string().trim().min(1).max(4000).refine(value => !value.includes('\0')),
});

type ImprovementRequest = { id: number; content: string; createdAt: string };
type ImprovementPage = { records: ImprovementRequest[]; total: number };

const table = 'quality_workflow.supplier_improvement_requests';

export async function listImprovementRequests(batchId: string, page: number) {
  const { rows: [result] } = await getPool().query<ImprovementPage>(`
    SELECT
      COALESCE((
        SELECT json_agg(paged ORDER BY "createdAt" DESC, id DESC)
        FROM (
          SELECT id, content, created_at AS "createdAt"
          FROM ${table}
          WHERE batch_id = $1
          ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3
        ) paged
      ), '[]'::json) AS records,
      (SELECT count(*)::int FROM ${table} WHERE batch_id = $1) AS total
    FROM public.production_batches WHERE batch_id = $1`,
  [batchId, PAGE_SIZE, (page - 1) * PAGE_SIZE]);
  if (!result) throw new RequestError(404, '배치를 찾을 수 없습니다.');
  return { ...result, page, pageSize: PAGE_SIZE };
}

export async function addImprovementRequest(batchId: string, content: string): Promise<ImprovementRequest> {
  const { rows: [record] } = await getPool().query<Omit<ImprovementRequest, 'createdAt'> & { createdAt: Date }>(`
    INSERT INTO ${table} (batch_id, content)
    SELECT batch_id, $2 FROM public.production_batches WHERE batch_id = $1
    RETURNING id, content, created_at AS "createdAt"`, [batchId, content]);
  if (!record) throw new RequestError(404, '배치를 찾을 수 없습니다.');
  return { ...record, createdAt: record.createdAt.toISOString() };
}
