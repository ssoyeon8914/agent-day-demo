import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';

import { comparisonLabel, type getSummary } from '@/lib/quality-queries';

const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const aggregationLabel = { average: '평균', count: '개수', sum: '합계' };

export function QualitySummary({ metrics, issue }: {
  metrics: Awaited<ReturnType<typeof getSummary>>;
  issue: string | null;
}) {
  return (
    <section aria-labelledby="summary-heading" className="space-y-3">
      <h2 id="summary-heading">품질 현황</h2>
      {issue ? <Card className="p-6"><p role="status">{issue} 품질 지표를 표시할 수 없습니다.</p></Card> : (
        <div className="grid gap-3 md:grid-cols-3">
          {metrics.map(metric => (
            <Card key={metric.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{metric.label}</CardTitle>
                  {metric.warned && <Badge variant="destructive">경고</Badge>}
                </div>
                <CardDescription>{aggregationLabel[metric.aggregation]}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="flex flex-wrap items-baseline gap-2">
                  <span className="text-3xl font-semibold tabular-nums">{metric.value === null ? '—' : format.format(metric.value)}</span>
                  <span className="text-sm text-muted-foreground">{metric.unit}</span>
                </p>
                <p className="text-xs text-muted-foreground">{metric.warning
                  ? `경고 기준: ${metric.warning.threshold} ${comparisonLabel[metric.warning.op]}` : '경고 기준 없음'}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
