import { batchIdSchema } from '@/lib/batches';
import { capaSchema, getCapa, saveCapa } from '@/lib/capa';
import { errorResponse, readJson, RequestError } from '@/lib/http';

type Context = { params: Promise<{ batchId: string }> };

async function idFrom(context: Context) {
  const parsed = batchIdSchema.safeParse((await context.params).batchId);
  if (!parsed.success) throw new RequestError(400, '배치 번호가 올바르지 않습니다.');
  return parsed.data;
}

export async function GET(_request: Request, context: Context) {
  try {
    return Response.json({ record: await getCapa(await idFrom(context)) });
  } catch (error) {
    return errorResponse(error);
  }
}

async function save(request: Request, context: Context, create: boolean) {
  try {
    const id = await idFrom(context);
    const fields = await readJson(request, capaSchema, '조치 내용, 상태, 날짜와 입력 길이를 확인해 주세요.');
    return Response.json({ record: await saveCapa(id, fields, create) }, { status: create ? 201 : 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export const POST = (request: Request, context: Context) => save(request, context, true);
export const PATCH = (request: Request, context: Context) => save(request, context, false);
