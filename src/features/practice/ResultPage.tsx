import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Layers, Lightbulb, Minus, RotateCcw, Target, X, Zap } from 'lucide-react';
import { update, useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnDate, bnNum, bnTime, formatDuration, optionLabel } from '../../lib/bn';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button, ButtonLink } from '../../components/ui/Button';
import { ProgressBar, Ring } from '../../components/ui/Progress';
import { EmptyState, Segmented } from '../../components/ui/Misc';
import { toast } from '../../components/ui/Toast';
import { questionMap, SUBJECT_SHORT, SUBJECTS } from '../../services/content';
import { DIAGNOSIS_META } from '../../services/exam';
import { launch } from '../../services/practice';
import type { CognitiveErrorType, Question } from '../../types';

type Filter = 'all' | 'wrong' | 'skipped' | 'flagged' | 'right';

export default function ResultPage() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const result = useStore((s) => s.results.find((r) => r.id === resultId));
  const customQuestions = useStore((s) => s.customQuestions);
  const customCards = useStore((s) => s.customCards);
  const activeExam = useStore((s) => s.activeExam);
  const qmap = questionMap(customQuestions);
  const [filter, setFilter] = useState<Filter>('all');

  const cardIds = useMemo(() => new Set(customCards.map((c) => c.id)), [customCards]);

  if (!result) {
    return (
      <Card pad="none" className="mx-auto max-w-md">
        <EmptyState icon={<Target />} title="ফলাফলটি পাওয়া যায়নি" description="এটি মুছে ফেলা হয়েছে বা লিংকটি ভুল।" action={<ButtonLink to="/practice">অনুশীলনে ফিরুন</ButtonLink>} />
      </Card>
    );
  }

  const penalty = result.wrong * result.negativeMark;
  const wrongOrSkipped = result.answers.filter((a) => !a.isCorrect).length;
  const filtered = result.answers.filter((a) => {
    if (filter === 'wrong') return a.selected !== null && !a.isCorrect;
    if (filter === 'skipped') return a.selected === null;
    if (filter === 'flagged') return a.flagged;
    if (filter === 'right') return a.isCorrect;
    return true;
  });
  const verdict =
    result.scorePct >= 80 ? 'চমৎকার! এই ধারা ধরে রাখুন।' : result.scorePct >= 60 ? 'ভালো করেছেন — ভুলগুলো রিভিশন করলেই আরও উন্নতি হবে।' : result.scorePct >= 40 ? 'মোটামুটি। দুর্বল বিষয়গুলোতে আরও অনুশীলন দরকার।' : 'চিন্তার কিছু নেই — ব্যাখ্যাগুলো পড়ে আবার চেষ্টা করুন।';

  const addCard = (q: Question) => {
    const id = `fc_q_${q.id}`;
    if (cardIds.has(id)) return;
    const correct = q.options.find((o) => o.key === q.correctOptionKey)?.textBn ?? '';
    update((s) => ({
      customCards: [{ id, subjectCode: q.subjectCode, frontBn: q.questionTextBn, backBn: correct, noteBn: q.explanationBn, tag: 'ভুল প্রশ্ন', source: result.title, custom: true }, ...s.customCards],
    }));
    toast('ফ্ল্যাশকার্ডে যোগ হয়েছে — রিভিশনে আসবে');
  };

  const addAllWrong = () => {
    const toAdd = result.answers.filter((a) => !a.isCorrect).map((a) => qmap.get(a.questionId)).filter((q): q is Question => !!q && !cardIds.has(`fc_q_${q.id}`));
    if (!toAdd.length) {
      toast('সব ভুল প্রশ্ন আগেই ফ্ল্যাশকার্ডে আছে', 'info');
      return;
    }
    update((s) => ({
      customCards: [
        ...toAdd.map((q) => ({
          id: `fc_q_${q.id}`,
          subjectCode: q.subjectCode,
          frontBn: q.questionTextBn,
          backBn: q.options.find((o) => o.key === q.correctOptionKey)?.textBn ?? '',
          noteBn: q.explanationBn,
          tag: 'ভুল প্রশ্ন',
          source: result.title,
          custom: true,
        })),
        ...s.customCards,
      ],
    }));
    toast(`${bn(toAdd.length)}টি প্রশ্ন ফ্ল্যাশকার্ডে যোগ হয়েছে`);
  };

  const retry = () => {
    if (activeExam) {
      toast('আগে চলমান পরীক্ষাটি শেষ বা বাতিল করুন', 'warn');
      navigate('/practice');
      return;
    }
    const r = launch({ kind: 'retry', resultId: result.id });
    if (r.ok) navigate('/practice/exam');
    else toast(r.message ?? 'শুরু করা যায়নি', 'info');
  };

  const diagEntries = (Object.entries(result.diagnosis) as [CognitiveErrorType, number][]).filter(([k, v]) => v > 0 && k !== 'optimal' && k !== 'unanswered');

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/practice" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-600 hover:bg-ink-900/5">
          <ArrowLeft className="h-4 w-4" /> অনুশীলন
        </Link>
      </div>

      {/* Summary */}
      <Card tone="lime" pad="lg">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Ring value={result.scorePct} size={136} stroke={12} className="mx-auto shrink-0 sm:mx-0">
            <div className="text-center">
              <div className="num text-[34px] font-extrabold leading-none">{bn(result.scorePct)}%</div>
              <div className="mt-1 text-[12px] font-semibold text-ink-600">নেট স্কোর</div>
            </div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-medium text-ink-600">
              {bnDate(result.completedAt)} • {bnTime(result.completedAt)}
            </p>
            <h1 className="mt-0.5 text-[22px] font-extrabold leading-tight sm:text-[26px]">{result.title}</h1>
            <p className="mt-1 text-[14px] text-ink-700">{verdict}</p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              <MiniStat label="সঠিক" value={bn(result.correct)} icon={<Check className="h-3.5 w-3.5" />} tone="lime" />
              <MiniStat label="ভুল" value={bn(result.wrong)} icon={<X className="h-3.5 w-3.5" />} tone="rose" />
              <MiniStat label="বাদ" value={bn(result.unanswered)} icon={<Minus className="h-3.5 w-3.5" />} />
              <MiniStat label="নেট" value={bnNum(result.netScore, 2)} icon={<Target className="h-3.5 w-3.5" />} tone="ink" />
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-ink-900/[0.07] pt-4 text-[13px] text-ink-600">
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" /> {formatDuration(result.totalTimeSeconds)} / {formatDuration(result.durationSeconds)}
          </span>
          <span>নির্ভুলতা (উত্তর দেওয়া প্রশ্নে): <b className="num">{bn(result.accuracy)}%</b></span>
          {penalty > 0 && (
            <span className="text-rose-700">
              নেগেটিভে কাটা গেছে: <b className="num">{bnNum(penalty, 2)}</b>
            </span>
          )}
        </div>
      </Card>

      {/* Actions */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Button variant="dark" onClick={retry} disabled={wrongOrSkipped === 0} icon={<RotateCcw className="h-4 w-4" />}>
          ভুলগুলো আবার দিন ({bn(wrongOrSkipped)})
        </Button>
        <Button variant="secondary" onClick={addAllWrong} disabled={wrongOrSkipped === 0} icon={<Layers className="h-4 w-4" />}>
          ভুলগুলো ফ্ল্যাশকার্ডে যোগ
        </Button>
        <ButtonLink to="/practice?start=quick" variant="secondary" icon={<Zap className="h-4 w-4" />}>
          নতুন কুইজ
        </ButtonLink>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* By subject */}
        <section>
          <SectionTitle title="বিষয়ভিত্তিক ফল" />
          <Card className="space-y-3">
            {SUBJECTS.filter((s) => result.bySubject[s.code]).map((s) => {
              const b = result.bySubject[s.code]!;
              const pct = b.total ? Math.round((b.correct / b.total) * 100) : 0;
              return (
                <div key={s.code}>
                  <div className="mb-1 flex justify-between text-[13.5px]">
                    <span className="font-semibold">{SUBJECT_SHORT[s.code]}</span>
                    <span className="num text-ink-500">
                      {bn(b.correct)}/{bn(b.total)} সঠিক{b.wrong ? ` • ${bn(b.wrong)} ভুল` : ''}
                    </span>
                  </div>
                  <ProgressBar value={pct} tone={pct >= 70 ? 'lime' : pct >= 50 ? 'amber' : 'rose'} />
                </div>
              );
            })}
            {Object.keys(result.bySubject).length === 0 && <p className="text-[13px] text-ink-500">বিষয়ভিত্তিক তথ্য নেই (পুরোনো ফলাফল)।</p>}
          </Card>
        </section>

        {/* Diagnosis */}
        <section>
          <SectionTitle title="ভুলের ধরন" hint="উত্তর দেওয়ার সময় ও আচরণ থেকে বিশ্লেষণ" />
          <Card className="space-y-3">
            {diagEntries.length === 0 ? (
              <p className="text-[14px] text-ink-600">{result.wrong === 0 ? 'কোনো ভুল নেই — নিখুঁত! 🎯' : 'বিশ্লেষণের মতো যথেষ্ট তথ্য নেই।'}</p>
            ) : (
              diagEntries
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => (
                  <div key={k} className="flex gap-3">
                    <Badge tone={DIAGNOSIS_META[k].tone === 'neutral' ? 'neutral' : DIAGNOSIS_META[k].tone} className="mt-0.5">
                      {bn(v)}টি
                    </Badge>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold">{DIAGNOSIS_META[k].label}</div>
                      <div className="text-[13px] text-ink-500">{DIAGNOSIS_META[k].advice}</div>
                    </div>
                  </div>
                ))
            )}
          </Card>
        </section>
      </div>

      {/* Review */}
      <section>
        <SectionTitle title="উত্তর পর্যালোচনা" />
        <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            size="sm"
            ariaLabel="ফিল্টার"
            options={[
              { value: 'all', label: `সব ${bn(result.answers.length)}` },
              { value: 'wrong', label: `ভুল ${bn(result.wrong)}` },
              { value: 'skipped', label: `বাদ ${bn(result.unanswered)}` },
              { value: 'flagged', label: `চিহ্নিত ${bn(result.answers.filter((a) => a.flagged).length)}` },
              { value: 'right', label: `সঠিক ${bn(result.correct)}` },
            ]}
          />
        </div>
        {result.answers.length === 0 ? (
          <Card pad="none">
            <EmptyState title="এই ফলাফলে প্রশ্নভিত্তিক তথ্য নেই" description="অ্যাপের পুরোনো সংস্করণ থেকে আনা ফলাফল।" />
          </Card>
        ) : filtered.length === 0 ? (
          <Card pad="none">
            <EmptyState title="এই ফিল্টারে কিছু নেই" />
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((a) => {
              const q = qmap.get(a.questionId);
              const n = result.answers.indexOf(a) + 1;
              if (!q) return null;
              const inDeck = cardIds.has(`fc_q_${q.id}`);
              return (
                <Card key={a.questionId} as="article">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="num text-[12.5px] font-bold text-ink-500">#{bn(n)}</span>
                    <Badge tone="neutral">{SUBJECT_SHORT[q.subjectCode]}</Badge>
                    {a.isCorrect ? (
                      <Badge tone="lime" icon={<Check className="h-3 w-3" />}>সঠিক</Badge>
                    ) : a.selected ? (
                      <Badge tone="rose" icon={<X className="h-3 w-3" />}>ভুল • {DIAGNOSIS_META[a.diagnosis].label}</Badge>
                    ) : (
                      <Badge tone="neutral">উত্তর দেননি</Badge>
                    )}
                    <span className="ml-auto text-[12px] text-ink-400">{formatDuration(a.timeSpentSeconds)}</span>
                  </div>
                  <h3 className="text-[15.5px] font-semibold leading-relaxed">{q.questionTextBn}</h3>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((o, i) => {
                      const correct = o.key === q.correctOptionKey;
                      const mine = o.key === a.selected;
                      return (
                        <div
                          key={o.key}
                          className={cn(
                            'flex items-start gap-2.5 rounded-xl border px-3 py-2 text-[14px]',
                            correct ? 'border-brand-400 bg-brand-50 font-semibold' : mine ? 'border-rose-300 bg-rose-50' : 'border-ink-900/[0.06] bg-white/60 text-ink-600'
                          )}
                        >
                          <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold', correct ? 'bg-brand-500 text-white' : mine ? 'bg-rose-500 text-white' : 'bg-ink-900/[0.06] text-ink-500')}>
                            {correct ? <Check className="h-3 w-3" strokeWidth={3} /> : mine ? <X className="h-3 w-3" strokeWidth={3} /> : optionLabel(i)}
                          </span>
                          <span>{o.textBn}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 rounded-xl bg-ink-900/[0.03] p-3 text-[13.5px] leading-relaxed text-ink-700">
                    <span className="mr-1 inline-flex items-center gap-1 font-semibold text-brand-800">
                      <Lightbulb className="h-3.5 w-3.5" /> ব্যাখ্যা:
                    </span>
                    {q.explanationBn}
                  </div>
                  {!a.isCorrect && (
                    <div className="mt-3 flex justify-end">
                      <Button size="sm" variant={inDeck ? 'ghost' : 'soft'} disabled={inDeck} onClick={() => addCard(q)} icon={inDeck ? <Check className="h-4 w-4" /> : <Layers className="h-4 w-4" />}>
                        {inDeck ? 'ফ্ল্যাশকার্ডে আছে' : 'ফ্ল্যাশকার্ডে যোগ'}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function MiniStat({ label, value, icon, tone }: { label: string; value: string; icon: React.ReactNode; tone?: 'lime' | 'rose' | 'ink' }) {
  return (
    <div className={cn('rounded-2xl px-2 py-2.5 text-center', tone === 'ink' ? 'bg-ink-900 text-white' : 'bg-white/70')}>
      <div className={cn('mx-auto mb-0.5 flex w-fit items-center gap-1 text-[11.5px] font-semibold', tone === 'lime' ? 'text-brand-700' : tone === 'rose' ? 'text-rose-600' : tone === 'ink' ? 'text-brand-300' : 'text-ink-500')}>
        {icon}
        {label}
      </div>
      <div className="num text-[20px] font-extrabold leading-tight">{value}</div>
    </div>
  );
}
