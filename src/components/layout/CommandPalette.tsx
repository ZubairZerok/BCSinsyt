import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CornerDownLeft, FileQuestion, Hash, Layers, Newspaper, Search, Sparkles, Target, Zap } from 'lucide-react';
import { cn } from '../../lib/cn';
import { bn } from '../../lib/bn';
import { useStore } from '../../lib/store';
import { ALL_NAV } from './nav';
import { LESSONS, SUBJECTS, TOPICS, allNews, allQuestions, subjectName } from '../../services/content';
import { Kbd } from '../ui/Misc';

interface Result {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  to: string;
  icon: React.ReactNode;
  score: number;
}

function norm(s: string) {
  return s.toLowerCase().normalize('NFC');
}

function scoreMatch(q: string, title: string, extra = ''): number {
  const t = norm(title);
  if (t.startsWith(q)) return 3;
  if (t.includes(q)) return 2;
  if (extra && norm(extra).includes(q)) return 1;
  return 0;
}

const GROUP_ORDER = ['দ্রুত কাজ', 'পেজ', 'বিষয়', 'পাঠ', 'টপিক', 'প্রশ্ন', 'সাম্প্রতিক'];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const customQuestions = useStore((s) => s.customQuestions);
  const customNews = useStore((s) => s.customNews);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const results = useMemo<Result[]>(() => {
    const q = norm(query.trim());
    if (!q) {
      return [
        { id: 'qa-quick', group: 'দ্রুত কাজ', title: '১০ প্রশ্নের দ্রুত কুইজ শুরু করুন', subtitle: 'মিশ্র বিষয়, ৬ মিনিট', to: '/practice?start=quick', icon: <Zap />, score: 1 },
        { id: 'qa-model', group: 'দ্রুত কাজ', title: 'মিনি মডেল টেস্ট (৫০ প্রশ্ন)', subtitle: 'সিলেবাসের নম্বর অনুপাতে', to: '/practice?start=model', icon: <Target />, score: 1 },
        { id: 'qa-rev', group: 'দ্রুত কাজ', title: 'আজকের রিভিশন', subtitle: 'বকেয়া ফ্ল্যাশকার্ড', to: '/revision', icon: <Layers />, score: 1 },
        { id: 'qa-ins', group: 'দ্রুত কাজ', title: 'পরবর্তী পরীক্ষায় সম্ভাব্য গুরুত্বপূর্ণ টপিক', subtitle: 'সিলেবাস বিশ্লেষণ', to: '/insights', icon: <Sparkles />, score: 1 },
        ...ALL_NAV.map((n) => ({ id: 'nav' + n.to, group: 'পেজ', title: n.label, subtitle: n.description, to: n.to, icon: <n.icon />, score: 1 })),
      ];
    }
    const out: Result[] = [];
    ALL_NAV.forEach((n) => {
      const s = scoreMatch(q, n.label, `${n.description} ${n.keywords ?? ''}`);
      if (s) out.push({ id: 'nav' + n.to, group: 'পেজ', title: n.label, subtitle: n.description, to: n.to, icon: <n.icon />, score: s + 1 });
    });
    SUBJECTS.forEach((s) => {
      const sc = scoreMatch(q, s.nameBn, s.nameEn);
      if (sc) out.push({ id: 'sub' + s.code, group: 'বিষয়', title: s.nameBn, subtitle: `${s.nameEn} • প্রিলিতে ${bn(s.marks)} নম্বর`, to: `/learn/${s.code}`, icon: <BookOpen />, score: sc });
    });
    LESSONS.forEach((l) => {
      const sc = scoreMatch(q, l.lesson.titleBn, `${l.lesson.titleEn} ${l.lesson.subtitleBn ?? ''} ${l.subtopicTitleBn}`);
      if (sc) out.push({ id: 'les' + l.lesson.id, group: 'পাঠ', title: l.lesson.titleBn, subtitle: subjectName(l.subjectCode), to: l.path, icon: <BookOpen />, score: sc });
    });
    let topicCount = 0;
    for (const t of TOPICS) {
      if (topicCount >= 6) break;
      const sc = scoreMatch(q, t.nameBn, t.nameEn);
      if (sc) {
        topicCount++;
        out.push({ id: 'top' + t.id, group: 'টপিক', title: t.nameBn, subtitle: `${subjectName(t.subject)} • ১০ পরীক্ষায় ${bn(t.total)}টি প্রশ্ন`, to: `/insights?topic=${encodeURIComponent(t.id)}`, icon: <Hash />, score: sc });
      }
    }
    let qCount = 0;
    for (const item of allQuestions(customQuestions)) {
      if (qCount >= 6) break;
      const correct = item.options.find((o) => o.key === item.correctOptionKey)?.textBn ?? '';
      const sc = scoreMatch(q, item.questionTextBn, `${correct} ${item.explanationBn}`);
      if (sc) {
        qCount++;
        const to = item.topicId ? `/practice?start=topic&topic=${encodeURIComponent(item.topicId)}` : `/practice?start=subject&subject=${item.subjectCode}&n=10`;
        out.push({ id: 'q' + item.id, group: 'প্রশ্ন', title: item.questionTextBn, subtitle: `উত্তর: ${correct}`, to, icon: <FileQuestion />, score: sc });
      }
    }
    allNews(customNews).forEach((n) => {
      const sc = scoreMatch(q, n.titleBn, `${n.summaryBn} ${n.facts.join(' ')}`);
      if (sc) out.push({ id: 'n' + n.id, group: 'সাম্প্রতিক', title: n.titleBn, subtitle: n.summaryBn, to: `/current-affairs?item=${n.id}`, icon: <Newspaper />, score: sc });
    });
    return out.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) || b.score - a.score);
  }, [query, customQuestions, customNews]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const go = (r: Result | undefined) => {
    if (!r) return;
    onClose();
    navigate(r.to);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = '';

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-start justify-center sm:px-4 sm:pt-[10vh]" role="dialog" aria-modal="true" aria-label="অনুসন্ধান">
      <div className="absolute inset-0 animate-fade-in bg-ink-900/30 backdrop-blur-[3px]" onClick={onClose} aria-hidden />
      <div className="glass-strong pt-safe relative flex max-h-[100dvh] w-full animate-pop-in flex-col overflow-hidden rounded-b-[26px] sm:max-h-[70vh] sm:max-w-xl sm:rounded-[26px]">
        <div className="flex items-center gap-3 border-b px-4 hairline">
          <Search className="h-5 w-5 shrink-0 text-ink-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="পাঠ, প্রশ্ন, টপিক, পেজ খুঁজুন…"
            className="h-14 w-full bg-transparent text-[16px] outline-none placeholder:text-ink-400"
            aria-controls="cmdk-list"
            aria-activedescendant={results[active] ? `cmdk-${active}` : undefined}
            role="combobox"
            aria-expanded="true"
          />
          <button onClick={onClose} className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-ink-500 hover:bg-ink-900/5 sm:hidden">
            বন্ধ
          </button>
          <span className="hidden sm:block">
            <Kbd>Esc</Kbd>
          </span>
        </div>
        <div ref={listRef} id="cmdk-list" role="listbox" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {results.length === 0 && (
            <div className="px-4 py-10 text-center text-[14px] text-ink-500">
              “{query}” — কিছু পাওয়া যায়নি। অন্য শব্দে চেষ্টা করুন।
            </div>
          )}
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <React.Fragment key={r.id}>
                {header && <div className="eyebrow px-3 pb-1 pt-3 text-[11px]">{header}</div>}
                <button
                  id={`cmdk-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(r)}
                  className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition', i === active ? 'bg-ink-900 text-white' : 'hover:bg-ink-900/[0.04]')}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-[17px] [&_svg]:w-[17px]',
                      i === active ? 'bg-white/10 text-brand-300' : 'bg-brand-100 text-brand-700'
                    )}
                  >
                    {r.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{r.title}</span>
                    {r.subtitle && <span className={cn('block truncate text-[12.5px]', i === active ? 'text-white/70' : 'text-ink-500')}>{r.subtitle}</span>}
                  </span>
                  {i === active && <CornerDownLeft className="hidden h-4 w-4 shrink-0 text-white/60 sm:block" />}
                </button>
              </React.Fragment>
            );
          })}
        </div>
        <div className="hidden items-center gap-3 border-t px-4 py-2 text-[12px] text-ink-500 hairline sm:flex">
          <span className="flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> বাছাই
          </span>
          <span className="flex items-center gap-1">
            <Kbd>↵</Kbd> খুলুন
          </span>
          <span className="ml-auto">যেকোনো জায়গা থেকে <Kbd>/</Kbd> চাপুন</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
