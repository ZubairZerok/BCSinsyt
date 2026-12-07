import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Eye, Layers, Plus, RotateCcw, Search, Sparkles, Trash2, Trophy } from 'lucide-react';
import { getState, logActivity, update, useStore, uid } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, dayKey, relativeDay } from '../../lib/bn';
import { cardStage, previewIntervals, schedule, type Rating } from '../../lib/sm2';
import { PageHeader, EmptyState, Segmented, Kbd } from '../../components/ui/Misc';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/Progress';
import { Sheet, ConfirmSheet } from '../../components/ui/Sheet';
import { toast } from '../../components/ui/Toast';
import { SUBJECTS, SUBJECT_SHORT, allFlashcards } from '../../services/content';
import { cardStats, dueCards } from '../../services/stats';
import type { Flashcard, SubjectCode } from '../../types';

const RATINGS: { r: Rating; label: string; cls: string }[] = [
  { r: 1, label: 'আবার', cls: 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100' },
  { r: 2, label: 'কঠিন', cls: 'bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100' },
  { r: 3, label: 'ভালো', cls: 'bg-brand-100 text-brand-900 ring-brand-300 hover:bg-brand-200' },
  { r: 4, label: 'সহজ', cls: 'bg-ink-900 text-white ring-ink-900 hover:bg-ink-800' },
];

function intervalLabel(days: number) {
  if (days <= 0) return '১০ মি';
  if (days < 30) return `${bn(days)} দিন`;
  if (days < 365) return `${bn(Math.round(days / 30))} মাস`;
  return `${bn(Math.round(days / 365))} বছর`;
}

export default function RevisionPage() {
  const state = useStore((s) => s);
  const [tab, setTab] = useState<'review' | 'browse'>('review');
  const [subject, setSubject] = useState<SubjectCode | 'ALL'>('ALL');
  const [session, setSession] = useState<{ queue: string[]; done: number; again: number; startedWith: number } | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const cards = allFlashcards(state.customCards);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const { due, newToday, introducedToday } = useMemo(() => dueCards(state), [state]);
  const filt = (c: Flashcard) => subject === 'ALL' || c.subjectCode === subject;
  const dueF = due.filter(filt);
  const newF = newToday.filter(filt);
  const stats = cardStats(state.cards, cards.length);
  const reviewedToday = state.activity[dayKey()]?.cards ?? 0;

  const start = (extraNew = false) => {
    const dueSorted = [...dueF].sort((a, b) => (state.cards[a.id]?.due ?? '') < (state.cards[b.id]?.due ?? '') ? -1 : 1);
    let fresh = newF;
    if (extraNew) {
      fresh = cards.filter((c) => !state.cards[c.id] && filt(c)).slice(0, 10);
    }
    const queue = [...dueSorted.map((c) => c.id), ...fresh.map((c) => c.id)];
    if (!queue.length) return;
    setSession({ queue, done: 0, again: 0, startedWith: queue.length });
  };

  if (session) {
    return <ReviewSession session={session} setSession={setSession} byId={byId} />;
  }

  return (
    <div>
      <PageHeader
        eyebrow={<><Layers className="h-3.5 w-3.5" /> রিভিশন</>}
        title="ভুলে যাওয়ার আগেই মনে করুন"
        description="স্পেসড রিপিটিশন: যে কার্ড কঠিন, সেটা বেশি আসবে; যেটা সহজ, সেটা পরে।"
        actions={
          <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            নতুন কার্ড
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'review', label: 'রিভিউ' },
            { value: 'browse', label: `সব কার্ড (${bn(cards.length)})` },
          ]}
        />
      </div>
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <button onClick={() => setSubject('ALL')} className={cn('chip', subject === 'ALL' ? 'chip-on' : 'chip-off')}>
          সব বিষয়
        </button>
        {SUBJECTS.filter((s) => cards.some((c) => c.subjectCode === s.code)).map((s) => (
          <button key={s.code} onClick={() => setSubject(s.code)} className={cn('chip', subject === s.code ? 'chip-on' : 'chip-off')}>
            {SUBJECT_SHORT[s.code]}
          </button>
        ))}
      </div>

      {tab === 'review' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card tone="lime" pad="lg" className="lg:col-span-2">
            {dueF.length + newF.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-6">
                  <div>
                    <div className="num text-[40px] font-extrabold leading-none">{bn(dueF.length)}</div>
                    <div className="mt-1 text-[13px] font-semibold text-ink-600">রিভিউ বকেয়া</div>
                  </div>
                  <div>
                    <div className="num text-[40px] font-extrabold leading-none text-brand-700">{bn(newF.length)}</div>
                    <div className="mt-1 text-[13px] font-semibold text-ink-600">আজকের নতুন কার্ড</div>
                  </div>
                </div>
                <p className="mt-3 text-[14px] text-ink-600">প্রায় {bn(Math.max(1, Math.round((dueF.length + newF.length) * 0.35)))} মিনিট লাগবে। প্রতিটি কার্ডে আগে নিজে মনে করার চেষ্টা করুন, তারপর উত্তর দেখুন।</p>
                <Button size="lg" variant="dark" className="mt-5" icon={<Sparkles className="h-4 w-4" />} onClick={() => start()}>
                  রিভিশন শুরু করুন
                </Button>
              </>
            ) : (
              <div className="flex flex-col items-start gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
                  <Trophy className="h-6 w-6" />
                </span>
                <h2 className="text-[20px] font-bold">আজকের রিভিশন শেষ!</h2>
                <p className="text-[14px] text-ink-600">
                  আজ {bn(reviewedToday)}টি কার্ড রিভিউ করেছেন{introducedToday ? `, যার ${bn(introducedToday)}টি নতুন` : ''}। পরের বকেয়া কার্ড সময়মতো এখানে চলে আসবে।
                </p>
                {cards.some((c) => !state.cards[c.id] && filt(c)) && (
                  <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => start(true)}>
                    আরও ১০টি নতুন কার্ড শিখুন
                  </Button>
                )}
              </div>
            )}
          </Card>
          <Card>
            <h3 className="text-[15px] font-bold">ডেকের অবস্থা</h3>
            <div className="mt-3 space-y-3">
              {[
                { label: 'অদেখা', v: stats.unseen, tone: 'ink' as const },
                { label: 'শেখা হচ্ছে', v: stats.learning, tone: 'amber' as const },
                { label: 'নতুন মুখস্থ (<২১ দিন)', v: stats.young, tone: 'green' as const },
                { label: 'পাকা (২১+ দিন)', v: stats.mature, tone: 'lime' as const },
              ].map((x) => (
                <div key={x.label}>
                  <div className="mb-1 flex justify-between text-[13px]">
                    <span className="font-medium text-ink-600">{x.label}</span>
                    <span className="num font-bold">{bn(x.v)}</span>
                  </div>
                  <ProgressBar value={x.v} max={Math.max(1, cards.length)} tone={x.tone} size="sm" />
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12px] text-ink-500">দৈনিক নতুন কার্ডের সীমা: {bn(state.profile.newCardsPerDay)} (প্রোফাইল থেকে বদলান)</p>
          </Card>
        </div>
      ) : (
        <BrowseCards cards={cards.filter(filt)} />
      )}

      <AddCardSheet open={addOpen} onClose={() => setAddOpen(false)} defaultSubject={subject === 'ALL' ? 'BD_AFFAIRS' : subject} />
    </div>
  );
}

