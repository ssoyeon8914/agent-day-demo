'use client';

import type { Spec } from '@json-render/core';
import { defineRegistry, JSONUIProvider, Renderer } from '@json-render/react';
import { useEffect, useState } from 'react';

import { Badge } from '../badge';
import { Button } from '../button';
import { Card } from '../card';
import { catalog } from '../generative-catalog';
import { TableBody, TableCell, TableElement, TableHead, TableHeader, TableRow } from '../table';

type Rows = { columns: string[]; rows: (string | number)[][]; total: number; page: number; pageSize: number };
const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });

function PagedTable({ query }: { query: string }) {
  const [data, setData] = useState<Rows | null>(null);
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`/api/rows?id=${encodeURIComponent(query)}&page=${page}`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (!controller.signal.aborted) setData(result);
      } catch (issue) {
        if (!controller.signal.aborted) setError(issue instanceof Error ? issue.message : '표를 읽을 수 없습니다.');
      }
    })();
    return () => controller.abort();
  }, [page, query, retry]);

  if (error) return <div className="space-y-2"><p role="alert">{error}</p>
    <Button size="sm" variant="outline" onClick={() => { setError(''); setRetry(retry + 1); }}>다시 시도</Button></div>;
  if (!data || data.page !== page) return <p role="status">표를 불러오는 중입니다.</p>;
  if (!data.total) return <p>조건에 맞는 배치가 없습니다.</p>;
  return <div className="min-w-0 space-y-2">
    <TableElement className="whitespace-nowrap" aria-label="챗봇 조회 결과">
      <TableHeader><TableRow>{data.columns.map(column => <TableHead key={column} scope="col">{column}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{data.rows.map(row => <TableRow key={row[0]}>
        {row.map((cell, index) => <TableCell key={data.columns[index]}>{typeof cell === 'number' ? format.format(cell) : cell}</TableCell>)}
      </TableRow>)}</TableBody>
    </TableElement>
    <nav aria-label="챗봇 표 페이지" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="mr-auto">{format.format(data.total)}건 · {page + 1} / {Math.ceil(data.total / data.pageSize)}</span>
      <Button size="sm" variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>이전</Button>
      <Button size="sm" variant="outline" disabled={(page + 1) * data.pageSize >= data.total} onClick={() => setPage(page + 1)}>다음</Button>
    </nav>
  </div>;
}

const { registry } = defineRegistry(catalog, {
  components: {
    Stack: ({ children }) => <div className="min-w-0 space-y-2">{children}</div>,
    Card: ({ children }) => <Card className="min-w-0 space-y-2 p-3">{children}</Card>,
    Metric: ({ props }) => <div className="space-y-1">
      <p className="text-sm text-muted-foreground">{props.label}</p>
      <p className="text-xl font-semibold tabular-nums">
        {props.value === null ? '계산할 배치가 없습니다.' : <>{format.format(props.value)} <span className="text-sm font-normal">{props.unit}</span></>}
      </p>
    </div>,
    Badge: ({ props }) => <Badge variant="outline">{props.text}</Badge>,
    Text: ({ props }) => <p className="text-sm">{props.text}</p>,
    DataTable: ({ props }) => <PagedTable query={props.query} />,
  },
});

export function GenerativeView({ spec }: { spec: Spec }) {
  return <JSONUIProvider registry={registry} initialState={spec.state ?? {}}>
    <Renderer spec={spec} registry={registry} />
  </JSONUIProvider>;
}
