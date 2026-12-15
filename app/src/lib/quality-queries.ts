import type { Pool, PoolClient } from 'pg';

import type { Comparison, QualityDefinitions } from './quality-definitions';

export const PAGE_SIZE = 20;
export const comparisonLabel = { gte: '이상', gt: '초과', lte: '이하', lt: '미만' } as const;
const operators = { gte: '>=', gt: '>', lte: '<=', lt: '<' } as const;

export function compareSql(field: string, rule: Comparison, values: (string | number | null)[]) {
  return `${field} ${operators[rule.op]} $${values.push(rule.threshold)}::numeric`;
}

export function riskSql(rule: QualityDefinitions['batchRisk'], values: (string | number | null)[]) {
  return compareSql('b.defect_rate', rule, values);
}

export async function getSummary(db: Pool | PoolClient, definitions: QualityDefinitions) {
  const values: number[] = [];
  const expressions = definitions.metrics.flatMap((metric, i) => {
    const calculation = metric.aggregation === 'count'
      ? metric.scope === 'risky' ? `count(*) FILTER (WHERE ${riskSql(definitions.batchRisk, values)})` : 'count(*)'
      : `${metric.aggregation === 'average' ? 'avg' : 'sum'}(b.${metric.field})`;
    const warned = metric.warning ? compareSql(`(${calculation})`, metric.warning, values) : 'FALSE';
    return [`(${calculation})::text AS v${i}`, `${warned} AS w${i}`];
  });
  const { rows: [row] } = await db.query<Record<string, string | boolean | null>>(
    `SELECT ${expressions.join(', ')} FROM public.production_batches b`, values,
  );
  return definitions.metrics.map((metric, i) => ({
    ...metric, value: typeof row[`v${i}`] === 'string' ? Number(row[`v${i}`]) : null,
    warned: row[`w${i}`] === true,
  }));
}
