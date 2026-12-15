'use client';

import type { Spec } from '@json-render/core';
import { MessageCircle, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Button } from '../button';
import { Card } from '../card';
import { GenerativeView } from '../generative-view';
import { Input } from '../input';

type Turn = { id: string; question: string; spec?: Spec; error?: string };

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [waiting, setWaiting] = useState(false);
  const tail = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { tail.current?.scrollIntoView({ block: 'nearest' }); }, [open, turns, waiting]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || waiting) return;
    const turn = { id: crypto.randomUUID(), question: text };
    const history = turns.filter(item => item.spec).slice(-6).map(item => item.question);
    setTurns([...turns, turn]);
    setQuestion('');
    setWaiting(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, history }),
      });
      const answer = await response.json();
      if (!response.ok) throw new Error(answer.error);
      setTurns(items => items.map(item => item.id === turn.id ? { ...item, spec: answer.spec } : item));
    } catch (issue) {
      setTurns(items => items.map(item => item.id === turn.id
        ? { ...item, error: issue instanceof Error ? issue.message : '답변을 받지 못했습니다.' } : item));
    } finally {
      setWaiting(false);
    }
  }

  return <div className="fixed inset-x-4 bottom-4 z-40 flex flex-col items-end gap-2 sm:left-auto">
    {open && <Card id="quality-chat" role="region" aria-labelledby="quality-chat-title"
      className="flex max-h-[75dvh] w-full min-w-0 flex-col overflow-hidden shadow-lg sm:w-96"
      onKeyDown={event => { if (event.key === 'Escape') close(); }}>
      <header className="flex items-center justify-between gap-2 border-b px-4 py-2">
        <h2 id="quality-chat-title">품질 데이터 챗봇</h2>
        <Button type="button" size="icon" variant="ghost" aria-label="챗봇 닫기" onClick={close}><X size={18} /></Button>
      </header>
      <div className="min-h-24 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {!turns.length && <p className="text-sm text-muted-foreground">배치와 품질 지표를 물어보세요. 예: “위험 배치 몇 건이야?” 또는 “위험 배치 목록 보여 줘”.</p>}
        {turns.map(turn => <div key={turn.id} className="min-w-0 space-y-2">
          <p className="ml-auto w-fit max-w-full break-words rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">{turn.question}</p>
          {turn.spec && <GenerativeView spec={turn.spec} />}
          {turn.error && <p role="alert" className="break-words text-sm text-destructive">{turn.error}</p>}
        </div>)}
        {waiting && <p role="status" className="text-sm text-muted-foreground">답변을 준비하고 있습니다.</p>}
        <div ref={tail} />
      </div>
      <form className="flex gap-2 border-t p-3" onSubmit={submit}>
        <Input ref={input} className="min-w-0" aria-label="품질 데이터 질문" placeholder="질문을 입력하세요" maxLength={500}
          value={question} onChange={event => setQuestion(event.target.value)} />
        <Button type="submit" disabled={waiting || !question.trim()}>보내기</Button>
      </form>
    </Card>}
    <Button type="button" ref={launcher} size="icon" className="size-12 rounded-full shadow-md"
      aria-controls={open ? 'quality-chat' : undefined} aria-expanded={open} aria-label={open ? '챗봇 접기' : '품질 챗봇 열기'}
      onClick={() => { if (open) close(); else setOpen(true); }}>
      {open ? <X size={20} /> : <MessageCircle size={20} />}
    </Button>
  </div>;
}
