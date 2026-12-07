import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Flag, Grid3x3, Lightbulb, LogOut, Send, Timer, Trash2, X } from 'lucide-react';
import { getState, logActivity, update, useStore } from '../../lib/store';
import { celebrate } from '../../lib/celebrate';
import { cn } from '../../lib/cn';
import { bn, clock, optionLabel } from '../../lib/bn';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Sheet } from '../../components/ui/Sheet';
import { Kbd } from '../../components/ui/Misc';
import { toast } from '../../components/ui/Toast';
import { questionMap, SUBJECT_SHORT } from '../../services/content';
import { gradeExam, mergeQstats } from '../../services/exam';
import type { ActiveExam, OptionKey } from '../../types';

const MAX_SECONDS_PER_VISIT = 300;

export default function ExamRunner() {
  const navigate = useNavigate();
  const exam = useStore((s) => s.activeExam);
  const customQuestions = useStore((s) => s.customQuestions);
  const qmap = questionMap(customQuestions);
  const [now, setNow] = useState(() => Date.now());
  const [navOpen, setNavOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const submitting = useRef(false);
  const shownAt = useRef(Date.now());
  const touch = useRef<{ x: number; y: number } | null>(null);

  const index = exam ? Math.min(exam.current, exam.questionIds.length - 1) : 0;
  const qid = exam?.questionIds[index];
  const q = qid ? qmap.get(qid) : undefined;
  const answer = qid ? exam?.answers[qid] : undefined;
  const total = exam?.questionIds.length ?? 0;
  const answeredCount = exam ? exam.questionIds.filter((id) => exam.answers[id]?.selected).length : 0;
  const flaggedCount = exam ? exam.questionIds.filter((id) => exam.answers[id]?.flagged).length : 0;
  const remaining = exam ? Math.max(0, Math.ceil((exam.endsAt - now) / 1000)) : 0;
  const revealed = !!(exam?.instantFeedback && answer?.selected);

  /** Add time spent on the visible question, then reset the stopwatch. */
  const flushTime = useCallback(() => {
    const ex = getState().activeExam;
    if (!ex) return;
    const id = ex.questionIds[Math.min(ex.current, ex.questionIds.length - 1)];
    const spent = Math.min(MAX_SECONDS_PER_VISIT, (Date.now() - shownAt.current) / 1000);
    shownAt.current = Date.now();
    if (spent < 0.5) return;
    const prev = ex.answers[id] as ActiveExam['answers'][string] | undefined;
    update((s) => ({
      activeExam: s.activeExam ? { ...s.activeExam, answers: { ...s.activeExam.answers, [id]: { selected: null, switched: false, ...prev, time: (prev?.time ?? 0) + spent } } } : null,
    }));
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const ex = getState().activeExam;
      if (!ex) return;
      const next = Math.max(0, Math.min(ex.questionIds.length - 1, i));
      if (next === ex.current) return;
      flushTime();
      update((s) => ({ activeExam: s.activeExam ? { ...s.activeExam, current: next } : null }));
      window.scrollTo({ top: 0 });
    },
    [flushTime]
  );

  const select = useCallback((key: OptionKey) => {
    const ex = getState().activeExam;
    if (!ex) return;
    const id = ex.questionIds[ex.current];
    const prev = ex.answers[id] as ActiveExam['answers'][string] | undefined;
    if (ex.instantFeedback && prev?.selected) return; // locked once revealed
    const selected = prev?.selected === key && !ex.instantFeedback ? null : key; // tap again to clear
    const firstChoice = prev?.firstChoice ?? (selected ?? undefined);
    const switched = !!prev?.switched || (!!prev?.selected && !!selected && prev.selected !== selected);
    update((s) => ({
      activeExam: s.activeExam
        ? { ...s.activeExam, answers: { ...s.activeExam.answers, [id]: { time: prev?.time ?? 0, flagged: prev?.flagged, selected, firstChoice, switched } } }
        : null,
    }));
  }, []);

  const toggleFlag = useCallback(() => {
    const ex = getState().activeExam;
    if (!ex) return;
    const id = ex.questionIds[ex.current];
    const prev = ex.answers[id] as ActiveExam['answers'][string] | undefined;
    update((s) => ({
      activeExam: s.activeExam
        ? { ...s.activeExam, answers: { ...s.activeExam.answers, [id]: { selected: null, time: 0, switched: false, ...prev, flagged: !prev?.flagged } } }
        : null,
    }));
  }, []);

  const finalize = useCallback(
    (auto = false) => {
      if (submitting.current) return;
      flushTime();
      const ex = getState().activeExam;
      if (!ex) return;
      submitting.current = true;
      const { result, qstatPatch } = gradeExam(ex, questionMap(getState().customQuestions));
      const answered = result.correct + result.wrong;
      update((s) => ({
        results: [result, ...s.results].slice(0, 200),
        qstats: mergeQstats(s.qstats, qstatPatch),
        activeExam: null,
      }));
      logActivity({ questions: answered, correct: result.correct }, result.correct * 4 + answered);
      if (auto) toast('সময় শেষ — পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়েছে', 'info');
      if (result.scorePct >= 80 && result.totalQuestions >= 5) {
        celebrate(0.3);
      }
      navigate(`/practice/result/${result.id}`, { replace: true });
    },
    [flushTime, navigate]
  );

  // Clock
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  // Auto-submit at time-out
  useEffect(() => {
    if (exam && remaining <= 0 && !submitting.current) finalize(true);
  }, [exam, remaining, finalize]);

  // Reset stopwatch whenever the visible question changes or the tab becomes visible again
  useEffect(() => {
    shownAt.current = Date.now();
  }, [qid]);
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') flushTime();
      else shownAt.current = Date.now();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      flushTime();
    };
  }, [flushTime]);

  // Keyboard shortcuts
  const anySheet = navOpen || submitOpen || exitOpen;
  useEffect(() => {
    if (!exam || anySheet) return;
    const order = exam.optionOrder[qid ?? ''] ?? ['A', 'B', 'C', 'D'];
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const map: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      if (k in map && order[map[k]]) {
        e.preventDefault();
        select(order[map[k]] as OptionKey);
      } else if (k === 'arrowright' || k === 'enter') {
        e.preventDefault();
        if (index < total - 1) goTo(index + 1);
        else setSubmitOpen(true);
      } else if (k === 'arrowleft') {
        e.preventDefault();
        goTo(index - 1);
      } else if (k === 'f') {
        e.preventDefault();
        toggleFlag();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exam, anySheet, qid, index, total, select, goTo, toggleFlag]);

  const timeTone = useMemo(() => {
    if (!exam) return 'normal';
    if (remaining <= 15) return 'danger';
    if (remaining <= Math.min(60, exam.durationSeconds * 0.1)) return 'warn';
    return 'normal';
  }, [remaining, exam]);

  if (!exam) {
    if (submitting.current) return null;
    return <Navigate to="/practice" replace />;
  }
  if (!q) {
    // Question removed (e.g. custom question deleted) — skip forward gracefully.
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-ink-600">এই প্রশ্নটি আর পাওয়া যাচ্ছে না।</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="secondary" onClick={() => goTo(index + 1)} disabled={index >= total - 1}>
            পরের প্রশ্ন
          </Button>
          <Button onClick={() => finalize()}>জমা দিন</Button>
        </div>
      </div>
    );
  }

  const order = exam.optionOrder[q.id] ?? q.options.map((o) => o.key);
  const options = order.map((k) => q.options.find((o) => o.key === k)!).filter(Boolean);
  const isLast = index === total - 1;

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) goTo(dx < 0 ? index + 1 : index - 1);
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-3xl flex-col">
      {/* Top bar */}
      <div className="pt-safe sticky top-0 z-30 -mx-4 bg-white/75 backdrop-blur-xl sm:-mx-6 lg:-mx-10">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-3 sm:px-4">
          <button onClick={() => setExitOpen(true)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-600 hover:bg-ink-900/5" aria-label="পরীক্ষা থেকে বের হন">
            <X className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-bold">{exam.title}</div>
            <div className="text-[11.5px] text-ink-500">
              {bn(answeredCount)}/{bn(total)} উত্তর{flaggedCount ? ` • ${bn(flaggedCount)} চিহ্নিত` : ''}
            </div>
          </div>
          <div
            className={cn(
              'num flex h-9 items-center gap-1.5 rounded-full px-3 text-[14px] font-bold transition',
              timeTone === 'danger' ? 'animate-pulse bg-rose-600 text-white' : timeTone === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-ink-900 text-white'
            )}
            role="timer"
            aria-label={`বাকি সময় ${clock(remaining)}`}
          >
            <Timer className={cn('h-4 w-4', timeTone === 'normal' && 'text-brand-300')} />
            {clock(remaining)}
          </div>
          <button onClick={() => setNavOpen(true)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-600 hover:bg-ink-900/5" aria-label="সব প্রশ্ন">
            <Grid3x3 className="h-5 w-5" />
          </button>
        </div>
        <div className="h-1 w-full bg-ink-900/[0.06]">
          <div className="h-full bg-gradient-to-r from-brand-400 to-brand-500 transition-[width] duration-500" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 py-5 sm:py-8" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="num text-[13px] font-bold text-ink-500">
              প্রশ্ন {bn(index + 1)}/{bn(total)}
            </span>
            <Badge tone="lime">{SUBJECT_SHORT[q.subjectCode]}</Badge>
          </div>
          <button
            onClick={toggleFlag}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition',
              answer?.flagged ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300' : 'text-ink-500 hover:bg-ink-900/5'
            )}
            aria-pressed={!!answer?.flagged}
          >
            <Flag className={cn('h-4 w-4', answer?.flagged && 'fill-amber-400 text-amber-600')} />
            {answer?.flagged ? 'চিহ্নিত' : 'পরে দেখব'}
          </button>
        </div>

        <h2 key={q.id} className="animate-fade-in text-[18px] font-semibold leading-relaxed sm:text-[21px]">
          {q.questionTextBn}
        </h2>

        <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="উত্তরের বিকল্প">
          {options.map((o, i) => {
            const chosen = answer?.selected === o.key;
            const correct = o.key === q.correctOptionKey;
            let state: 'idle' | 'chosen' | 'right' | 'wrong' | 'muted' = chosen ? 'chosen' : 'idle';
            if (revealed) state = correct ? 'right' : chosen ? 'wrong' : 'muted';
            return (
              <button
                key={o.key}
                role="radio"
                aria-checked={chosen}
                onClick={() => select(o.key)}
                disabled={revealed}
                className={cn(
                  'group flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition active:scale-[0.99] sm:p-4',
                  state === 'idle' && 'border-white bg-white/75 shadow-glass hover:border-brand-300 hover:bg-white',
                  state === 'chosen' && 'border-ink-900 bg-ink-900 text-white shadow-glass-lg',
                  state === 'right' && 'border-brand-500 bg-brand-100 text-ink-900',
                  state === 'wrong' && 'border-rose-300 bg-rose-50 text-ink-900',
                  state === 'muted' && 'border-white bg-white/50 text-ink-500'
                )}
              >
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold transition',
                    state === 'idle' && 'bg-ink-900/[0.05] text-ink-600 group-hover:bg-brand-100 group-hover:text-brand-800',
                    state === 'chosen' && 'bg-brand-400 text-ink-900',
                    state === 'right' && 'bg-brand-500 text-white',
                    state === 'wrong' && 'bg-rose-500 text-white',
                    state === 'muted' && 'bg-ink-900/[0.04] text-ink-400'
                  )}
                >
                  {state === 'right' ? <Check className="h-4 w-4" strokeWidth={3} /> : state === 'wrong' ? <X className="h-4 w-4" strokeWidth={3} /> : optionLabel(i)}
                </span>
                <span className="flex-1 text-[15.5px] font-medium leading-snug">{o.textBn}</span>
              </button>
            );
          })}
        </div>

        {revealed && (
          <div className="mt-4 animate-rise-in rounded-2xl border border-brand-200 bg-brand-50/80 p-4">
            <div className="mb-1 flex items-center gap-2 text-[13px] font-bold text-brand-800">
              <Lightbulb className="h-4 w-4" /> {answer?.selected === q.correctOptionKey ? 'সঠিক!' : 'ব্যাখ্যা'}
            </div>
            <p className="text-[14.5px] leading-relaxed text-ink-700">{q.explanationBn}</p>
          </div>
        )}

        {!exam.instantFeedback && answer?.selected && (
          <p className="mt-3 text-center text-[12px] text-ink-400">উত্তর বদলাতে অন্য বিকল্পে চাপুন; মুছতে একই বিকল্পে আবার চাপুন</p>
        )}

        <div className="mt-6 hidden items-center justify-center gap-4 text-[12px] text-ink-400 lg:flex">
          <span className="flex items-center gap-1">
            <Kbd>1</Kbd>–<Kbd>4</Kbd> উত্তর
          </span>
          <span className="flex items-center gap-1">
            <Kbd>←</Kbd>
            <Kbd>→</Kbd> নেভিগেট
          </span>
          <span className="flex items-center gap-1">
            <Kbd>F</Kbd> চিহ্নিত
          </span>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="pb-safe sticky bottom-0 z-30 -mx-4 bg-gradient-to-t from-white via-white/90 to-white/0 px-4 pt-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5">
          <Button variant="secondary" size="icon" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="আগের প্রশ্ন">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Button variant="secondary" className="flex-1 sm:flex-none" onClick={() => setNavOpen(true)}>
            <span className="num">
              {bn(index + 1)} / {bn(total)}
            </span>
          </Button>
          {isLast ? (
            <Button className="flex-[2] sm:ml-auto sm:flex-none sm:px-8" onClick={() => setSubmitOpen(true)} iconRight={<Send className="h-4 w-4" />}>
              জমা দিন
            </Button>
          ) : (
            <Button variant="dark" className="flex-[2] sm:ml-auto sm:flex-none sm:px-8" onClick={() => goTo(index + 1)} iconRight={<ArrowRight className="h-4 w-4" />}>
              {answer?.selected ? 'পরবর্তী' : 'এড়িয়ে যান'}
            </Button>
          )}
        </div>
      </div>

      {/* Navigator */}
      <Sheet
        open={navOpen}
        onClose={() => setNavOpen(false)}
        title="সব প্রশ্ন"
        description={`${bn(answeredCount)}টি উত্তর দেওয়া • ${bn(total - answeredCount)}টি বাকি • ${bn(flaggedCount)}টি চিহ্নিত`}
        footer={
          <Button
            block
            onClick={() => {
              setNavOpen(false);
              setSubmitOpen(true);
            }}
            icon={<Send className="h-4 w-4" />}
          >
            জমা দিন
          </Button>
        }
      >
        <div className="grid grid-cols-6 gap-2 pt-1 sm:grid-cols-8">
          {exam.questionIds.map((id, i) => {
            const a = exam.answers[id];
            return (
              <button
                key={id}
                onClick={() => {
                  goTo(i);
                  setNavOpen(false);
                }}
                className={cn(
                  'num relative flex aspect-square items-center justify-center rounded-xl text-[14px] font-bold transition',
                  a?.selected ? 'bg-ink-900 text-white' : 'bg-white ring-1 ring-inset ring-ink-200 text-ink-600',
                  i === index && 'ring-2 ring-brand-500 ring-offset-2'
                )}
                aria-label={`প্রশ্ন ${bn(i + 1)}${a?.selected ? ', উত্তর দেওয়া' : ''}${a?.flagged ? ', চিহ্নিত' : ''}`}
              >
                {bn(i + 1)}
                {a?.flagged && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-[12px] text-ink-500">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-ink-900" /> উত্তর দেওয়া</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded ring-1 ring-ink-300" /> বাকি</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> চিহ্নিত</span>
        </div>
      </Sheet>

      {/* Submit confirm */}
      <Sheet
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        title="পরীক্ষা জমা দেবেন?"
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setSubmitOpen(false)}>
              ফিরে যান
            </Button>
            <Button data-autofocus className="flex-1" onClick={() => finalize()} icon={<Send className="h-4 w-4" />}>
              জমা দিন
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-ink-900 p-3 text-white">
            <div className="num text-2xl font-extrabold">{bn(answeredCount)}</div>
            <div className="text-[12px] text-white/70">উত্তর</div>
          </div>
          <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-200">
            <div className="num text-2xl font-extrabold">{bn(total - answeredCount)}</div>
            <div className="text-[12px] text-ink-500">বাকি</div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
            <div className="num text-2xl font-extrabold text-amber-800">{bn(flaggedCount)}</div>
            <div className="text-[12px] text-amber-700">চিহ্নিত</div>
          </div>
        </div>
        {total - answeredCount > 0 && <p className="mt-3 text-[13px] text-ink-500">বাকি প্রশ্নগুলো "উত্তর দেননি" হিসেবে গণ্য হবে (নেগেটিভ মার্ক নেই)।</p>}
      </Sheet>

      {/* Exit */}
      <Sheet open={exitOpen} onClose={() => setExitOpen(false)} title="পরীক্ষা থেকে বের হবেন?" description="উত্তরগুলো সংরক্ষিত আছে। তবে টাইমার চলতে থাকবে।" size="sm">
        <div className="space-y-2">
          <Button
            block
            variant="dark"
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => {
              flushTime();
              navigate('/practice');
            }}
          >
            পরে চালিয়ে যাব
          </Button>
          <Button
            block
            variant="secondary"
            icon={<Send className="h-4 w-4" />}
            onClick={() => {
              setExitOpen(false);
              finalize();
            }}
          >
            এখনই জমা দিন
          </Button>
          <Button
            block
            variant="danger"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => {
              submitting.current = true;
              update(() => ({ activeExam: null }));
              toast('পরীক্ষা বাতিল হয়েছে', 'info');
              navigate('/practice', { replace: true });
            }}
          >
            বাতিল করুন (সংরক্ষণ হবে না)
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
