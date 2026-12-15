import { z } from 'zod';

export class RequestError extends Error {
  constructor(public status: number, message: string, cause?: unknown) {
    super(message, { cause });
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof RequestError) {
    if (error.status >= 500) console.error(error);
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return Response.json({ error: '서버에서 요청을 처리하지 못했습니다.' }, { status: 500 });
}

export async function readJson<T>(request: Request, schema: z.ZodType<T>, message: string) {
  const body: unknown = await request.json().catch(() => {
    throw new RequestError(400, '요청 본문을 읽을 수 없습니다.');
  });
  const result = schema.safeParse(body);
  if (!result.success) throw new RequestError(400, message, result.error);
  return result.data;
}

export function parsePage(value: string | null | undefined, first: 0 | 1) {
  if (value == null) return first;
  const page = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(page) || page < first || page > 1_000_000) {
    throw new RequestError(400, '페이지 번호가 올바르지 않습니다.');
  }
  return page;
}
