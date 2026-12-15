import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Link } from '@repo/ui/link';

import { SupplierScorecardList } from '@/components/supplier-scorecard-list';
import { parsePage, RequestError } from '@/lib/http';
import { DELIVERY_DELAY_THRESHOLD, listSupplierBatches, SUPPLIER_QUALITY_THRESHOLD } from '@/lib/supplier-scorecard';

export const dynamic = 'force-dynamic';
export const metadata = { title: '공급사 품질·납기 스코어카드' };

export default async function SupplierScorecardPage({ searchParams }: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { page: value } = await searchParams;
  let issue = '';
  let data: Awaited<ReturnType<typeof listSupplierBatches>> | null = null;
  try {
    if (Array.isArray(value)) throw new RequestError(400, '페이지 번호가 올바르지 않습니다.');
    data = await listSupplierBatches(parsePage(value, 1));
  } catch (error) {
    if (error instanceof RequestError) {
      issue = error.message;
    } else {
      console.error('Failed to load supplier scorecard', error);
      issue = '스코어카드를 불러오지 못했습니다. 다시 시도해 주세요.';
    }
  }

  return (
    <main className="pb-28">
      <header className="space-y-2 border-b pb-5">
        <Badge variant="outline">제조 운영 · 품질 관리</Badge>
        <h1>공급사 품질·납기 스코어카드</h1>
        <p className="text-sm text-muted-foreground">배치별로 공급사 품질과 납기 지연을 확인하고 개선 요청을 남기세요.</p>
        <Button asChild size="sm" variant="outline"><Link href="/">대시보드로 돌아가기</Link></Button>
      </header>
      <SupplierScorecardList data={data} issue={issue}
        criterion={`시연 기준: 공급사 품질 ${SUPPLIER_QUALITY_THRESHOLD} 미만 · 납기 지연 ${DELIVERY_DELAY_THRESHOLD} 이상. 납기 지연은 단위 없이 원본 값으로 표시합니다.`} />
    </main>
  );
}
