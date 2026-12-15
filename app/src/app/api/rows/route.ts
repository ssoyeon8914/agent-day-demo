import { errorResponse, parsePage, RequestError } from '@/lib/http';
import { batchTablePage } from '@/lib/readonly-db';
import { getQuery } from '@/lib/saved-queries';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const id = params.get('id');
    if (!id || !/^[a-f0-9]{32}$/.test(id)) throw new RequestError(400, '조회 번호가 올바르지 않습니다.');
    const page = parsePage(params.get('page'), 0);
    const query = getQuery(id);
    if (!query) throw new RequestError(404, '표의 조회 시간이 지났습니다. 다시 질문해 주세요.');
    return Response.json(await batchTablePage(query, page), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse(error);
  }
}
