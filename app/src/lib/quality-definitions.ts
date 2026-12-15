import { z } from 'zod';

import { env } from '@/config/env';
import { RequestError } from './http';

export const measurement = z.enum([
  'production_volume', 'production_cost', 'supplier_quality', 'delivery_delay',
  'defect_rate', 'quality_score', 'maintenance_hours', 'downtime_percentage',
  'inventory_turnover', 'stockout_rate', 'worker_productivity', 'safety_incidents',
  'energy_consumption', 'energy_efficiency', 'additive_process_time', 'additive_material_cost',
]);
const comparison = z.strictObject({ op: z.enum(['gte', 'gt', 'lte', 'lt']), threshold: z.number() });
const display = {
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  label: z.string().trim().min(1).max(100),
  unit: z.string().trim().min(1).max(50),
  warning: comparison.nullable(),
};
const definitionSchema = z.strictObject({
  batchRisk: comparison.extend({ field: z.literal('defect_rate') }),
  metrics: z.array(z.discriminatedUnion('aggregation', [
    z.strictObject({ ...display, aggregation: z.literal('count'), scope: z.enum(['all', 'risky']).optional() }),
    z.strictObject({ ...display, aggregation: z.enum(['average', 'sum']), field: measurement }),
  ])).min(1).max(20).refine(metrics => new Set(metrics.map(metric => metric.id)).size === metrics.length),
});

export type QualityDefinitions = z.infer<typeof definitionSchema>;
export type Comparison = z.infer<typeof comparison>;

export async function getDefinitions(): Promise<QualityDefinitions> {
  let response: Response;
  try {
    response = await fetch(new URL('/quality/definitions', env.apiBaseUrl), {
      cache: 'no-store', signal: AbortSignal.timeout(4000),
    });
  } catch (error) {
    throw new RequestError(503, '품질 기준 서비스에 연결할 수 없습니다.', error);
  }
  if (!response.ok) throw new RequestError(503, `품질 기준 서비스가 응답하지 않습니다 (${response.status}).`);
  try {
    return definitionSchema.parse(await response.json());
  } catch (error) {
    throw new RequestError(503, '품질 기준 정의가 올바르지 않습니다.', error);
  }
}

export async function getAvailableDefinitions() {
  try {
    return { definitions: await getDefinitions(), issue: null };
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    console.error(error);
    return { definitions: null, issue: error.message };
  }
}
