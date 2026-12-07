import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, ChevronRight, Lightbulb, Play, Target } from 'lucide-react';
import { useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnNum } from '../../lib/bn';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/Progress';
import { EmptyState, Segmented } from '../../components/ui/Misc';
import { ExamSpark, TIER_LABEL, TIER_TONE } from '../../components/ui/Spark';
import { toast } from '../../components/ui/Toast';
import { NotFound } from '../NotFound';
import { allQuestions, lessonsForSubject, normalizeSubject, strategyBn, subjectOf, topicsForSubject, TREND_LABEL } from '../../services/content';
import { subjectPerformance } from '../../services/stats';
import { launch, type Preset } from '../../services/practice';
import { SUBJECT_ICON } from './LearnHub';

export default function SubjectPage() {
  const { subjectCode } = useParams();
  const code = normalizeSubject(subjectCode);
  const subject = subjectOf(code);
  const navigate = useNavigate();
  const lessons = useStore((s) => s.lessons);
  const qstats = useStore((s) => s.qstats);
  const customQuestions = useStore((s) => s.customQuestions);
  const activeExam = useStore((s) => s.activeExam);
  const [sort, setSort] = useState<'projected' | 'total' | 'trend'>('projected');
  const [showAll, setShowAll] = useState(false);

  const topics = useMemo(() => (code ? topicsForSubject(code) : []), [code]);
  const questionCountByTopic = useMemo(() => {
    const m = new Map<string, number>();
    allQuestions(customQuestions).forEach((q) => q.topicId && m.set(q.topicId, (m.get(q.topicId) ?? 0) + 1));
    return m;
  }, [customQuestions]);
  const perf = useMemo(() => subjectPerformance(qstats, customQuestions).find((p) => p.code === code), [qstats, customQuestions, code]);

  if (!code || !subject) return <NotFound />;

  const subjectLessons = lessonsForSubject(code);
  const Icon = SUBJECT_ICON[subject.icon] ?? BookOpen;
  const trendRank: Record<string, number> = { SURGING: 0, RISING: 1, STEADY: 2, COOLING: 3, DECLINING: 4, DORMANT: 5 };
  const sorted = [...topics].sort((a, b) =>
    sort === 'total' ? b.total - a.total : sort === 'trend' ? (trendRank[a.trend] ?? 9) - (trendRank[b.trend] ?? 9) || b.projected - a.projected : b.projected - a.projected
  );
  const visible = showAll ? sorted : sorted.slice(0, 12);

  const start = (preset: Preset) => {
    if (activeExam) {
      toast('একটি পরীক্ষা চলমান — আগে সেটি শেষ বা বাতিল করুন', 'warn');
      navigate('/practice');
      return;
    }
    const r = launch(preset);
    if (!r.ok) return toast(r.message ?? 'শুরু করা যায়নি', 'warn');
    if (r.message) toast(r.message, 'info');
    navigate('/practice/exam');
  };

  return (
    <div className="space-y-6">
      <Link to="/learn" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-600 hover:bg-ink-900/5">
        <ArrowLeft className="h-4 w-4" /> সব বিষয়
      </Link>

      <Card tone="lime" pad="lg">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
            <Icon className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-extrabold leading-tight sm:text-[28px]">{subject.nameBn}</h1>
            <p className="text-[13.5px] text-ink-600">{subject.nameEn}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="ink">প্রিলিতে {bn(subject.marks)} নম্বর</Badge>
              {subject.legacyMarks !== subject.marks && <Badge tone="neutral">আগে ছিল {bn(subject.legacyMarks)}</Badge>}
              <Badge tone="neutral">{bn(topics.length)} টপিক</Badge>
              {perf && <Badge tone="neutral">{bn(perf.bankSize)} অনুশীলনী প্রশ্ন</Badge>}
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:w-48">
            <Button variant="dark" icon={<Play className="h-4 w-4" />} onClick={() => start({ kind: 'subject', subject: code, count: 10 })} disabled={!perf?.bankSize}>
              ১০ প্রশ্নের কুইজ
            </Button>
            {perf && perf.bankSize > 10 && (
              <Button variant="secondary" icon={<Target className="h-4 w-4" />} onClick={() => start({ kind: 'subject', subject: code, count: Math.min(30, perf.bankSize) })}>
                {bn(Math.min(30, perf.bankSize))} প্রশ্নের টেস্ট
              </Button>
            )}
          </div>
        </div>
        {perf && perf.attempts > 0 && (
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-ink-900/[0.07] pt-4">
            <div>
              <div className="num text-[20px] font-extrabold">{bn(perf.accuracy ?? 0)}%</div>
              <div className="text-[12px] text-ink-600">নির্ভুলতা</div>
            </div>
            <div>
              <div className="num text-[20px] font-extrabold">
                {bn(perf.attempted)}/{bn(perf.bankSize)}
              </div>
              <div className="text-[12px] text-ink-600">প্রশ্ন অনুশীলিত</div>
            </div>
            <div>
              <div className="num text-[20px] font-extrabold">~{bnNum(subject.marks * Math.max(0, 1.5 * perf.smoothed - 0.5), 1)}</div>
              <div className="text-[12px] text-ink-600">সম্ভাব্য নম্বর / {bn(subject.marks)}</div>
            </div>
          </div>
        )}
      </Card>

      {strategyBn(code) && (
        <Card className="flex gap-3">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <div>
            <h2 className="text-[15px] font-bold">প্রস্তুতির কৌশল</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-600">{strategyBn(code)}</p>
          </div>
        </Card>
      )}

      {subject.subdivisions.length > 0 && (
        <section>
          <SectionTitle title="নম্বর বণ্টন" hint="সংশোধিত সিলেবাস (৫০তম থেকে) বনাম আগের" />
          <Card pad="sm">
            <div className="divide-y divide-ink-900/[0.06]">
              {subject.subdivisions.map((d) => (
                <div key={d.name} className="flex items-center gap-3 px-2 py-2.5">
                  <span className="min-w-0 flex-1 text-[13.5px] font-medium">{d.name}</span>
                  {d.legacy !== d.latest && <span className="num text-[12px] text-ink-400 line-through">{bn(d.legacy)}</span>}
                  <span className="num w-10 shrink-0 rounded-lg bg-brand-100 py-0.5 text-center text-[13px] font-bold text-brand-900">{bn(d.latest)}</span>
                </div>
              ))}
            </div>
          </Card>
        </section>
      )}

      {subjectLessons.length > 0 && (
        <section>
          <SectionTitle title="বিস্তারিত পাঠ" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {subjectLessons.map((l) => {
              const p = lessons[l.lesson.id];
              return (
                <Link key={l.lesson.id} to={l.path} className="tile tile-hover flex items-center gap-3.5 p-4">
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', p?.completed ? 'bg-brand-400 text-ink-900' : 'bg-brand-100 text-brand-700')}>
                    {p?.completed ? <Check className="h-5 w-5" strokeWidth={3} /> : <BookOpen className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[14.5px] font-bold leading-snug">{l.lesson.titleBn}</span>
                    <span className="mt-0.5 block text-[12px] text-ink-500">
                      {l.unitTitleBn} • {bn(l.lesson.readTimeMinutes)} মিনিট
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-300" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <SectionTitle title="টপিকভিত্তিক বিগত প্রশ্ন বিশ্লেষণ" hint="৩৫–৪৬তম বিসিএস • ফাঁপা বার = বিশেষ বিসিএস" />
        <div className="no-scrollbar -mx-4 mb-3 overflow-x-auto px-4">
          <Segmented
            size="sm"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'projected', label: 'সম্ভাব্য নম্বর' },
              { value: 'total', label: 'মোট প্রশ্ন' },
              { value: 'trend', label: 'ট্রেন্ড' },
            ]}
          />
        </div>
        {topics.length === 0 ? (
          <Card pad="none">
            <EmptyState title="এই বিষয়ের টপিক তথ্য নেই" />
          </Card>
        ) : (
          <Card pad="none" className="divide-y overflow-hidden [&>*]:border-ink-900/[0.06]">
            {visible.map((t) => {
              const qn = questionCountByTopic.get(t.id) ?? 0;
              const trend = TREND_LABEL[t.trend];
              return (
                <div key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:grid-cols-[1fr_150px_auto] sm:px-5">
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold leading-snug">{t.nameBn}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge tone={TIER_TONE[t.tier]} className="h-5 px-2 text-[11px]">
                        {TIER_LABEL[t.tier]}
                      </Badge>
                      {trend && (
                        <Badge tone={trend.tone} className="h-5 px-2 text-[11px]">
                          {trend.label}
                        </Badge>
                      )}
                      <span className="text-[11.5px] text-ink-500">
                        মোট {bn(t.total)} • সম্ভাব্য ~{bnNum(t.projected, 1)}
                      </span>
                    </div>
                  </div>
                  <ExamSpark values={t.byExam} className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto" height={26} />
                  <Button
                    size="sm"
                    variant={qn ? 'soft' : 'ghost'}
                    className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto"
                    disabled={!qn}
                    onClick={() => start({ kind: 'topic', topicId: t.id })}
                    title={qn ? `${bn(qn)}টি প্রশ্ন` : 'এই টপিকে এখনো প্রশ্ন নেই'}
                  >
                    {qn ? `অনুশীলন ${bn(qn)}` : 'শিগগির'}
                  </Button>
                </div>
              );
            })}
            {sorted.length > 12 && (
              <button onClick={() => setShowAll((v) => !v)} className="w-full py-3 text-[13.5px] font-semibold text-brand-700 hover:bg-white/70">
                {showAll ? 'কম দেখান' : `সব ${bn(sorted.length)}টি টপিক দেখুন`}
              </button>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}
