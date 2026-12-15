import { batchIdSchema } from '@/lib/batches';
import { errorResponse, parsePage, readJson, RequestError } from '@/lib/http';
import { addImprovementRequest, improvementRequestSchema, listImprovementRequests } from '@/lib/supplier-improvement-requests';

type Context = { params: Promise<{ batchId: string }> };

async function idFrom(context: Context) {
  const parsed = batchIdSchema.safeParse((await context.params).batchId);
  if (!parsed.success) throw new RequestError(400, '배치 번호가 올바르지 않습니다.');
  return parsed.data;
}

export async function GET(request: Request, context: Context) {
  try {
    const batchId = await idFrom(context);
    const pages = new URL(request.url).searchParams.getAll('page');
    if (pages.length > 1) throw new RequestError(400, '페이지 번호가 올바르지 않습니다.');
    const page = parsePage(pages[0], 1);
    return Response.json(await listImprovementRequests(batchId, page), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const batchId = await idFrom(context);
    const { content } = await readJson(request, improvementRequestSchema, '요청 내용을 1~4,000자로 입력해 주세요.');
    return Response.json({ record: await addImprovementRequest(batchId, content) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
