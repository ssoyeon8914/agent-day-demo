import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Link } from '@repo/ui/link';

import { BatchList } from '@/components/batch-list';
import { QualitySummary } from '@/components/quality-summary';
import { listBatches, scopeSchema } from '@/lib/batches';
import { getPool } from '@/lib/db';
import { parsePage, RequestError } from '@/lib/http';
import { getAvailableDefinitions } from '@/lib/quality-definitions';
import { comparisonLabel, getSummary } from '@/lib/quality-queries';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: {
  searchParams: Promise<{ scope?: string | string[]; page?: string | string[] }>;
}) {
  const params = await searchParams;
  const selected = scopeSchema.safeParse(params.scope ?? 'all');
  let issue = selected.success ? null : '배치 조회 범위가 올바르지 않습니다.';
  let page = 1;
  try {
    if (Array.isArray(params.page)) throw new RequestError(400, '페이지 번호가 올바르지 않습니다.');
    page = parsePage(params.page, 1);
  } catch (error) {
    if (!(error instanceof RequestError)) throw error;
    issue = error.message;
  }
  const scope = selected.success ? selected.data : 'all';
  const { definitions, issue: definitionIssue } = await getAvailableDefinitions();
  const [metrics, batches] = await Promise.all([
    definitions ? getSummary(getPool(), definitions) : [],
    issue || (!definitions && scope === 'risky') ? null : listBatches(definitions, scope, page),
  ]);
  const risk = definitions?.batchRisk;
  return (
    <main className="pb-28">
      <header className="space-y-2 border-b pb-5">
        <Badge variant="outline">제조 운영 · 품질 관리</Badge>
        <h1>생산 품질 대시보드</h1>
        <p className="text-sm text-muted-foreground">생산 품질을 살피고, 위험 배치에 시정조치를 남기세요.</p>
        <Button asChild size="sm" variant="outline"><Link href="/supplier-scorecard">공급사 품질·납기 스코어카드</Link></Button>
      </header>
      <QualitySummary metrics={metrics} issue={definitionIssue} />
      <BatchList data={batches} scope={scope} issue={issue ?? definitionIssue}
        criterion={risk ? `위험 기준: 불량률 1,000개당 ${risk.threshold}개 ${comparisonLabel[risk.op]}` : null} />
    </main>
  );
}
