import { getPool } from './db';
import { PAGE_SIZE } from './quality-queries';

export const SUPPLIER_QUALITY_THRESHOLD = 85;
export const DELIVERY_DELAY_THRESHOLD = 4;

type SupplierBatch = {
  id: string;
  supplierQuality: string;
  deliveryDelay: number;
  lowQuality: boolean;
  longDelay: boolean;
};

export async function listSupplierBatches(page: number) {
  const { rows: [result] } = await getPool().query<{ batches: SupplierBatch[]; total: number }>(`
    SELECT
      COALESCE((
        SELECT json_agg(paged ORDER BY source_row)
        FROM (
          SELECT source_row, batch_id AS id, supplier_quality::text AS "supplierQuality",
            delivery_delay AS "deliveryDelay", supplier_quality < $1::numeric AS "lowQuality",
            delivery_delay >= $2::integer AS "longDelay"
          FROM public.production_batches
          ORDER BY source_row LIMIT $3 OFFSET $4
        ) paged
      ), '[]'::json) AS batches,
      (SELECT count(*)::int FROM public.production_batches) AS total`,
  [SUPPLIER_QUALITY_THRESHOLD, DELIVERY_DELAY_THRESHOLD, PAGE_SIZE, (page - 1) * PAGE_SIZE]);
  return { ...result, page, pageSize: PAGE_SIZE };
}
