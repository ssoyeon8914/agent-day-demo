import { batchIdSchema, type BatchScope } from './batches';
import { RequestError } from './http';
import type { QualityDefinitions } from './quality-definitions';
import type { BatchFilter } from './readonly-db';

type Intent = { kind: 'table'; filter: BatchFilter } | { kind: 'metric'; ids: string[] };
type Metric = QualityDefinitions['metrics'][number];

export function chatIntent(question: string, history: string[], definitions: QualityDefinitions): Intent {
  const text = question.toLowerCase().normalize('NFKC');
  if (/시정\s*조치|capa|담당자|예정일|이메일|삭제|수정|업데이트|등록|추가|변경|제품별|라인별|어제|오늘|지난|기간|날짜|생산일|corrective|\b(update|insert|delete|drop|yesterday|today|product|line)\b/i.test(text)) {
    throw new RequestError(422, '배치, 품질 지표, 위험 배치 목록만 조회할 수 있습니다. 시정조치나 기록 변경은 지원하지 않습니다.');
  }
  const isRisky = (value: string) => /위험|\brisk(?:y)?\b/.test(value);
  const isAll = (value: string) => /전체|총\s*배치|\ball\b|\btotal\b/.test(value);
  const batch = text.match(/\bb-\d{4,10}\b/i)?.[0];
  const count = /몇\s*(건|개)|건수|배치\s*수|\bcount\b|how many/.test(text);
  const table = /목록|리스트|표로|표\s|\blist\b|\btable\b/.test(text);
  const followup = /^(그럼|그러면|그중|그 중|그것|그건|그 배치|그 조건|then\b|and\b)/.test(text) || /^(목록|건수|표로)/.test(text);
  const previous = followup ? history.slice().reverse().map(value => value.toLowerCase()) : [];
  const lastScope = previous.find(value => isAll(value) || isRisky(value));
  const lastBatch = previous.find(value => isAll(value) || isRisky(value) || /\bb-\d{4,10}\b/i.test(value));
  const scope: BatchScope = isRisky(text) || (!isAll(text) && lastScope && isRisky(lastScope)) ? 'risky' : 'all';
  const id = batch ?? (!isAll(text) && !isRisky(text) ? lastBatch?.match(/\bb-\d{4,10}\b/i)?.[0] : undefined);
  if (id || table || (!count && isRisky(text) && /어떤|찾|보여|알려|what|show/.test(text))) {
    return { kind: 'table', filter: { scope, batchId: id ? batchIdSchema.parse(id) : undefined } };
  }
  let matches: Metric[];
  if (count) {
    matches = definitions.metrics.filter(metric => metric.aggregation === 'count' && (metric.scope ?? 'all') === scope);
  } else {
    const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, '');
    matches = definitions.metrics.filter(metric => normalize(text).includes(normalize(metric.label)));
    if (!matches.length && /불량률|defect rate/.test(text) && /평균|average/.test(text) && !isRisky(text)) {
      matches = definitions.metrics.filter(metric => metric.aggregation === 'average' && metric.field === 'defect_rate');
    }
    if (!matches.length && /품질\s*(지표|현황)|요약|\bkpi(s)?\b|summary/.test(text)) matches = definitions.metrics;
  }
  if (!matches.length) {
    throw new RequestError(422, '질문에 맞는 조회를 찾지 못했습니다. “배치 불량률 평균”, “위험 배치 몇 건이야?” 또는 “위험 배치 목록 보여 줘”처럼 물어보세요.');
  }
  return { kind: 'metric', ids: matches.map(metric => metric.id) };
}
