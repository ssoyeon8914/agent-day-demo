import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@repo/ui/card';
import { Link } from '@repo/ui/link';
import { TableBody, TableCell, TableElement, TableHead, TableHeader, TableRow } from '@repo/ui/table';

import type { BatchScope, listBatches } from '@/lib/batches';
import { CapaForm } from './capa-form';

const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });

export function BatchList({ data, scope, issue, criterion }: {
  data: Awaited<ReturnType<typeof listBatches>> | null;
  scope: BatchScope;
  issue: string | null;
  criterion: string | null;
}) {
  const url = (target: BatchScope, page = 1) => `/?scope=${target}&page=${page}#batches`;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <section id="batches" aria-labelledby="batch-heading">
      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="batch-heading">배치 목록</h2>
            <nav aria-label="배치 조회 범위" className="flex gap-2">
              <Button asChild size="sm" variant={scope === 'all' ? 'default' : 'outline'}>
                <Link href={url('all')} aria-current={scope === 'all' ? 'page' : undefined}>전체 배치</Link>
              </Button>
              <Button asChild size="sm" variant={scope === 'risky' ? 'default' : 'outline'}>
                <Link href={url('risky')} aria-current={scope === 'risky' ? 'page' : undefined}>위험만 보기</Link>
              </Button>
            </nav>
          </div>
          <CardDescription>{criterion ?? '위험 기준을 확인할 수 없습니다.'}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {issue && <p role="status" className="text-sm text-muted-foreground">{issue}</p>}
          {data && (data.batches.length ? (
            <>
            <p className="text-xs text-muted-foreground sm:hidden">표를 옆으로 밀면 생산량과 품질 수치를 볼 수 있습니다.</p>
            <TableElement className="whitespace-nowrap" aria-label="생산 배치">
              <TableHeader><TableRow>
                {['배치 번호', '판정', '시정조치 (CAPA)', '불량률 (1,000개당 개수)', '생산량 (개)', '품질 점수'].map(title =>
                  <TableHead key={title} scope="col">{title}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>{data.batches.map(batch => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium">{batch.id}</TableCell>
                  <TableCell><Badge variant={batch.risky ? 'destructive' : 'secondary'}>
                    {batch.risky === null ? '판정 불가' : batch.risky ? '위험' : '정상'}
                  </Badge></TableCell>
                  <TableCell>{batch.risky || batch.hasAction
                    ? <CapaForm batchId={batch.id} hasAction={batch.hasAction} />
                    : <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell>{format.format(Number(batch.defectRate))}</TableCell>
                  <TableCell>{format.format(batch.volume)}</TableCell>
                  <TableCell>{format.format(Number(batch.qualityScore))}</TableCell>
                </TableRow>
              ))}</TableBody>
            </TableElement>
            </>
          ) : <p>{data.total ? '이 페이지에 배치가 없습니다.' : scope === 'risky' ? '위험 배치가 없습니다.' : '표시할 배치가 없습니다.'}</p>)}
          {data && <nav aria-label="배치 페이지" className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-auto text-muted-foreground">{format.format(data.total)}건 · {data.page} / {pages} 페이지</span>
            {data.page > 1 && <Button asChild variant="outline" size="sm"><Link href={url(scope, Math.min(data.page - 1, pages))}>이전</Link></Button>}
            {data.page < pages && <Button asChild variant="outline" size="sm"><Link href={url(scope, data.page + 1)}>다음</Link></Button>}
          </nav>}
        </CardContent>
      </Card>
    </section>
  );
}
