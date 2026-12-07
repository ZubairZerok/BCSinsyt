import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Atom, BookOpen, Brain, Calculator, ChevronRight, Cpu, Globe2, Landmark, Languages, Mountain, Scale, type LucideIcon } from 'lucide-react';
import { useStore } from '../../lib/store';
import { bn } from '../../lib/bn';
import { PageHeader } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/Progress';
import { LESSONS, SUBJECTS, TOPICS, TOTAL_MARKS } from '../../services/content';
import { subjectPerformance } from '../../services/stats';
import type { SubjectCode } from '../../types';

export const SUBJECT_ICON: Record<string, LucideIcon> = {
  BookOpen,
  Languages,
  Landmark,
  Globe2,
  Calculator,
  Atom,
  Cpu,
  Brain,
  Scale,
  Mountain,
};

export default function LearnHub() {
  const lessons = useStore((s) => s.lessons);
  const qstats = useStore((s) => s.qstats);
  const customQuestions = useStore((s) => s.customQuestions);
  const perf = useMemo(() => subjectPerformance(qstats, customQuestions), [qstats, customQuestions]);
  const completed = LESSONS.filter((l) => lessons[l.lesson.id]?.completed).length;

  return (
    <div>
      <PageHeader
        eyebrow={<><BookOpen className="h-3.5 w-3.5" /> পড়াশোনা</>}
        title="বিষয় বেছে নিন"
        description={`৫০তম বিসিএস থেকে সংশোধিত প্রিলিমিনারি সিলেবাস: ${bn(SUBJECTS.length)}টি বিষয়, মোট ${bn(TOTAL_MARKS)} নম্বর। প্রতিটি বিষয়ে আছে টপিকভিত্তিক বিগত প্রশ্ন বিশ্লেষণ ও অনুশীলন।`}
      />

      {LESSONS.length > 0 && (
        <section className="mb-7">
          <SectionTitle title="বিস্তারিত পাঠ" hint={`${bn(completed)}/${bn(LESSONS.length)} সম্পন্ন`} />
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
            {LESSONS.map((l) => {
              const p = lessons[l.lesson.id];
              return (
                <Link key={l.lesson.id} to={l.path} className="tile tile-hover flex w-[78%] shrink-0 snap-start flex-col p-4 sm:w-auto">
                  <div className="mb-2 flex items-center gap-2">
                    <Badge tone={l.lesson.importanceLevel === 'high_yield' ? 'lime' : 'neutral'}>{l.lesson.importanceLevel === 'high_yield' ? 'উচ্চ গুরুত্ব' : 'মূল পাঠ'}</Badge>
                    {p?.completed && <Badge tone="ink">সম্পন্ন ✓</Badge>}
                  </div>
                  <h3 className="line-clamp-2 text-[15px] font-bold leading-snug">{l.lesson.titleBn}</h3>
                  <p className="mt-1 line-clamp-2 text-[12.5px] text-ink-500">{l.lesson.subtitleBn}</p>
                  <div className="mt-auto pt-3 text-[12px] font-medium text-ink-400">
                    {bn(l.lesson.readTimeMinutes)} মিনিট • {l.subtopicTitleBn}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <SectionTitle title="সব বিষয়" hint="প্রিলিমিনারির নম্বর অনুযায়ী" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...SUBJECTS]
          .sort((a, b) => b.marks - a.marks)
          .map((s) => {
            const Icon = SUBJECT_ICON[s.icon] ?? BookOpen;
            const p = perf.find((x) => x.code === s.code)!;
            const topicCount = TOPICS.filter((t) => t.subject === s.code).length;
            const lessonCount = LESSONS.filter((l) => l.subjectCode === (s.code as SubjectCode)).length;
            return (
              <Link key={s.code} to={`/learn/${s.code}`} className="tile tile-hover group flex flex-col p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-bold leading-snug">{s.nameBn}</span>
                    <span className="block text-[12px] text-ink-500">{s.nameEn}</span>
                  </span>
                  <span className="num shrink-0 rounded-xl bg-brand-100 px-2 py-1 text-center text-[13px] font-extrabold leading-tight text-brand-900">
                    {bn(s.marks)}
                    <span className="block text-[9.5px] font-semibold">নম্বর</span>
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2 text-[12px] text-ink-500">
                  <span>{bn(topicCount)} টপিক</span>
                  <span>•</span>
                  <span>{bn(p.bankSize)} প্রশ্ন</span>
                  {lessonCount > 0 && (
                    <>
                      <span>•</span>
                      <span>{bn(lessonCount)} পাঠ</span>
                    </>
                  )}
                  <ChevronRight className="ml-auto h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-700" />
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <ProgressBar value={p.bankSize ? (p.attempted / p.bankSize) * 100 : 0} size="sm" className="flex-1" label="অনুশীলিত প্রশ্ন" />
                  <span className="num w-20 shrink-0 text-right text-[11.5px] font-semibold text-ink-500">{p.accuracy === null ? 'শুরু হয়নি' : `নির্ভুল ${bn(p.accuracy)}%`}</span>
                </div>
              </Link>
            );
          })}
      </div>

      <Card tone="plain" pad="sm" className="mt-6 text-[12.5px] text-ink-500">
        <b className="text-ink-700">তথ্যসূত্র:</b> টপিক বিশ্লেষণ ৩৫তম–৪৬তম বিসিএস প্রিলিমিনারির প্রশ্ন থেকে তৈরি (৩৯তম ও ৪২তম ছিল বিশেষ বিসিএস)। নম্বর বণ্টন ৫০তম বিসিএস থেকে কার্যকর সংশোধিত সিলেবাস অনুযায়ী।
      </Card>
    </div>
  );
}
