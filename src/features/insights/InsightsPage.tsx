import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, BookOpen, ChevronRight, Play, Search } from 'lucide-react';
import { useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnNum } from '../../lib/bn';
import { PageHeader, EmptyState, Segmented } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { ExamSpark, TIER_LABEL, TIER_TONE } from '../../components/ui/Spark';
import { toast } from '../../components/ui/Toast';
import { EXAM_LABELS, LESSONS, SUBJECTS, SUBJECT_SHORT, TOPICS, TREND_LABEL, allQuestions, examTotals, topicOf } from '../../services/content';
import { launch } from '../../services/practice';
import type { SubjectCode, TopicIntel } from '../../types';

type SortKey = 'projected' | 'total' | 'recent';
const SPECIAL = new Set(['39th', '42nd']);

export default function InsightsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const customQuestions = useStore((s) => s.customQuestions);
  const activeExam = useStore((s) => s.activeExam);
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState<SubjectCode | 'ALL'>('ALL');
  const [tier, setTier] = useState<'ALL' | 'S' | 'A' | 'B' | 'C'>('ALL');
  const [sort, setSort] = useState<SortKey>('projected');
  const [limit, setLimit] = useState(25);
  const selected = topicOf(params.get('topic') ?? undefined);

  const qCount = useMemo(() => {
    const m = new Map<string, number>();
    allQuestions(customQuestions).forEach((x) => x.topicId && m.set(x.topicId, (m.get(x.topicId) ?? 0) + 1));
    return m;
  }, [customQuestions]);

  const totals = useMemo(() => examTotals(), []);
  const maxTotal = Math.max(...totals);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return TOPICS.filter(
      (t) =>
        (subject === 'ALL' || t.subject === subject) &&
        (tier === 'ALL' || t.tier === tier) &&
        (!needle || t.nameBn.toLowerCase().includes(needle) || t.nameEn.toLowerCase().includes(needle))
    ).sort((a, b) => (sort === 'total' ? b.total - a.total : sort === 'recent' ? b.recentAvg - a.recentAvg : b.projected - a.projected));
  }, [q, subject, tier, sort]);

  useEffect(() => setLimit(25), [q, subject, tier, sort]);

  const marksShift = SUBJECTS.map((s) => ({ s, diff: s.marks - s.legacyMarks })).filter((x) => x.diff !== 0);

  const practice = (t: TopicIntel) => {
    if (activeExam) {
      toast('একটি পরীক্ষা চলমান — আগে সেটি শেষ বা বাতিল করুন', 'warn');
      navigate('/practice');
      return;
    }
    const r = launch({ kind: 'topic', topicId: t.id });
    if (!r.ok) return toast(r.message ?? 'শুরু করা যায়নি', 'warn');
    if (r.message) toast(r.message, 'info');
    navigate('/practice/exam');
  };

  return (
    <div>
      <PageHeader
        eyebrow={<><BarChart3 className="h-3.5 w-3.5" /> সিলেবাস বিশ্লেষণ</>}
        title="কোথায় সময় দিলে বেশি নম্বর"
        description={`৩৫তম থেকে ৪৬তম বিসিএস প্রিলিমিনারির প্রশ্ন ${bn(TOPICS.length)}টি টপিকে ভাগ করে বিশ্লেষণ। ফাঁপা বার = বিশেষ বিসিএস (৩৯তম, ৪২তম)।`}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="text-[15px] font-bold">পরীক্ষাভিত্তিক বিশ্লেষিত প্রশ্ন</h2>
          <p className="text-[12.5px] text-ink-500">টপিক ম্যাট্রিক্সে শ্রেণিবদ্ধ প্রশ্নসংখ্যা</p>
          <div className="mt-4 flex h-36 items-end gap-1.5 sm:gap-2">
            {totals.map((v, i) => (
              <div key={EXAM_LABELS[i]} className="flex flex-1 flex-col items-center gap-1">
                <span className="num text-[10px] font-semibold text-ink-500">{bn(v)}</span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={cn('w-full rounded-md', SPECIAL.has(EXAM_LABELS[i]) ? 'border-2 border-brand-400 bg-brand-50' : 'bg-gradient-to-t from-brand-500 to-brand-300')}
                    style={{ height: `${(v / maxTotal) * 100}%` }}
                  />
                </div>
                <span className="text-[10.5px] font-semibold text-ink-500">{bn(EXAM_LABELS[i].replace(/[a-z]+$/, ''))}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <h2 className="text-[15px] font-bold">৫০তম বিসিএস থেকে নম্বরের পরিবর্তন</h2>
          <div className="mt-3 space-y-2">
            {marksShift.map(({ s, diff }) => (
              <Link key={s.code} to={`/learn/${s.code}`} className="flex items-center gap-3 rounded-xl px-1 py-1 hover:bg-white/60">
                <span className="w-24 shrink-0 truncate text-[13.5px] font-semibold">{SUBJECT_SHORT[s.code]}</span>
                <span className="num text-[13px] text-ink-400 line-through">{bn(s.legacyMarks)}</span>
                <span className="num text-[14px] font-bold">{bn(s.marks)}</span>
                <Badge tone={diff > 0 ? 'lime' : 'rose'} className="ml-auto">
                  {diff > 0 ? '+' : '−'}
                  {bn(Math.abs(diff))}
                </Badge>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-ink-500">বাকি বিষয়ের নম্বর অপরিবর্তিত। মোট ২০০।</p>
        </Card>
      </div>

      <section className="mt-7">
        <SectionTitle title="টপিক এক্সপ্লোরার" hint={`${bn(list.length)}টি টপিক`} />
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input className="field pl-10" placeholder="টপিক খুঁজুন (বাংলা বা English)…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            <button onClick={() => setSubject('ALL')} className={cn('chip', subject === 'ALL' ? 'chip-on' : 'chip-off')}>
              সব বিষয়
            </button>
            {SUBJECTS.map((s) => (
              <button key={s.code} onClick={() => setSubject(s.code)} className={cn('chip', subject === s.code ? 'chip-on' : 'chip-off')}>
                {SUBJECT_SHORT[s.code]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              size="sm"
              value={tier}
              onChange={setTier}
              ariaLabel="টিয়ার"
              options={[
                { value: 'ALL', label: 'সব টিয়ার' },
                { value: 'S', label: 'S' },
                { value: 'A', label: 'A' },
                { value: 'B', label: 'B' },
                { value: 'C', label: 'C' },
              ]}
            />
            <Segmented
              size="sm"
              value={sort}
              onChange={setSort}
              ariaLabel="সাজান"
              options={[
                { value: 'projected', label: 'সম্ভাব্য' },
                { value: 'total', label: 'মোট' },
                { value: 'recent', label: 'সাম্প্রতিক' },
              ]}
            />
          </div>
        </div>

        <div className="mt-3">
          {list.length === 0 ? (
            <Card pad="none">
              <EmptyState icon={<Search />} title="কোনো টপিক মেলেনি" description="ফিল্টার বা খোঁজার শব্দ বদলে দেখুন।" />
            </Card>
          ) : (
            <Card pad="none" className="divide-y overflow-hidden [&>*]:border-ink-900/[0.06]">
              {list.slice(0, limit).map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => setParams({ topic: t.id }, { replace: true })}
                  className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 text-left transition hover:bg-white/70 sm:grid-cols-[auto_1fr_150px_auto] sm:px-5"
                >
                  <span className="num flex h-7 w-7 items-center justify-center rounded-lg bg-ink-900/[0.05] text-[12px] font-bold text-ink-500">{bn(i + 1)}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{t.nameBn}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-500">
                      <span>{SUBJECT_SHORT[t.subject]}</span>
                      <span>•</span>
                      <span className="num">মোট {bn(t.total)}</span>
                      <span>•</span>
                      <span className="num">সম্ভাব্য ~{bnNum(t.projected, 1)}</span>
                    </span>
                  </span>
                  <ExamSpark values={t.byExam} height={22} className="hidden sm:flex" />
                  <span className="flex items-center gap-2">
                    <Badge tone={TIER_TONE[t.tier]} className="h-6 w-7 justify-center px-0">
                      {t.tier}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-ink-300" />
                  </span>
                </button>
              ))}
              {list.length > limit && (
                <button onClick={() => setLimit((n) => n + 25)} className="w-full py-3 text-[13.5px] font-semibold text-brand-700 hover:bg-white/70">
                  আরও {bn(Math.min(25, list.length - limit))}টি দেখুন
                </button>
              )}
            </Card>
          )}
        </div>
      </section>

      <Sheet
        open={!!selected}
        onClose={() => setParams({}, { replace: true })}
        title={selected?.nameBn}
        description={selected ? `${SUBJECT_SHORT[selected.subject]} • ${selected.nameEn}` : undefined}
        size="lg"
        footer={
          selected && (
            <div className="flex gap-2">
              {LESSONS.find((l) => l.topicId === selected.id) && (
                <Button variant="secondary" className="flex-1" icon={<BookOpen className="h-4 w-4" />} onClick={() => navigate(LESSONS.find((l) => l.topicId === selected.id)!.path)}>
                  পাঠ পড়ুন
                </Button>
              )}
              <Button className="flex-1" icon={<Play className="h-4 w-4" />} onClick={() => practice(selected)}>
                {qCount.get(selected.id) ? `অনুশীলন (${bn(qCount.get(selected.id)!)} প্রশ্ন)` : 'বিষয়ের প্রশ্নে অনুশীলন'}
              </Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap gap-2">
              <Badge tone={TIER_TONE[selected.tier]}>{TIER_LABEL[selected.tier]}</Badge>
              {TREND_LABEL[selected.trend] && <Badge tone={TREND_LABEL[selected.trend].tone}>{TREND_LABEL[selected.trend].label}</Badge>}
              <Badge tone="neutral">{selected.subdivision}</Badge>
            </div>
            <Card pad="sm" tone="plain">
              <ExamSpark values={selected.byExam} height={56} showLabels />
            </Card>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { l: 'মোট প্রশ্ন', v: bn(selected.total) },
                { l: 'সাম্প্রতিক গড়', v: bnNum(selected.recentAvg, 1) },
                { l: 'সম্ভাব্য নম্বর', v: `~${bnNum(selected.projected, 1)}` },
                { l: 'ধারাবাহিকতা', v: `${bn(Math.round(selected.consistency))}%` },
              ].map((x) => (
                <div key={x.l} className="rounded-2xl bg-white/80 p-3 text-center ring-1 ring-inset ring-ink-900/[0.06]">
                  <div className="num text-[20px] font-extrabold">{x.v}</div>
                  <div className="text-[11.5px] text-ink-500">{x.l}</div>
                </div>
              ))}
            </div>
            <p className="text-[12.5px] leading-relaxed text-ink-500">
              "মোট প্রশ্ন" ১০টি সাধারণ বিসিএসের যোগফল। "সাম্প্রতিক গড়" শেষ কয়েকটি পরীক্ষার গড়। "সম্ভাব্য নম্বর" ট্রেন্ড ও নতুন নম্বর বণ্টন বিবেচনায় একটি অনুমান — নিশ্চয়তা নয়।
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