function ReviewSession({
  session,
  setSession,
  byId,
}: {
  session: { queue: string[]; done: number; again: number; startedWith: number };
  setSession: (s: { queue: string[]; done: number; again: number; startedWith: number } | null) => void;
  byId: Map<string, Flashcard>;
}) {
  const cardStates = useStore((s) => s.cards);
  const [revealed, setRevealed] = useState(false);
  const id = session.queue[0];
  const card = id ? byId.get(id) : undefined;
  const st = id ? cardStates[id] : undefined;
  const preview = useMemo(() => previewIntervals(st), [st]);

  const rate = useCallback(
    (r: Rating) => {
      if (!id) return;
      const s = getState();
      const prev = s.cards[id];
      const isNew = !prev;
      const next = schedule(prev, r);
      const today = dayKey();
      update((x) => ({
        cards: { ...x.cards, [id]: next },
        newCardsIntroduced: isNew ? { ...x.newCardsIntroduced, [today]: (x.newCardsIntroduced[today] ?? 0) + 1 } : x.newCardsIntroduced,
      }));
      logActivity({ cards: 1 }, 1);
      const rest = session.queue.slice(1);
      setRevealed(false);
      setSession({ ...session, queue: r === 1 ? [...rest, id] : rest, done: session.done + 1, again: session.again + (r === 1 ? 1 : 0) });
    },
    [id, session, setSession]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        rate(Number(e.key) as Rating);
      } else if (e.key === 'Escape') {
        setSession(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, rate, setSession]);

  if (!card) {
    return (
      <Card tone="lime" pad="lg" className="mx-auto max-w-lg text-center">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
          <Check className="h-7 w-7" strokeWidth={3} />
        </span>
        <h2 className="text-[22px] font-extrabold">সেশন সম্পন্ন!</h2>
        <p className="mt-1 text-[14px] text-ink-600">
          {bn(session.done)}টি রিভিউ • {bn(session.again)} বার "আবার"
        </p>
        <Button className="mt-5" variant="dark" onClick={() => setSession(null)}>
          রিভিশনে ফিরুন
        </Button>
      </Card>
    );
  }

  const progress = session.startedWith ? Math.min(100, (session.done / (session.startedWith + session.again)) * 100) : 0;
  const stage = cardStage(st);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" onClick={() => setSession(null)} aria-label="সেশন বন্ধ করুন">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <ProgressBar value={progress} className="flex-1" label="সেশনের অগ্রগতি" />
        <span className="num text-[13px] font-semibold text-ink-500">{bn(session.queue.length)} বাকি</span>
      </div>

      <div
        key={id + String(session.done)}
        className="glass-strong animate-pop-in flex min-h-[340px] flex-col rounded-[28px] p-5 sm:min-h-[380px] sm:p-8"
        onClick={() => !revealed && setRevealed(true)}
        role={!revealed ? 'button' : undefined}
        tabIndex={!revealed ? 0 : undefined}
        aria-label={!revealed ? 'উত্তর দেখুন' : undefined}
      >
        <div className="mb-4 flex items-center gap-2">
          <Badge tone="lime">{SUBJECT_SHORT[card.subjectCode]}</Badge>
          <Badge tone="neutral">{card.tag}</Badge>
          <span className="ml-auto text-[12px] font-medium text-ink-400">{stage === 'new' ? 'নতুন কার্ড' : stage === 'learning' ? 'শেখা হচ্ছে' : 'রিভিউ'}</span>
        </div>
        <div className="flex flex-1 flex-col justify-center text-center">
          <p className="text-[20px] font-bold leading-relaxed sm:text-[24px]">{card.frontBn}</p>
          {revealed && (
            <div className="mt-6 animate-rise-in border-t border-dashed border-ink-900/10 pt-6">
              <p className="text-[18px] font-semibold leading-relaxed text-brand-800 sm:text-[20px]">{card.backBn}</p>
              {card.noteBn && <p className="mx-auto mt-3 max-w-lg text-[13.5px] leading-relaxed text-ink-500">{card.noteBn}</p>}
            </div>
          )}
        </div>
      </div>

      <div className="pb-safe sticky bottom-0 mt-4 bg-gradient-to-t from-white via-white/90 to-transparent pt-2">
        {!revealed ? (
          <Button block size="lg" variant="dark" icon={<Eye className="h-4 w-4" />} onClick={() => setRevealed(true)}>
            উত্তর দেখুন <span className="ml-1 hidden sm:inline"><Kbd>Space</Kbd></span>
          </Button>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map((x) => (
              <button key={x.r} onClick={() => rate(x.r)} className={cn('flex flex-col items-center rounded-2xl py-2.5 ring-1 ring-inset transition active:scale-95', x.cls)}>
                <span className="text-[14.5px] font-bold">{x.label}</span>
                <span className="text-[11.5px] opacity-75">{intervalLabel(preview[x.r])}</span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 hidden text-center text-[12px] text-ink-400 sm:block">কীবোর্ড: Space উত্তর দেখায়, ১–৪ মূল্যায়ন</p>
      </div>
    </div>
  );
}

function BrowseCards({ cards }: { cards: Flashcard[] }) {
  const cardStates = useStore((s) => s.cards);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(30);
  const [confirm, setConfirm] = useState<Flashcard | null>(null);
  const list = q.trim() ? cards.filter((c) => (c.frontBn + c.backBn + c.tag).toLowerCase().includes(q.trim().toLowerCase())) : cards;

  return (
    <div>
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input className="field pl-10" placeholder="কার্ড খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length === 0 ? (
        <Card pad="none">
          <EmptyState icon={<Layers />} title="কোনো কার্ড নেই" />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {list.slice(0, limit).map((c) => {
            const st = cardStates[c.id];
            const stage = cardStage(st);
            return (
              <Card key={c.id} pad="sm" className="flex flex-col">
                <div className="mb-1.5 flex items-center gap-1.5">
                  <Badge tone="neutral">{SUBJECT_SHORT[c.subjectCode]}</Badge>
                  <Badge tone={stage === 'mature' ? 'lime' : stage === 'young' ? 'green' : stage === 'learning' ? 'amber' : 'neutral'}>
                    {stage === 'new' ? 'অদেখা' : stage === 'learning' ? 'শেখা হচ্ছে' : stage === 'young' ? 'নতুন মুখস্থ' : 'পাকা'}
                  </Badge>
                  {c.custom && <Badge tone="sky">নিজের</Badge>}
                </div>
                <p className="text-[14px] font-semibold leading-snug">{c.frontBn}</p>
                <p className="mt-1 text-[13px] text-brand-800">{c.backBn}</p>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-ink-900/[0.06] pt-2 text-[12px] text-ink-500">
                  <span>{st ? `পরের রিভিউ: ${relativeDay(st.due)}` : 'এখনো শুরু হয়নি'}</span>
                  <span className="flex gap-1">
                    {st && (
                      <button
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-ink-900/5"
                        aria-label="অগ্রগতি রিসেট"
                        title="অগ্রগতি রিসেট"
                        onClick={() => {
                          update((s) => {
                            const next = { ...s.cards };
                            delete next[c.id];
                            return { cards: next };
                          });
                          toast('কার্ডটি আবার নতুন হিসেবে আসবে', 'info');
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {c.custom && (
                      <button className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-rose-50 hover:text-rose-600" aria-label="কার্ড মুছুন" onClick={() => setConfirm(c)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      {list.length > limit && (
        <div className="mt-4 text-center">
          <Button variant="secondary" onClick={() => setLimit((n) => n + 30)}>
            আরও দেখুন ({bn(list.length - limit)})
          </Button>
        </div>
      )}
      <ConfirmSheet
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="কার্ডটি মুছবেন?"
        description={confirm?.frontBn}
        confirmLabel="মুছুন"
        danger
        onConfirm={() => {
          const id = confirm?.id;
          update((s) => {
            const cardsNext = { ...s.cards };
            if (id) delete cardsNext[id];
            return { customCards: s.customCards.filter((x) => x.id !== id), cards: cardsNext };
          });
          toast('কার্ড মুছে ফেলা হয়েছে');
        }}
      />
    </div>
  );
}

export function AddCardSheet({ open, onClose, defaultSubject, initial }: { open: boolean; onClose: () => void; defaultSubject: SubjectCode; initial?: { front: string; back: string; tag?: string } }) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [tag, setTag] = useState('নিজের নোট');
  const [subject, setSubject] = useState<SubjectCode>(defaultSubject);

  useEffect(() => {
    if (open) {
      setFront(initial?.front ?? '');
      setBack(initial?.back ?? '');
      setTag(initial?.tag ?? 'নিজের নোট');
      setSubject(defaultSubject);
    }
  }, [open, initial, defaultSubject]);

  const save = () => {
    if (!front.trim() || !back.trim()) return;
    update((s) => ({
      customCards: [{ id: uid('fc'), subjectCode: subject, frontBn: front.trim(), backBn: back.trim(), tag: tag.trim() || 'নিজের নোট', source: 'নিজে তৈরি', custom: true }, ...s.customCards],
    }));
    toast('কার্ড যোগ হয়েছে — আজকের নতুন কার্ডে আসবে');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="নতুন ফ্ল্যাশকার্ড"
      footer={
        <Button block onClick={save} disabled={!front.trim() || !back.trim()} icon={<Plus className="h-4 w-4" />}>
          যোগ করুন
        </Button>
      }
    >
      <div className="space-y-3.5 pt-1">
        <label className="block">
          <span className="mb-1.5 block text-[13.5px] font-semibold">সামনের দিক (প্রশ্ন)</span>
          <textarea data-autofocus className="field min-h-[80px] resize-y" value={front} onChange={(e) => setFront(e.target.value)} placeholder="যেমন: মুজিবনগর সরকারের শপথ কবে?" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13.5px] font-semibold">পেছনের দিক (উত্তর)</span>
          <textarea className="field min-h-[80px] resize-y" value={back} onChange={(e) => setBack(e.target.value)} placeholder="যেমন: ১৭ এপ্রিল ১৯৭১" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[13.5px] font-semibold">বিষয়</span>
            <select className="field" value={subject} onChange={(e) => setSubject(e.target.value as SubjectCode)}>
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {SUBJECT_SHORT[s.code]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13.5px] font-semibold">ট্যাগ</span>
            <input className="field" value={tag} onChange={(e) => setTag(e.target.value)} maxLength={24} />
          </label>
        </div>
      </div>
    </Sheet>
  );
}
