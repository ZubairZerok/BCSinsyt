import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck, ChevronDown, Layers, Newspaper, Plus, Search, Trash2 } from 'lucide-react';
import { update, useStore, uid } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnDate, dayKey, daysBetween, parseDayKey } from '../../lib/bn';
import { EmptyState, PageHeader } from '../../components/ui/Misc';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmSheet, Sheet } from '../../components/ui/Sheet';
import { toast } from '../../components/ui/Toast';
import { NEWS_CATEGORIES } from '../../data/currentAffairs';
import { allNews } from '../../services/content';
import { AddCardSheet } from '../revision/RevisionPage';
import type { CurrentAffairItem, NewsCategory, SubjectCode } from '../../types';

const CAT_LABEL = Object.fromEntries(NEWS_CATEGORIES.map((c) => [c.value, c.label])) as Record<NewsCategory, string>;

function subjectForCategory(c: NewsCategory): SubjectCode {
  if (c === 'bangladesh' || c === 'economy') return 'BD_AFFAIRS';
  if (c === 'science_tech') return 'GEN_SCIENCE';
  return 'INTL_AFFAIRS';
}

type Filter = NewsCategory | 'all' | 'saved';

export default function CurrentAffairsPage() {
  const custom = useStore((s) => s.customNews);
  const saved = useStore((s) => s.savedNews);
  const items = allNews(custom);
  const [params, setParams] = useSearchParams();
  const openId = params.get('item');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [cardFrom, setCardFrom] = useState<CurrentAffairItem | null>(null);
  const [toDelete, setToDelete] = useState<CurrentAffairItem | null>(null);

  const savedSet = useMemo(() => new Set(saved), [saved]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === 'saved' ? !savedSet.has(it.id) : filter !== 'all' && it.category !== filter) return false;
      if (!q) return true;
      return [it.titleBn, it.summaryBn, ...it.facts].some((t) => t.toLowerCase().includes(q));
    });
  }, [items, filter, query, savedSet]);

  const latest = items[0]?.date;
  const staleDays = latest ? daysBetween(parseDayKey(latest), new Date()) : 0;

  const toggle = (id: string) => {
    const next = new URLSearchParams(params);
    if (openId === id) next.delete('item');
    else next.set('item', id);
    setParams(next, { replace: true });
  };

  const toggleSave = (id: string) => {
    update((s) => ({ savedNews: s.savedNews.includes(id) ? s.savedNews.filter((x) => x !== id) : [id, ...s.savedNews] }));
  };

  return (
    <div>
      <PageHeader
        eyebrow={<><Newspaper className="h-3.5 w-3.5" /> সাম্প্রতিক বিষয়াবলি</>}
        title="যা পরীক্ষায় আসতে পারে"
        description="গুরুত্বপূর্ণ ঘটনার সারসংক্ষেপ ও মূল তথ্য। যেকোনো তথ্য এক চাপে ফ্ল্যাশকার্ডে পাঠিয়ে রিভিশনে রাখুন।"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            নিজের খবর যোগ করুন
          </Button>
        }
      />

      {staleDays > 45 && (
        <div className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-200">
          সংকলনের সর্বশেষ খবর {bnDate(latest!)} তারিখের। পরীক্ষার আগে পত্রিকা ও মাসিক সাময়িকী থেকে নতুন তথ্য যোগ করে নিন — এখানে যোগ করলে সার্চ ও ফ্ল্যাশকার্ডে পাবেন।
        </div>
      )}

      <div className="mb-3 flex items-center gap-2">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="খুঁজুন: COP, নোবেল, ব্রিকস…" className="field pl-10" aria-label="খবর খুঁজুন" />
        </label>
      </div>
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4">
        {([{ value: 'all', label: 'সব' }, ...NEWS_CATEGORIES, { value: 'saved', label: `সংরক্ষিত${saved.length ? ` (${bn(saved.length)})` : ''}` }] as { value: Filter; label: string }[]).map((c) => (
          <button key={c.value} onClick={() => setFilter(c.value)} className={cn('chip', filter === c.value ? 'chip-on' : 'chip-off')}>
            {c.label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card>
          <EmptyState
            icon={filter === 'saved' ? <Bookmark /> : <Search />}
            title={filter === 'saved' ? 'কিছু সংরক্ষণ করা হয়নি' : 'কিছু পাওয়া যায়নি'}
            description={filter === 'saved' ? 'খবরের পাশে বুকমার্ক চিহ্নে চাপ দিয়ে সংরক্ষণ করুন।' : 'অন্য শব্দে খুঁজুন অথবা নিজের খবর যোগ করুন।'}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {list.map((it) => {
            const open = openId === it.id;
            const isSaved = savedSet.has(it.id);
            return (
              <Card key={it.id} pad="none" className="overflow-hidden">
                <div className="flex items-start gap-3 p-4 sm:p-5">
                  <button onClick={() => toggle(it.id)} className="min-w-0 flex-1 text-left" aria-expanded={open}>
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone="lime">{CAT_LABEL[it.category]}</Badge>
                      <span className="text-[12px] text-ink-500">{bnDate(it.date)}</span>
                      {it.custom && <Badge tone="sky">নিজের</Badge>}
                    </div>
                    <h3 className="text-[16px] font-bold leading-snug sm:text-[17px]">{it.titleBn}</h3>
                    <p className={cn('mt-1.5 text-[14px] leading-relaxed text-ink-600', !open && 'line-clamp-2')}>{it.summaryBn}</p>
                  </button>
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <button onClick={() => toggleSave(it.id)} className={cn('flex h-9 w-9 items-center justify-center rounded-xl transition', isSaved ? 'bg-brand-100 text-brand-800' : 'text-ink-400 hover:bg-ink-900/5')} aria-label={isSaved ? 'সংরক্ষণ বাতিল' : 'সংরক্ষণ করুন'} aria-pressed={isSaved}>
                      {isSaved ? <BookmarkCheck className="h-[18px] w-[18px]" /> : <Bookmark className="h-[18px] w-[18px]" />}
                    </button>
                    <button onClick={() => toggle(it.id)} className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-400 hover:bg-ink-900/5" aria-label={open ? 'সংক্ষিপ্ত করুন' : 'বিস্তারিত দেখুন'}>
                      <ChevronDown className={cn('h-[18px] w-[18px] transition', open && 'rotate-180')} />
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="animate-fade-in border-t border-ink-900/[0.06] bg-white/40 p-4 sm:p-5">
                    <div className="eyebrow mb-2">মূল তথ্য</div>
                    <ul className="space-y-2">
                      {it.facts.map((f, i) => (
                        <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Button size="sm" variant="dark" icon={<Layers className="h-4 w-4" />} onClick={() => setCardFrom(it)}>
                        ফ্ল্যাশকার্ড বানান
                      </Button>
                      {it.custom && (
                        <Button size="sm" variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setToDelete(it)}>
                          মুছুন
                        </Button>
                      )}
                      <span className="ml-auto text-[12px] text-ink-400">সূত্র: {it.source}</span>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <AddNewsSheet open={addOpen} onClose={() => setAddOpen(false)} />
      <AddCardSheet
        open={!!cardFrom}
        onClose={() => setCardFrom(null)}
        defaultSubject={cardFrom ? subjectForCategory(cardFrom.category) : 'INTL_AFFAIRS'}
        initial={cardFrom ? { front: `${cardFrom.titleBn} — মূল তথ্য কী?`, back: cardFrom.facts.join(' • ') || cardFrom.summaryBn, tag: 'সাম্প্রতিক' } : undefined}
      />
      <ConfirmSheet
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete?.id;
          if (!id) return;
          update((s) => ({ customNews: s.customNews.filter((n) => n.id !== id), savedNews: s.savedNews.filter((x) => x !== id) }));
          toast('খবরটি মুছে ফেলা হয়েছে');
        }}
        title="খবরটি মুছবেন?"
        description={toDelete?.titleBn}
        confirmLabel="মুছুন"
        danger
      />
    </div>
  );
}

function AddNewsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(dayKey());
  const [category, setCategory] = useState<NewsCategory>('bangladesh');
  const [summary, setSummary] = useState('');
  const [facts, setFacts] = useState('');
  const [source, setSource] = useState('');

  const reset = () => {
    setTitle('');
    setDate(dayKey());
    setCategory('bangladesh');
    setSummary('');
    setFacts('');
    setSource('');
  };

  const valid = title.trim().length >= 4 && summary.trim().length >= 10 && /^\d{4}-\d{2}-\d{2}$/.test(date);

  const save = () => {
    if (!valid) return;
    const item: CurrentAffairItem = {
      id: uid('ca'),
      titleBn: title.trim(),
      date,
      category,
      summaryBn: summary.trim(),
      facts: facts
        .split('\n')
        .map((l) => l.replace(/^[-•*\s]+/, '').trim())
        .filter(Boolean),
      source: source.trim() || 'নিজের সংগ্রহ',
      custom: true,
    };
    update((s) => ({ customNews: [item, ...s.customNews] }));
    toast('খবর যোগ হয়েছে');
    reset();
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="নতুন খবর যোগ করুন"
      description="শুধু এই ডিভাইসে সংরক্ষিত হবে।"
      size="lg"
      footer={
        <Button block onClick={save} disabled={!valid}>
          সংরক্ষণ করুন
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">শিরোনাম</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="field" placeholder="যেমন: বাজেট ২০২৬-২৭ ঘোষণা" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">তারিখ</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">বিভাগ</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as NewsCategory)} className="field">
              {NEWS_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">সারসংক্ষেপ</span>
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} className="field min-h-[90px] resize-y" placeholder="দুই-তিন বাক্যে ঘটনাটি লিখুন" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">মূল তথ্য (প্রতি লাইনে একটি)</span>
          <textarea value={facts} onChange={(e) => setFacts(e.target.value)} className="field min-h-[90px] resize-y" placeholder={'আয়োজক: …\nতারিখ: …\nপ্রতিপাদ্য: …'} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">সূত্র (ঐচ্ছিক)</span>
          <input value={source} onChange={(e) => setSource(e.target.value)} className="field" placeholder="যেমন: প্রথম আলো, ১২ জানুয়ারি" />
        </label>
      </div>
    </Sheet>
  );
}
