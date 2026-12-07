import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Layers,
  Mic,
  PenLine,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnDate, bnNum, bnOrdinal, bnWeekdayShort, daysBetween, greeting, relativeDay } from '../../lib/bn';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ButtonLink } from '../../components/ui/Button';
import { ProgressBar, Ring } from '../../components/ui/Progress';
import { EmptyState } from '../../components/ui/Misc';
import { SUBJECTS, SUBJECT_SHORT, LESSONS, topProjectedTopics, subjectName, TREND_LABEL } from '../../services/content';
import { computeReadiness, computeStreak, dueCards, lastNDays, subjectPerformance, todaysMissions } from '../../services/stats';

const MISSION_ICON = { revision: Layers, practice: Target, learn: BookOpen, written: PenLine, viva: Mic, diagnostic: Zap };

export function HomePage() {
  const s = useStore((st) => st);
  const now = new Date();
  const readiness = useMemo(() => computeReadiness(s), [s]);
  const missions = useMemo(() => todaysMissions(s), [s]);
  const streak = useMemo(() => computeStreak(s.activity), [s.activity]);
  const perf = useMemo(() => subjectPerformance(s.qstats, s.customQuestions), [s.qstats, s.customQuestions]);
  const due = useMemo(() => dueCards(s), [s]);
  const week = lastNDays(s.activity, 7, now);
  const topTopics = useMemo(() => topProjectedTopics(5), []);
  const todayMinutes = week[6].a?.minutes ?? 0;
  const goal = s.profile.dailyGoalMinutes;
  const doneCount = missions.filter((m) => m.done).length;
  const hasAnyData = readiness.hasData || s.results.length > 0;
  const daysLeft = s.profile.examDate ? daysBetween(now, new Date(s.profile.examDate + 'T00:00:00')) : null;
  const lastLesson = useMemo(() => {
    const opened = Object.entries(s.lessons)
      .filter(([, p]) => !p.completed)
      .sort((a, b) => (a[1].lastOpenedAt < b[1].lastOpenedAt ? 1 : -1))[0];
    return opened ? LESSONS.find((l) => l.lesson.id === opened[0]) : undefined;
  }, [s.lessons]);
  const maxWeek = Math.max(10, ...week.map((d) => d.a?.questions ?? 0));

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Greeting */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink-500">{bnDate(now, { weekday: true })}</p>
          <h1 className="mt-0.5 text-[26px] font-extrabold leading-tight sm:text-[32px]">
            {greeting(now)}
            {s.profile.name ? `, ${s.profile.name}` : ''}
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            লক্ষ্য: {bnOrdinal(s.profile.targetBatch)} বিসিএস • {s.profile.targetCadre}
          </p>
        </div>
        {daysLeft !== null && daysLeft >= 0 && (
          <Badge tone="ink" icon={<CalendarDays className="h-3.5 w-3.5 text-brand-300" />} className="h-8 px-3 text-[13px]">
            পরীক্ষার {bn(daysLeft)} দিন বাকি
          </Badge>
        )}
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <div className="space-y-5 lg:col-span-2 lg:space-y-6">
          {/* Hero: readiness */}
          <Card tone="lime" pad="lg" className="relative overflow-hidden">
            <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/50 blur-2xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
              <Ring value={readiness.score} size={128} stroke={12} className="mx-auto shrink-0 sm:mx-0">
                <div className="text-center">
                  <div className="num text-[34px] font-extrabold leading-none">{bn(readiness.score)}</div>
                  <div className="mt-1 text-[11.5px] font-semibold text-ink-600">প্রস্তুতি স্কোর</div>
                </div>
              </Ring>
              <div className="min-w-0 flex-1">
                {hasAnyData ? (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[13px] font-semibold text-ink-600">বর্তমান নির্ভুলতায় সম্ভাব্য প্রিলি নম্বর</span>
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                      <span className="num text-[34px] font-extrabold leading-none">~{bnNum(readiness.expected)}</span>
                      <span className="text-[15px] font-semibold text-ink-500">/ ২০০</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                      {readiness.parts.map((p) => (
                        <div key={p.key} title={p.hint}>
                          <div className="flex justify-between text-[12px] font-medium text-ink-600">
                            <span>{p.label}</span>
                            <span className="num">{bn(Math.round(p.value))}%</span>
                          </div>
                          <ProgressBar value={p.value} size="sm" className="mt-1 bg-white/60" tone="ink" />
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="text-[19px] font-bold">আপনার অবস্থান জানতে একটি ডায়াগনস্টিক টেস্ট দিন</h2>
                    <p className="mt-1 text-[14px] text-ink-600">
                      ২০টি প্রশ্ন, সব বিষয় থেকে সিলেবাসের নম্বর অনুপাতে। ফলাফল থেকেই আপনার দুর্বল বিষয় ও প্রস্তুতি স্কোর হিসাব হবে।
                    </p>
                    <ButtonLink to="/practice?start=diagnostic" variant="dark" className="mt-4" iconRight={<ArrowRight className="h-4 w-4" />}>
                      ডায়াগনস্টিক শুরু করুন
                    </ButtonLink>
                  </>
                )}
              </div>
            </div>
          </Card>

          {/* Today */}
          <section>
            <SectionTitle
              title="আজকের মিশন"
              hint={`${bn(doneCount)}/${bn(missions.length)} সম্পন্ন • স্বয়ংক্রিয়ভাবে আপডেট হয়`}
              action={
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="num">
                    {bn(Math.round(todayMinutes))}/{bn(goal)} মিনিট
                  </span>
                </span>
              }
            />
            <ProgressBar value={todayMinutes} max={goal} className="mb-3" label="আজকের পড়াশোনার সময়" />
            <Card pad="none" className="divide-y overflow-hidden [&>*]:border-ink-900/[0.06]">
              {missions.map((m) => {
                const Icon = MISSION_ICON[m.kind];
                return (
                  <Link key={m.id} to={m.to} className="group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-white/70 sm:px-5">
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition',
                        m.done ? 'bg-brand-400 text-ink-900' : 'bg-ink-900/[0.05] text-ink-600 group-hover:bg-brand-100 group-hover:text-brand-800'
                      )}
                    >
                      {m.done ? <Check className="h-5 w-5" strokeWidth={3} /> : <Icon className="h-[19px] w-[19px]" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[14.5px] font-semibold', m.done && 'text-ink-500 line-through decoration-ink-300')}>{m.titleBn}</span>
                      <span className="block truncate text-[12.5px] text-ink-500">{m.detailBn}</span>
                    </span>
                    <span className="hidden shrink-0 text-[12px] font-medium text-ink-400 sm:block">~{bn(m.minutes)} মি</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-600" />
                  </Link>
                );
              })}
            </Card>
          </section>

          {/* Quick actions */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { to: '/practice?start=quick', icon: Zap, title: 'দ্রুত কুইজ', hint: '১০ প্রশ্ন • ৬ মিনিট' },
              { to: '/practice?start=model', icon: Target, title: 'মডেল টেস্ট', hint: '৫০ প্রশ্ন • ৩০ মিনিট' },
              { to: '/revision', icon: Layers, title: 'রিভিশন', hint: due.due.length ? `${bn(due.due.length)}টি কার্ড বকেয়া` : `${bn(due.newToday.length)}টি নতুন কার্ড`, badge: due.due.length },
              s.profile.stage === 'Viva'
                ? { to: '/viva', icon: Mic, title: 'ভাইভা', hint: 'জোরে বলে অনুশীলন' }
                : { to: '/written', icon: PenLine, title: 'লিখিত', hint: 'উত্তর লিখে মূল্যায়ন' },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="tile tile-hover relative flex flex-col gap-3 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-brand-300">
                  <a.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-[15px] font-bold">{a.title}</span>
                  <span className="block text-[12.5px] text-ink-500">{a.hint}</span>
                </span>
                {'badge' in a && a.badge ? (
                  <span className="absolute right-3 top-3 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-brand-400 px-1.5 text-[12px] font-bold text-ink-900">
                    {bn(a.badge)}
                  </span>
                ) : null}
              </Link>
            ))}
          </section>

          {/* Subject performance */}
          <section>
            <SectionTitle
              title="বিষয়ভিত্তিক অবস্থা"
              hint="প্রিলিমিনারির নম্বর বণ্টন অনুযায়ী • ট্যাপ করে বিস্তারিত"
              action={
                <Link to="/profile" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                  বিস্তারিত
                </Link>
              }
            />
            <Card pad="sm" className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
              {SUBJECTS.map((sub) => {
                const p = perf.find((x) => x.code === sub.code)!;
                const acc = p.accuracy;
                return (
                  <Link key={sub.code} to={`/learn/${sub.code}`} className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/70">
                    <span className="w-[92px] shrink-0 truncate text-[13.5px] font-semibold">{SUBJECT_SHORT[sub.code]}</span>
                    <span className="flex-1">
                      <ProgressBar value={acc ?? 0} size="md" tone={acc === null ? 'lime' : acc >= 70 ? 'lime' : acc >= 50 ? 'amber' : 'rose'} />
                    </span>
                    <span className="num w-10 shrink-0 text-right text-[13px] font-bold">{acc === null ? <span className="font-medium text-ink-400">—</span> : `${bn(acc)}%`}</span>
                    <span className="hidden w-12 shrink-0 text-right text-[11.5px] text-ink-400 sm:block">{bn(sub.marks)} নং</span>
                  </Link>
                );
              })}
            </Card>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-5 lg:space-y-6">
          {/* Streak + week */}
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Flame className={cn('h-5 w-5', streak.activeToday ? 'text-brand-600' : 'text-ink-300')} />
                  <span className="num text-[22px] font-extrabold">{bn(streak.current)} দিন</span>
                </div>
                <p className="text-[12.5px] text-ink-500">{streak.activeToday ? 'আজকের ধারাবাহিকতা নিশ্চিত!' : streak.current ? 'আজ পড়লে ধারাবাহিকতা বজায় থাকবে' : 'আজ থেকেই শুরু হোক'}</p>
              </div>
              <Badge tone="neutral">সেরা {bn(streak.best)}</Badge>
            </div>
            <div className="mt-4 flex h-28 items-end justify-between gap-1.5" role="img" aria-label="গত ৭ দিনে সমাধান করা প্রশ্ন">
              {week.map((d, i) => {
                const q = d.a?.questions ?? 0;
                const active = (d.a?.questions ?? 0) + (d.a?.cards ?? 0) + (d.a?.lessons ?? 0) > 0;
                return (
                  <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={cn('w-full rounded-lg transition-all', active ? 'bg-gradient-to-t from-brand-500 to-brand-300' : 'bg-ink-900/[0.06]')}
                        style={{ height: `${Math.max(8, (q / maxWeek) * 100)}%` }}
                        title={`${bnDate(d.date, { year: false })}: ${bn(q)} প্রশ্ন`}
                      />
                    </div>
                    <span className={cn('text-[11px] font-semibold', i === 6 ? 'text-ink-900' : 'text-ink-400')}>{bnWeekdayShort(d.date)}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          {lastLesson && (
            <Link to={lastLesson.path} className="tile tile-hover block p-4">
              <div className="eyebrow mb-1 text-[11px]">পড়া চালিয়ে যান</div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                  <BookOpen className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[14px] font-semibold leading-snug">{lastLesson.lesson.titleBn}</span>
                  <span className="text-[12px] text-ink-500">{subjectName(lastLesson.subjectCode)}</span>
                </span>
                <ChevronRight className="h-4 w-4 text-ink-400" />
              </div>
            </Link>
          )}

          {/* Recent results */}
          <section>
            <SectionTitle
              title="সাম্প্রতিক পরীক্ষা"
              action={
                s.results.length > 0 && (
                  <Link to="/practice#history" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                    সব দেখুন
                  </Link>
                )
              }
            />
            {s.results.length === 0 ? (
              <Card pad="none">
                <EmptyState icon={<Target />} title="এখনো কোনো পরীক্ষা দেননি" description="প্রথম কুইজ দিলেই এখানে ফলাফল ও বিশ্লেষণ দেখাবে।" />
              </Card>
            ) : (
              <Card pad="none" className="divide-y overflow-hidden [&>*]:border-ink-900/[0.06]">
                {s.results.slice(0, 4).map((r) => (
                  <Link key={r.id} to={`/practice/result/${r.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-white/70">
                    <span
                      className={cn(
                        'num flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-extrabold',
                        r.scorePct >= 70 ? 'bg-brand-200 text-brand-900' : r.scorePct >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'
                      )}
                    >
                      {bn(r.scorePct)}%
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold">{r.title}</span>
                      <span className="block text-[12px] text-ink-500">
                        {relativeDay(r.completedAt)} • {bn(r.correct)}/{bn(r.totalQuestions)} সঠিক
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-300" />
                  </Link>
                ))}
              </Card>
            )}
          </section>

          {/* High-yield topics */}
          <section>
            <SectionTitle
              title="পরবর্তী পরীক্ষার হট টপিক"
              hint="৩৫–৪৬তম বিসিএস বিশ্লেষণ থেকে"
              action={
                <Link to="/insights" className="text-[13px] font-semibold text-brand-700 hover:text-brand-800">
                  সব
                </Link>
              }
            />
            <Card pad="none" className="divide-y overflow-hidden [&>*]:border-ink-900/[0.06]">
              {topTopics.map((t, i) => (
                <Link key={t.id} to={`/insights?topic=${encodeURIComponent(t.id)}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-white/70">
                  <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-[12px] font-bold text-brand-300">{bn(i + 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{t.nameBn}</span>
                    <span className="block truncate text-[11.5px] text-ink-500">
                      {SUBJECT_SHORT[t.subject]} • প্রত্যাশিত ~{bnNum(t.projected, 1)} নম্বর
                    </span>
                  </span>
                  <Badge tone={TREND_LABEL[t.trend]?.tone ?? 'neutral'} className="hidden sm:inline-flex" icon={<TrendingUp className="h-3 w-3" />}>
                    {TREND_LABEL[t.trend]?.label ?? t.trend}
                  </Badge>
                </Link>
              ))}
            </Card>
          </section>

          <Link to="/insights" className="glass-ink flex items-center gap-3 rounded-3xl p-4 text-white transition hover:-translate-y-0.5">
            <Sparkles className="h-5 w-5 shrink-0 text-brand-300" />
            <span className="flex-1 text-[13.5px] leading-snug">
              <b className="text-brand-200">২৬০টি টপিক</b>, ১২টি বিসিএসের প্রশ্ন বিশ্লেষণ — কোথায় সময় দিলে বেশি নম্বর।
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-brand-300" />
          </Link>
        </div>
      </div>
    </div>
  );
}
