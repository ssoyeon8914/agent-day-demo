import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@repo/ui/card';
import { Link } from '@repo/ui/link';
import { TableBody, TableCell, TableElement, TableHead, TableHeader, TableRow } from '@repo/ui/table';

import type { listSupplierBatches } from '@/lib/supplier-scorecard';
import { SupplierImprovementForm } from './supplier-improvement-form';

const format = new Intl.NumberFormat('ko-KR');
const url = (page: number) => `/supplier-scorecard?page=${page}`;

export function SupplierScorecardList({ data, issue, criterion }: {
  data: Awaited<ReturnType<typeof listSupplierBatches>> | null;
  issue: string;
  criterion: string;
}) {
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <section aria-labelledby="scorecard-list-heading">
      <Card>
        <CardHeader>
          <h2 id="scorecard-list-heading">배치별 공급사 품질·납기</h2>
          <CardDescription>{criterion}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {issue && <div className="space-y-2">
            <p role="alert" className="text-sm text-destructive">{issue}</p>
            <Button asChild size="sm" variant="outline"><Link href={url(1)}>첫 페이지 열기</Link></Button>
          </div>}
          {data && (data.batches.length ? (
            <TableElement className="table-fixed" aria-labelledby="scorecard-list-heading">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-1/5">배치</TableHead>
                  <TableHead scope="col">공급사 품질</TableHead>
                  <TableHead scope="col" className="w-1/5">납기 지연</TableHead>
                  <TableHead scope="col">개선 요청</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.batches.map(batch => (
                  <TableRow key={batch.id}>
                    <TableHead scope="row" className="wrap-anywhere text-foreground">{batch.id}</TableHead>
                    <TableCell className="wrap-anywhere">
                      <div>{batch.supplierQuality}</div>
                      {batch.lowQuality && <Badge variant="destructive" className="mt-1 max-w-full break-keep px-1 sm:px-2.5">품질 저하</Badge>}
                    </TableCell>
                    <TableCell>
                      <div>{batch.deliveryDelay}</div>
                      {batch.longDelay && <Badge variant="destructive" className="mt-1 max-w-full break-keep px-1 sm:px-2.5">장기 지연</Badge>}
                    </TableCell>
                    <TableCell><SupplierImprovementForm batchId={batch.id} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </TableElement>
          ) : <p>{data.total ? '이 페이지에 배치가 없습니다.' : '표시할 배치가 없습니다.'}</p>)}
          {data && <nav aria-label="스코어카드 페이지" className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-auto text-muted-foreground">{format.format(data.total)}건 · {data.page} / {pages} 페이지</span>
            {data.page > 1 && <Button asChild variant="outline" size="sm"><Link href={url(Math.min(data.page - 1, pages))}>이전</Link></Button>}
            {data.page < pages && <Button asChild variant="outline" size="sm"><Link href={url(data.page + 1)}>다음</Link></Button>}
          </nav>}
        </CardContent>
      </Card>
    </section>
  );
}
