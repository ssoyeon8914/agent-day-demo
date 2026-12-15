import { z } from 'zod';

import { generateUi } from '@/lib/generate-ui';
import { errorResponse, readJson } from '@/lib/http';

export const runtime = 'nodejs';
const message = z.string().trim().min(1).max(500);
const input = z.strictObject({ question: message, history: z.array(message).max(6).default([]) });

export async function POST(request: Request) {
  try {
    const { question, history } = await readJson(request, input, '질문은 1~500자, 이전 질문은 최대 6개까지 입력할 수 있습니다.');
    return Response.json({ spec: await generateUi(question, history) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse(error);
  }
}
