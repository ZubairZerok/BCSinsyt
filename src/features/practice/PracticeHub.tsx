import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, Clock, Crosshair, History, Play, RotateCcw, Settings2, Target, Trash2, Zap } from 'lucide-react';
import { update, useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, clock, formatDuration, relativeDay } from '../../lib/bn';
import { PageHeader, EmptyState } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ConfirmSheet, Sheet } from '../../components/ui/Sheet';
import { toast } from '../../components/ui/Toast';
import { SUBJECTS, SUBJECT_SHORT, allQuestions } from '../../services/content';
import { discardActiveExam, launch, presetFromParams, type Preset } from '../../services/practice';
import type { SubjectCode } from '../../types';

const COUNTS = [10, 20, 30, 50];
const TIMERS: { value: number | null; label: string }[] = [
  { value: 36, label: 'বিসিএস গতি (৩৬ সে/প্রশ্ন)' },
  { value: 60, label: 'আরামদায়ক (১ মি/প্রশ্ন)' },
  { value: 20, label: 'স্প্রিন্ট (২০ সে/প্রশ্ন)' },
  { value: null, label: 'চাপমুক্ত' },
];
const NEGATIVES = [0.5, 0.25, 0];

export default function PracticeHub() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const active = useStore((s) => s.activeExam);
  const results = useStore((s) => s.results);
  const customQuestions = useStore((s) => s.customQuestions);
  const qstats = useStore((s) => s.qstats);
  const settings = useStore((s) => s.settings);
  const [pending, setPending] = useState<Preset | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(8);

  const pool = allQuestions(customQuestions);
  const countBySubject = useMemo(() => {
    const m: Partial<Record<SubjectCode, number>> = {};
    pool.forEach((q) => (m[q.subjectCode] = (m[q.subjectCode] ?? 0) + 1));
    return m;
  }, [pool]);
  const seenCount = Object.keys(qstats).length;

  const go = (preset: Preset) => {
    if (active) {
      setPending(preset);
      return;
    }
    const r = launch(preset);
    if (!r.ok) {
      toast(r.message ?? 'শুরু করা যায়নি', 'warn');
      return;
    }
    if (r.message) toast(r.message, 'info');
    navigate('/practice/exam');
  };

  // Deep links: /practice?start=quick etc.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const preset = presetFromParams(params);
    if (!preset) {
      handled.current = null;
      return;
    }
    if (handled.current === params.toString()) return;
    handled.current = params.toString();
    setParams({}, { replace: true });
    go(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    if (location.hash === '#history') document.getElementById('history')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  const remaining = active ? Math.max(0, Math.round((active.endsAt - Date.now()) / 1000)) : 0;
  const answered = active ? Object.values(active.answers).filter((a) => a.selected).length : 0;

  return (
    <div>
      <PageHeader
        eyebrow={<><Target className="h-3.5 w-3.5" /> অনুশীলন</>}
        title="পরীক্ষা দিন, দুর্বলতা খুঁজুন"
        description={`${bn(pool.length)}টি বাছাই করা প্রশ্ন, ${bn(SUBJECTS.length)}টি বিষয়। ভুল উত্তরে −০.৫ নম্বর, ঠিক বিসিএসের মতো।`}
      />

      {active && (
        <Card tone="ink" className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-brand-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-400" />
              </span>
              চলমান পরীক্ষা
            </div>
            <div className="mt-1 truncate text-[17px] font-bold">{active.title}</div>
            <div className="mt-0.5 text-[13px] text-white/60">
              {bn(answered)}/{bn(active.questionIds.length)} উত্তর • {remaining > 0 ? `${clock(remaining)} বাকি` : 'সময় শেষ — জমা দিন'}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" className="text-white/80 hover:bg-white/10 hover:text-white" onClick={() => setConfirmDiscard(true)} icon={<Trash2 className="h-4 w-4" />}>
              বাতিল
            </Button>
            <Button onClick={() => navigate('/practice/exam')} icon={<Play className="h-4 w-4" />}>
              চালিয়ে যান
            </Button>
          </div>
        </Card>
      )}

      {/* Main modes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { preset: { kind: 'quick' } as Preset, icon: Zap, title: 'দ্রুত কুইজ', hint: '১০ প্রশ্ন • ৬ মিনিট', tone: 'lime' as const },
          { preset: { kind: 'model' } as Preset, icon: Target, title: 'মিনি মডেল টেস্ট', hint: '৫০ প্রশ্ন • ৩০ মিনিট • নম্বর অনুপাতে', tone: 'glass' as const },
          { preset: { kind: 'weakness' } as Preset, icon: Crosshair, title: 'দুর্বলতা দূরীকরণ', hint: 'আগের ভুল ও দুর্বল বিষয় থেকে', tone: 'glass' as const },
          { preset: { kind: 'diagnostic' } as Preset, icon: RotateCcw, title: 'ডায়াগনস্টিক', hint: '২০ প্রশ্ন • সব বিষয়', tone: 'glass' as const },
        ].map((m) => (
          <button
            key={m.title}
            onClick={() => go(m.preset)}
            className={cn('group flex items-center gap-3.5 rounded-3xl p-4 text-left transition hover:-translate-y-0.5 hover:shadow-glass-lg active:scale-[0.99] sm:flex-col sm:items-start sm:p-5', m.tone === 'lime' ? 'glass-lime' : 'glass')}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
              <m.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold">{m.title}</span>
              <span className="block text-[12.5px] text-ink-500">{m.hint}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-ink-800 sm:hidden" />
          </button>
        ))}
      </div>

      {/* Subjects */}
      <section className="mt-7">
        <SectionTitle
          title="বিষয়ভিত্তিক অনুশীলন"
          hint={`${bn(seenCount)}/${bn(pool.length)} প্রশ্ন অন্তত একবার করা হয়েছে`}
          action={
            <Button variant="secondary" size="sm" icon={<Settings2 className="h-4 w-4" />} onClick={() => setCustomOpen(true)}>
              কাস্টম টেস্ট
            </Button>
          }
        />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {SUBJECTS.map((s) => {
            const n = countBySubject[s.code] ?? 0;
            return (
              <button
                key={s.code}
                disabled={n === 0}
                onClick={() => go({ kind: 'subject', subject: s.code, count: 10 })}
                className="tile tile-hover p-3.5 text-left disabled:opacity-50"
              >
                <span className="block truncate text-[14.5px] font-bold">{SUBJECT_SHORT[s.code]}</span>
                <span className="mt-0.5 block text-[12px] text-ink-500">
                  {bn(n)} প্রশ্ন • {bn(s.marks)} নম্বর
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* History */}
      <section id="history" className="mt-8 scroll-mt-20">
        <SectionTitle title="পরীক্ষার ইতিহাস" hint={results.length ? `মোট ${bn(results.length)}টি পরীক্ষা` : undefined} />
        {results.length === 0 ? (
          <Card pad="none">
            <EmptyState icon={<History />} title="এখনো কোনো পরীক্ষা নেই" description="উপরের যেকোনো একটি দিয়ে শুরু করুন — ফলাফল এখানে জমা থাকবে।" />
          </Card>
        ) : (
          <Card pad="none" className="divide-y overflow-hidden [&>*]:border-ink-900/[0.06]">
            {results.slice(0, historyLimit).map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-3 py-3 sm:px-5">
                <Link to={`/practice/result/${r.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={cn(
                      'num flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl text-[13px] font-extrabold leading-none',
                      r.scorePct >= 70 ? 'bg-brand-200 text-brand-900' : r.scorePct >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'
                    )}
                  >
                    {bn(r.scorePct)}%
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">{r.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-500">
                      <span>{relativeDay(r.completedAt)}</span>
                      <span>•</span>
                      <span className="num">
                        নেট {bn(r.netScore)}/{bn(r.totalQuestions)}
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden items-center gap-1 sm:inline-flex">
                        <Clock className="h-3 w-3" /> {formatDuration(r.totalTimeSeconds)}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-300" />
                </Link>
                <button
                  onClick={() => setConfirmDelete(r.id)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label="ফলাফল মুছুন"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {results.length > historyLimit && (
              <button onClick={() => setHistoryLimit((n) => n + 10)} className="w-full py-3 text-[13.5px] font-semibold text-brand-700 hover:bg-white/70">
                আরও দেখুন
              </button>
            )}
          </Card>
        )}
      </section>

      <CustomTestSheet
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        countBySubject={countBySubject}
        defaultFeedback={settings.instantFeedback}
        onStart={(p) => {
          setCustomOpen(false);
          go(p);
        }}
      />

      <ConfirmSheet
        open={!!pending}
        onClose={() => setPending(null)}
        title="চলমান পরীক্ষা বাতিল করবেন?"
        description="নতুন পরীক্ষা শুরু করলে বর্তমান পরীক্ষার অগ্রগতি মুছে যাবে।"
        confirmLabel="বাতিল করে এগোন"
        danger
        onConfirm={() => {
          const next = pending;
          discardActiveExam();
          setPending(null);
          if (!next) return;
          const r = launch(next);
          if (r.ok) navigate('/practice/exam');
          else toast(r.message ?? 'শুরু করা যায়নি', 'warn');
        }}
      />

      <ConfirmSheet
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="পরীক্ষাটি বাতিল করবেন?"
        description="উত্তরগুলো সংরক্ষিত হবে না এবং ফলাফলে যোগ হবে না।"
        confirmLabel="বাতিল করুন"
        cancelLabel="রেখে দিন"
        danger
        onConfirm={() => {
          discardActiveExam();
          toast('পরীক্ষা বাতিল হয়েছে', 'info');
        }}
      />

      <ConfirmSheet
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="ফলাফলটি মুছবেন?"
        description="শুধু এই ফলাফলের রেকর্ড মুছবে; প্রশ্নভিত্তিক পরিসংখ্যান থেকে যাবে।"
        confirmLabel="মুছুন"
        danger
        onConfirm={() => {
          const id = confirmDelete;
          update((s) => ({ results: s.results.filter((r) => r.id !== id) }));
          toast('ফলাফল মুছে ফেলা হয়েছে');
        }}
      />
    </div>
  );
}

function CustomTestSheet({
  open,
  onClose,
  onStart,
  countBySubject,
  defaultFeedback,
}: {
  open: boolean;
  onClose: () => void;
  onStart: (p: Preset) => void;
  countBySubject: Partial<Record<SubjectCode, number>>;
  defaultFeedback: boolean;
}) {
  const [subjects, setSubjects] = useState<SubjectCode[]>([]);
  const [count, setCount] = useState(20);
  const [timer, setTimer] = useState<number | null>(36);
  const [neg, setNeg] = useState(0.5);
  const [feedback, setFeedback] = useState(defaultFeedback);
  const [onlyUnseen, setOnlyUnseen] = useState(false);
  const available = subjects.length ? subjects.reduce((a, c) => a + (countBySubject[c] ?? 0), 0) : Object.values(countBySubject).reduce((a, b) => a + (b ?? 0), 0);
  const toggle = (c: SubjectCode) => setSubjects((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="কাস্টম টেস্ট"
      description="নিজের মতো করে বিষয়, প্রশ্নসংখ্যা ও নিয়ম ঠিক করুন।"
      size="lg"
      footer={
        <Button
          block
          size="lg"
          icon={<Play className="h-4 w-4" />}
          onClick={() => onStart({ kind: 'custom', subjects, count, secondsPerQuestion: timer, negativeMark: neg, instantFeedback: feedback, onlyUnseen })}
        >
          {bn(Math.min(count, available))}টি প্রশ্নে শুরু করুন
        </Button>
      }
    >
      <div className="space-y-5 pt-1">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13.5px] font-semibold">বিষয়</span>
            <button onClick={() => setSubjects([])} className="text-[12.5px] font-semibold text-brand-700">
              {subjects.length ? 'সব বিষয়' : 'সব নির্বাচিত'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => (
              <button key={s.code} onClick={() => toggle(s.code)} className={cn('chip', subjects.includes(s.code) ? 'chip-on' : 'chip-off')}>
                {SUBJECT_SHORT[s.code]} <span className="opacity-60">{bn(countBySubject[s.code] ?? 0)}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-2 block text-[13.5px] font-semibold">প্রশ্নসংখ্যা</span>
          <div className="flex flex-wrap gap-2">
            {COUNTS.map((c) => (
              <button key={c} onClick={() => setCount(c)} className={cn('chip', count === c ? 'chip-on' : 'chip-off')}>
                {bn(c)}
              </button>
            ))}
            <button onClick={() => setCount(available)} className={cn('chip', count === available ? 'chip-on' : 'chip-off')}>
              সব ({bn(available)})
            </button>
          </div>
        </div>
        <div>
          <span className="mb-2 block text-[13.5px] font-semibold">সময়</span>
          <div className="flex flex-wrap gap-2">
            {TIMERS.map((t) => (
              <button key={String(t.value)} onClick={() => setTimer(t.value)} className={cn('chip', timer === t.value ? 'chip-on' : 'chip-off')}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-2 block text-[13.5px] font-semibold">নেগেটিভ মার্কিং (প্রতি ভুলে)</span>
          <div className="flex flex-wrap gap-2">
            {NEGATIVES.map((n) => (
              <button key={n} onClick={() => setNeg(n)} className={cn('chip', neg === n ? 'chip-on' : 'chip-off')}>
                {n === 0 ? 'নেই' : `−${bn(n)}`}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Toggle checked={feedback} onChange={setFeedback} label="সাথে সাথে উত্তর ও ব্যাখ্যা দেখাও" hint="শেখার জন্য ভালো; পরীক্ষার অনুভূতির জন্য বন্ধ রাখুন" />
          <Toggle checked={onlyUnseen} onChange={setOnlyUnseen} label="শুধু আগে না করা প্রশ্ন" />
        </div>
        <Badge tone="neutral">সম্ভাব্য সময়: {timer === null ? 'সীমাহীন চাপ নেই' : formatDuration(Math.min(count, available) * timer)}</Badge>
      </div>
    </Sheet>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-inset ring-ink-900/[0.06]">
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold">{label}</span>
        {hint && <span className="block text-[12px] text-ink-500">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-full bg-ink-200 transition peer-checked:bg-brand-500 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-200" />
        <span className="absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
