import { listBatches, scopeSchema } from '@/lib/batches';
import { errorResponse, parsePage, RequestError } from '@/lib/http';
import { getAvailableDefinitions } from '@/lib/quality-definitions';

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const scope = scopeSchema.safeParse(params.get('scope') ?? 'all');
    if (!scope.success) throw new RequestError(400, '배치 조회 범위가 올바르지 않습니다.');
    const page = parsePage(params.get('page'), 1);
    const { definitions, issue } = await getAvailableDefinitions();
    if (issue && scope.data === 'risky') throw new RequestError(503, issue);
    return Response.json({ ...await listBatches(definitions, scope.data, page), issue });
  } catch (error) {
    return errorResponse(error);
  }
}
