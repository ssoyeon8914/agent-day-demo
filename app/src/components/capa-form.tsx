'use client';

import { Button } from '@repo/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Textarea } from '@repo/ui/textarea';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import type { CapaFields } from '@/lib/capa';

const initial: CapaFields = { action: '', cause: null, assignee: null, dueDate: null, status: 'in_progress' };

export function CapaForm({ batchId, hasAction }: { batchId: string; hasAction: boolean }) {
  const router = useRouter();
  const url = `/api/capa/${batchId}`;
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<CapaFields>(initial);
  const [existing, setExisting] = useState(hasAction);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function load() {
    setLoading(true);
    setReady(false);
    setError('');
    setSaved(false);
    try {
      const response = await fetch(url, { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setExisting(body.record !== null);
      setFields(body.record ?? initial);
      setReady(true);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : '기록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    const { action, cause, assignee, dueDate, status } = fields;
    try {
      const response = await fetch(url, {
        method: existing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, cause, assignee, dueDate, status }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setFields(body.record);
      setExisting(true);
      setSaved(true);
      router.refresh();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : '저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => {
      if (saving || (loading && !next)) return;
      setOpen(next);
      if (next) void load();
    }}>
      <DialogTrigger asChild><Button type="button" size="sm" variant="outline">{existing || hasAction ? '조치 수정' : '조치 등록'}</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-11/12 overflow-y-auto rounded-lg sm:w-full">
        <DialogTitle>시정조치 · {batchId}</DialogTitle>
        <DialogDescription>문제를 바로잡기 위해 한 배치에 기록을 한 건 남길 수 있습니다.</DialogDescription>
        {loading && <p role="status">기록을 불러오는 중입니다.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!ready && !loading && <Button type="button" variant="outline" onClick={load}>다시 불러오기</Button>}
        {ready && <form onSubmit={submit} className="space-y-3">
          <fieldset disabled={saving} className="space-y-3">
            <label className="block space-y-1 text-sm"><span>조치 내용 (필수)</span>
              <Textarea required maxLength={4000} value={fields.action} onChange={event => setFields({ ...fields, action: event.target.value })} />
            </label>
            <label className="block space-y-1 text-sm"><span>원인</span>
              <Textarea maxLength={4000} value={fields.cause ?? ''} onChange={event => setFields({ ...fields, cause: event.target.value })} />
            </label>
            <label className="block space-y-1 text-sm"><span>담당자</span>
              <Input maxLength={200} value={fields.assignee ?? ''} onChange={event => setFields({ ...fields, assignee: event.target.value })} />
            </label>
            <label className="block space-y-1 text-sm"><span>완료 예정일</span>
              <Input type="date" min="0001-01-01" max="9999-12-31" value={fields.dueDate ?? ''} onChange={event => setFields({ ...fields, dueDate: event.target.value || null })} />
            </label>
            <label className="block space-y-1 text-sm"><span>상태</span>
              <select className="block w-full rounded-md border border-input bg-background px-3 py-2" value={fields.status}
                onChange={event => setFields({ ...fields, status: event.target.value === 'completed' ? 'completed' : 'in_progress' })}>
                <option value="in_progress">진행 중</option><option value="completed">완료</option>
              </select>
            </label>
          </fieldset>
          <Button type="submit" disabled={saving} isLoading={saving}>저장</Button>
          {saved && <p role="status" className="text-sm">시정조치를 저장했습니다.</p>}
        </form>}
      </DialogContent>
    </Dialog>
  );
}
