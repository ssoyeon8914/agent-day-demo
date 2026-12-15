'use client';

import { Button } from '@repo/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@repo/ui/dialog';
import { Textarea } from '@repo/ui/textarea';
import { useState, type FormEvent } from 'react';

import type { listImprovementRequests } from '@/lib/supplier-improvement-requests';

const utcDate = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC',
});

export function SupplierImprovementForm({ batchId }: { batchId: string }) {
  const url = `/api/supplier-improvement-requests/${batchId}`;
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [history, setHistory] = useState<Awaited<ReturnType<typeof listImprovementRequests>> | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyError, setHistoryError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const pages = history ? Math.max(1, Math.ceil(history.total / history.pageSize)) : 1;

  async function load(page: number) {
    setHistoryPage(page);
    setLoading(true);
    setHistoryError('');
    setHistory(null);
    try {
      const response = await fetch(`${url}?page=${page}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`History request failed (${response.status})`);
      setHistory(await response.json());
    } catch (error) {
      console.error(error);
      setHistoryError('요청 이력을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || saving) return;
    setSaveError('');
    setSaved(false);
    if (!content.trim()) {
      setSaveError('요청 내용을 입력해 주세요.');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) throw new Error(`Save request failed (${response.status})`);
      setContent('');
      setSaved(true);
      await load(1);
    } catch (error) {
      console.error(error);
      setSaveError('개선 요청을 저장하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => {
      if (saving || loading) return;
      setOpen(next);
      if (next) {
        setSaved(false);
        setSaveError('');
        void load(1);
      }
    }}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline" className="h-auto max-w-full whitespace-normal px-2 py-1"
          aria-label={`${batchId} 공급사 개선 요청`}>공급사 개선 요청</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-11/12 overflow-y-auto rounded-lg sm:w-full">
        <DialogTitle className="pr-6">공급사 개선 요청 · {batchId}</DialogTitle>
        <DialogDescription>이 배치에 요청을 추가합니다. 공급사에 직접 보내지는 않습니다.</DialogDescription>
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1 text-sm"><span>요청 내용 (필수)</span>
            <Textarea required maxLength={4000} disabled={saving} value={content}
              onChange={event => {
                setContent(event.target.value);
                setSaved(false);
                setSaveError('');
              }} />
          </label>
          <Button type="submit" disabled={saving || loading} isLoading={saving}>저장</Button>
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          {saved && <p role="status" className="text-sm">개선 요청을 저장했습니다.</p>}
        </form>
        <section className="min-w-0 space-y-3 border-t pt-4" aria-label="저장 이력">
          <h3>저장 이력</h3>
          {loading && <p role="status" className="text-sm">이력을 불러오는 중입니다.</p>}
          {historyError && <>
            <p role="alert" className="text-sm text-destructive">{historyError}</p>
            <Button type="button" variant="outline" size="sm" disabled={saving}
              onClick={() => void load(historyPage)}>이력 다시 불러오기</Button>
          </>}
          {history && (history.records.length ? <ul className="divide-y rounded-md border">
            {history.records.map(record => <li key={record.id} className="space-y-1 p-3 text-sm">
              <time className="text-muted-foreground" dateTime={record.createdAt}>{utcDate.format(new Date(record.createdAt))} UTC</time>
              <p className="whitespace-pre-wrap wrap-anywhere">{record.content}</p>
            </li>)}
          </ul> : <p className="text-sm">{history.total ? '이 페이지에 기록이 없습니다.' : '아직 저장한 개선 요청이 없습니다.'}</p>)}
          {history && pages > 1 && <nav aria-label="개선 요청 이력 페이지" className="flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-auto text-muted-foreground">{history.page} / {pages} 페이지</span>
            {history.page > 1 && <Button type="button" variant="outline" size="sm" disabled={saving}
              onClick={() => void load(history.page - 1)}>이전</Button>}
            {history.page < pages && <Button type="button" variant="outline" size="sm" disabled={saving}
              onClick={() => void load(history.page + 1)}>다음</Button>}
          </nav>}
        </section>
      </DialogContent>
    </Dialog>
  );
}
