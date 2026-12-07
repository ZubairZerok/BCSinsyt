import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, Clock, Eye, EyeOff, FileText, Lightbulb, Loader2, PenLine, Play, Pause, RotateCcw, Send, Sparkles } from 'lucide-react';
import { getState, logActivity, update, useStore, uid } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnNum, clock, relativeDay, wordCount } from '../../lib/bn';
import { PageHeader, EmptyState } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar, Ring } from '../../components/ui/Progress';
import { toast } from '../../components/ui/Toast';
import { WRITTEN_QUESTIONS } from '../../data/written';
import { SUBJECT_SHORT } from '../../services/content';
import { AI_ENABLED, evaluateWritten, keywordHit } from '../../services/evaluator';
import { Markdown } from '../learn/Markdown';
import type { WrittenQuestion, WrittenSubmission } from '../../types';

export default function WrittenPage() {
  const submissions = useStore((s) => s.written);
  const drafts = useStore((s) => s.writtenDrafts);
  const [openId, setOpenId] = useState<string | null>(null);
  const q = WRITTEN_QUESTIONS.find((x) => x.id === openId);

  if (q) return <Writer q={q} onBack={() => setOpenId(null)} />;

  return (
    <div>
      <PageHeader
        eyebrow={<><PenLine className="h-3.5 w-3.5" /> লিখিত</>}
        title="লিখে লিখে প্রস্তুতি"
        description="সময় ধরে উত্তর লিখুন — ভূমিকা, বিশ্লেষণ, তথ্য ও উপসংহার মিলিয়ে মূল্যায়ন পাবেন, সাথে মডেল উত্তর।"
      />
      <Card tone="plain" pad="sm" className="mb-5 flex gap-3 text-[13px] text-ink-600">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <span>
          {AI_ENABLED ? (
            <>AI মূল্যায়ন চালু আছে; সংযোগ না পেলে স্বয়ংক্রিয় রুব্রিক ব্যবহার হবে।</>
          ) : (
            <>
              মূল্যায়ন হয় একটি স্বচ্ছ <b>রুব্রিক</b> দিয়ে: মূল ধারণা (৪০%), কাঠামো (২৫%), দৈর্ঘ্য (২০%) ও তথ্য-প্রমাণ (১৫%)। এটি পরীক্ষকের বিকল্প নয় — মডেল উত্তরের সাথে মিলিয়ে নিজেও যাচাই করুন।
            </>
          )}
        </span>
      </Card>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {WRITTEN_QUESTIONS.map((wq) => {
          const subs = submissions.filter((s) => s.questionId === wq.id);
          const best = subs.reduce((m, s) => Math.max(m, s.evaluation.score), 0);
          const draft = drafts[wq.id];
          return (
            <button key={wq.id} onClick={() => setOpenId(wq.id)} className="tile tile-hover flex flex-col p-4 text-left sm:p-5">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <Badge tone="lime">{SUBJECT_SHORT[wq.subjectCode]}</Badge>
                <Badge tone="neutral">{bn(wq.marks)} নম্বর</Badge>
                <Badge tone="neutral">~{bn(wq.wordTarget)} শব্দ</Badge>
                {draft && <Badge tone="amber">খসড়া আছে</Badge>}
              </div>
              <p className="line-clamp-3 text-[14.5px] font-semibold leading-relaxed">{wq.questionBn}</p>
              <div className="mt-auto flex items-center justify-between pt-3 text-[12.5px] text-ink-500">
                <span>{subs.length ? `${bn(subs.length)} বার লিখেছেন • সেরা ${bnNum(best, 1)}/${bn(wq.marks)}` : 'এখনো লেখেননি'}</span>
                <span className="font-semibold text-brand-700">{draft ? 'চালিয়ে যান' : 'লিখুন'} →</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Writer({ q, onBack }: { q: WrittenQuestion; onBack: () => void }) {
  const submissions = useStore((s) => s.written).filter((s) => s.questionId === q.id);
  const [text, setText] = useState(() => getState().writtenDrafts[q.id] ?? '');
  const [hints, setHints] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<WrittenSubmission | null>(null);
  const [showModel, setShowModel] = useState(false);
  const saveTimer = useRef<number>();
  const abortRef = useRef<AbortController | null>(null);
  const suggested = q.marks * 2 * 60; // ~2 minutes per mark
  const words = wordCount(text);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, [running]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const onChange = (v: string) => {
    setText(v);
    if (!running && v.length > 0 && elapsed === 0) setRunning(true);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      update((s) => {
        const d = { ...s.writtenDrafts };
        if (v.trim()) d[q.id] = v;
        else delete d[q.id];
        return { writtenDrafts: d };
      });
    }, 400);
  };

  const submit = async () => {
    if (words < 30) {
      toast('মূল্যায়নের জন্য অন্তত ৩০ শব্দ লিখুন', 'warn');
      return;
    }
    setRunning(false);
    setEvaluating(true);
    abortRef.current = new AbortController();
    const evaluation = await evaluateWritten(q, text, abortRef.current.signal);
    const sub: WrittenSubmission = { id: uid('ws'), questionId: q.id, text, words, evaluation, submittedAt: new Date().toISOString() };
    window.clearTimeout(saveTimer.current);
    update((s) => {
      const d = { ...s.writtenDrafts };
      delete d[q.id];
      return { written: [sub, ...s.written].slice(0, 100), writtenDrafts: d };
    });
    logActivity({ written: 1 }, 15 + Math.round(evaluation.score));
    setResult(sub);
    setEvaluating(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const liveHits = useMemo(() => (hints ? q.requiredKeywords.map((k) => ({ k, hit: keywordHit(text, k) })) : []), [hints, text, q.requiredKeywords]);

  if (result) {
    const e = result.evaluation;
    const pct = (e.score / e.outOf) * 100;
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <button onClick={onBack} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-600 hover:bg-ink-900/5">
          <ArrowLeft className="h-4 w-4" /> সব প্রশ্ন
        </button>
        <Card tone="lime" pad="lg">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Ring value={pct} size={124} stroke={11}>
              <div className="text-center">
                <div className="num text-[28px] font-extrabold leading-none">{bnNum(e.score, 1)}</div>
                <div className="text-[12px] font-semibold text-ink-600">/ {bn(e.outOf)}</div>
              </div>
            </Ring>
            <div className="flex-1">
              <Badge tone={e.engine === 'ai' ? 'violet' : 'ink'}>{e.engine === 'ai' ? 'AI মূল্যায়ন' : 'রুব্রিক মূল্যায়ন'}</Badge>
              <p className="mt-2 text-[14px] text-ink-700">
                {bn(result.words)} শব্দ • লক্ষ্য ~{bn(q.wordTarget)} • সময় {clock(elapsed)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {e.breakdown.map((b) => (
                  <div key={b.label}>
                    <div className="flex justify-between text-[12px] font-medium text-ink-600">
                      <span>{b.label}</span>
                      <span className="num">{bn(b.value)}%</span>
                    </div>
                    <ProgressBar value={b.value} size="sm" tone="ink" className="mt-1 bg-white/60" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <h3 className="mb-2 flex items-center gap-2 text-[15px] font-bold">
              <Check className="h-4 w-4 text-brand-600" /> ভালো দিক
            </h3>
            <ul className="space-y-1.5 text-[14px] text-ink-700">
              {e.strengths.length ? e.strengths.map((s, i) => <li key={i}>• {s}</li>) : <li className="text-ink-500">এখনো উল্লেখযোগ্য দিক পাওয়া যায়নি — পাশের পরামর্শগুলো ধরে আবার লিখুন।</li>}
            </ul>
          </Card>
          <Card>
            <h3 className="mb-2 flex items-center gap-2 text-[15px] font-bold">
              <Lightbulb className="h-4 w-4 text-amber-500" /> উন্নতির সুযোগ
            </h3>
            <ul className="space-y-1.5 text-[14px] text-ink-700">
              {e.improvements.length ? e.improvements.map((s, i) => <li key={i}>• {s}</li>) : <li className="text-ink-500">চমৎকার — তেমন কিছু নেই।</li>}
            </ul>
          </Card>
        </div>
        <Card>
          <h3 className="mb-2 text-[15px] font-bold">মূল ধারণার উপস্থিতি</h3>
          <div className="flex flex-wrap gap-1.5">
            {e.matchedKeywords.map((k) => (
              <Badge key={k} tone="lime" icon={<Check className="h-3 w-3" />}>
                {k}
              </Badge>
            ))}
            {e.missingKeywords.map((k) => (
              <Badge key={k} tone="neutral" className="line-through decoration-ink-300">
                {k}
              </Badge>
            ))}
          </div>
        </Card>
        <ModelAnswer q={q} open={showModel} setOpen={setShowModel} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="dark"
            icon={<RotateCcw className="h-4 w-4" />}
            onClick={() => {
              setResult(null);
              setText('');
              setElapsed(0);
              setShowModel(false);
            }}
          >
            আবার লিখুন
          </Button>
          <Button variant="secondary" onClick={onBack}>
            অন্য প্রশ্ন
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={onBack} className="mb-3 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-600 hover:bg-ink-900/5">
        <ArrowLeft className="h-4 w-4" /> সব প্রশ্ন
      </button>
      <Card tone="strong" className="mb-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Badge tone="lime">{SUBJECT_SHORT[q.subjectCode]}</Badge>
          <Badge tone="neutral">{bn(q.marks)} নম্বর</Badge>
          <Badge tone="neutral" icon={<Clock className="h-3 w-3" />}>
            প্রস্তাবিত {bn(Math.round(suggested / 60))} মিনিট
          </Badge>
        </div>
        <h1 className="text-[17px] font-bold leading-relaxed sm:text-[19px]">{q.questionBn}</h1>
        {q.diagramHint && <p className="mt-2 text-[13px] text-ink-500">চিত্র/ছকের ইঙ্গিত: {q.diagramHint}</p>}
      </Card>

      <div className="sticky top-[calc(var(--safe-top)+56px)] z-20 -mx-4 mb-3 flex items-center gap-2 bg-white/70 px-4 py-2 backdrop-blur-xl sm:-mx-0 sm:rounded-2xl lg:top-2">
        <button
          onClick={() => setRunning((r) => !r)}
          className={cn('num inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-bold', elapsed > suggested ? 'bg-amber-100 text-amber-800' : 'bg-ink-900 text-white')}
          aria-label={running ? 'টাইমার থামান' : 'টাইমার চালু করুন'}
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {clock(elapsed)}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between text-[12px] font-semibold text-ink-500">
            <span className="num">
              {bn(words)} / {bn(q.wordTarget)} শব্দ
            </span>
            <span>{words >= q.wordTarget * 0.8 ? 'ভালো দৈর্ঘ্য' : ''}</span>
          </div>
          <ProgressBar value={words} max={q.wordTarget} size="sm" className="mt-1" />
        </div>
        <Button variant="ghost" size="sm" onClick={() => setHints((h) => !h)} icon={hints ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}>
          <span className="hidden sm:inline">ইঙ্গিত</span>
        </Button>
      </div>

      {hints && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {liveHits.map(({ k, hit }) => (
            <Badge key={k} tone={hit ? 'lime' : 'neutral'} icon={hit ? <Check className="h-3 w-3" /> : undefined}>
              {k}
            </Badge>
          ))}
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder={'ভূমিকা দিয়ে শুরু করুন…\n\nউপশিরোনাম ব্যবহার করতে নতুন লাইনে **শিরোনাম** লিখুন, পয়েন্টের জন্য "- " দিন।\n\nশেষে উপসংহার।'}
        className="field min-h-[55dvh] resize-y rounded-3xl p-4 text-[16px] leading-[1.85] sm:p-5"
        aria-label="আপনার উত্তর"
      />
      <p className="mt-1.5 text-[12px] text-ink-400">খসড়া স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।</p>

      <div className="sticky bottom-[calc(var(--safe-bottom)+88px)] z-20 mt-3 flex gap-2 lg:bottom-4">
        <Button block size="lg" onClick={submit} loading={evaluating} icon={!evaluating ? <Send className="h-4 w-4" /> : undefined} disabled={evaluating}>
          {evaluating ? 'মূল্যায়ন হচ্ছে…' : 'জমা দিয়ে মূল্যায়ন নিন'}
        </Button>
      </div>

      {submissions.length > 0 && (
        <section className="mt-8">
          <SectionTitle title="আগের উত্তর" />
          <div className="space-y-2">
            {submissions.slice(0, 5).map((s) => (
              <details key={s.id} className="glass group rounded-2xl">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                  <span className="num rounded-xl bg-brand-100 px-2.5 py-1 text-[13px] font-bold text-brand-900">
                    {bnNum(s.evaluation.score, 1)}/{bn(s.evaluation.outOf)}
                  </span>
                  <span className="flex-1 text-[13.5px] text-ink-600">
                    {relativeDay(s.submittedAt)} • {bn(s.words)} শব্দ
                  </span>
                  <ChevronDown className="h-4 w-4 text-ink-400 transition group-open:rotate-180" />
                </summary>
                <div className="whitespace-pre-wrap border-t border-ink-900/[0.06] px-4 pb-4 pt-3 text-[14px] leading-relaxed text-ink-700">{s.text}</div>
              </details>
            ))}
          </div>
        </section>
      )}
      {submissions.length === 0 && (
        <div className="mt-6">
          <ModelAnswer q={q} open={showModel} setOpen={setShowModel} warn />
        </div>
      )}
    </div>
  );
}

function ModelAnswer({ q, open, setOpen, warn }: { q: WrittenQuestion; open: boolean; setOpen: (v: boolean) => void; warn?: boolean }) {
  return (
    <Card pad="none" className="overflow-hidden">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 p-4 text-left sm:p-5" aria-expanded={open}>
        <FileText className="h-5 w-5 text-brand-600" />
        <span className="flex-1">
          <span className="block text-[15px] font-bold">মডেল উত্তর</span>
          {warn && !open && <span className="block text-[12.5px] text-ink-500">নিজে লেখার আগে দেখলে অনুশীলনের লাভ কমে যায়</span>}
        </span>
        <ChevronDown className={cn('h-4 w-4 text-ink-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="animate-fade-in border-t border-ink-900/[0.06] px-4 pb-5 pt-1 text-[15px] leading-[1.85] sm:px-6">
          <Markdown source={q.modelAnswerBn} />
        </div>
      )}
    </Card>
  );
}

