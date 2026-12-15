import { CopilotClient, defineTool } from '@github/copilot-sdk';
import { compileSpecStream, validateSpec, type Spec } from '@json-render/core';
import { blocks, catalog } from '@repo/ui/generative-catalog';
import { z } from 'zod';

import { env } from '@/config/env';
import { chatIntent } from './chat-intent';
import { RequestError } from './http';
import { getDefinitions } from './quality-definitions';
import { getSummary } from './quality-queries';
import { readonly, type BatchTable } from './readonly-db';
import { saveQuery } from './saved-queries';
import { uiNotes } from './ui-notes';

type Metric = { label: string; value: number | null; unit: string };
type Result = { kind: 'metric'; metrics: Metric[] } | { kind: 'table'; query: BatchTable };
const key = z.string().regex(/^[a-z][a-z0-9-]{0,40}$/);
const children = z.array(key).max(20);
const element = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('Stack'), props: blocks.Stack, children }),
  z.strictObject({ type: z.literal('Card'), props: blocks.Card, children }),
  z.strictObject({ type: z.literal('Metric'), props: blocks.Metric, children: z.tuple([]) }),
  z.strictObject({ type: z.literal('DataTable'), props: z.strictObject({ query: z.literal('result-1') }), children: z.tuple([]) }),
]);
const safePatch = z.union([
  z.strictObject({ op: z.literal('add'), path: z.literal('/root'), value: key }),
  z.strictObject({ op: z.literal('add'), path: z.string().regex(/^\/elements\/[a-z][a-z0-9-]{0,40}$/), value: element }),
]);

function renderAnswer(message: string, result: Result): Spec {
  const text = message.trim().replace(/^```(?:jsonl|json)?\s*\n([\s\S]*?)\n```$/i, '$1');
  const lines = text.split('\n').filter(line => line.trim());
  if (text.length > 20000 || lines.length > 48) throw new Error('Invalid answer size');
  const patches = lines.map(line => safePatch.parse(JSON.parse(line)));
  if (new Set(patches.map(patch => patch.path)).size !== patches.length ||
    patches.some(patch => patch.path === '/elements/constructor' || patch.path === '/elements/prototype')) {
    throw new Error('Invalid result paths');
  }
  const spec = z.strictObject({ root: key, elements: z.record(key, element) })
    .parse(compileSpecStream(patches.map(patch => JSON.stringify(patch)).join('\n')));

  const visited = new Set<string>();
  const refs = new Set<string>();
  function visit(id: string) {
    if (!Object.hasOwn(spec.elements, id) || visited.has(id)) throw new Error('Invalid answer hierarchy');
    visited.add(id);
    const node = spec.elements[id];
    if (node.type === 'Metric') {
      const metric = result.kind === 'metric' && result.metrics[Number(node.props.ref.slice(7)) - 1];
      if (!metric || refs.has(node.props.ref) || node.props.value !== null ||
        node.props.label !== null || node.props.unit !== null) throw new Error('Invalid metric reference');
      refs.add(node.props.ref);
      const { label, value, unit } = metric;
      Object.assign(node.props, { label, value, unit });
    } else if (node.type === 'DataTable') {
      if (result.kind !== 'table' || refs.has(node.props.query)) throw new Error('Invalid table reference');
      refs.add(node.props.query);
    } else {
      node.children.forEach(visit);
    }
  }
  visit(spec.root);
  if (visited.size !== Object.keys(spec.elements).length ||
    refs.size !== (result.kind === 'metric' ? result.metrics.length : 1) ||
    !validateSpec(spec, { checkOrphans: true }).valid) throw new Error('Incomplete answer');

  const tableRef = result.kind === 'table' ? saveQuery(result.query) : null;
  return {
    root: spec.root,
    elements: Object.fromEntries(Object.entries(spec.elements).map(([id, node]) =>
      [id, node.type === 'DataTable' && tableRef ? { ...node, props: { query: tableRef } } : node])),
  };
}

export async function generateUi(question: string, history: string[]) {
  const definitions = await getDefinitions();
  const intent = chatIntent(question, history, definitions);
  const token = env.copilotToken;
  if (!token) throw new RequestError(503, 'Codespace의 챗봇 인증을 사용할 수 없습니다.');

  const client = new CopilotClient({
    gitHubToken: token,
    useLoggedInUser: false,
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      LANG: process.env.LANG,
      TMPDIR: process.env.TMPDIR,
      COPILOT_CLI_PATH: undefined,
    },
  });
  let resultPromise: Promise<Result> | undefined;
  const query = defineTool('query_database', {
    description: 'Read the validated batch or KPI request and return opaque view references, never records or values.',
    parameters: z.strictObject({}),
    skipPermission: true,
    handler: async () => {
      resultPromise ??= (async (): Promise<Result> => {
        if (intent.kind === 'table') return { kind: 'table', query: { filter: intent.filter, risk: definitions.batchRisk } };
        const metrics = definitions.metrics.filter(metric => intent.ids.includes(metric.id));
        return { kind: 'metric', metrics: await readonly(db => getSummary(db, { ...definitions, metrics })) };
      })();
      const result = await resultPromise;
      return result.kind === 'table' ? [{ type: 'DataTable', ref: 'result-1' }]
        : result.metrics.map((_, index) => ({ type: 'Metric', ref: `result-${index + 1}` }));
    },
  });
  try {
    await client.start();
    const session = await client.createSession({
      model: env.model,
      tools: [query],
      availableTools: [query.name],
      onPermissionRequest: () => ({ kind: 'denied-interactively-by-user' }),
      enableConfigDiscovery: false,
      enableFileHooks: false,
      enableHostGitOperations: false,
      enableSessionStore: false,
      enableSkills: false,
      systemMessage: {
        mode: 'replace',
        content: catalog.prompt({
          system: `Compose a UI for a Korean production quality dashboard. ${uiNotes.join('\n')}`,
          customRules: [
            'Call query_database once before writing any output. You only get result references.',
            'Return JSONL patches only: add /root with a string, and add /elements/ID once per element with a complete object containing type, props, children.',
            'Use lowercase IDs beginning with a letter, using only letters, digits and hyphens. No whole-spec objects, state, actions, text, or other patches.',
            'Use Stack or Card with props {} to group results. Include each returned reference exactly once, with children [] on each leaf.',
            'For DataTable, set props to {"query":"result-1"}. For Metric, set props to {"ref":"result-1","label":null,"value":null,"unit":null}, using the exact ref from the tool.',
            'Server fills all numbers, labels and rows. Never add literals, Badge, or Text.',
          ],
        }),
      },
    });
    try {
      const reply = await session.sendAndWait({ prompt: `Build the ${intent.kind === 'table' ? 'table' : 'numeric'} answer from the database tool.` }, 90_000);
      if (!reply || !resultPromise) throw new Error('Copilot did not produce a data answer');
      return renderAnswer(reply.data.content, await resultPromise);
    } finally {
      await session.disconnect();
    }
  } catch (error) {
    throw new RequestError(502, '챗봇이 답변을 만들지 못했습니다. 다시 질문해 주세요.', error);
  } finally {
    await client.stop();
  }
}
