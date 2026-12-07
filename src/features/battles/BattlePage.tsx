import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Bot, Check, ChevronRight, Crown, Swords, Timer, Trophy, X, Zap } from 'lucide-react';
import { getState, logActivity, update, useStore, uid } from '../../lib/store';
import { celebrate } from '../../lib/celebrate';
import { cn } from '../../lib/cn';
import { bn, optionLabel, relativeDay } from '../../lib/bn';
import { PageHeader, EmptyState, Stat } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmSheet } from '../../components/ui/Sheet';
import { allQuestions, SUBJECT_SHORT } from '../../services/content';
import { mergeQstats, shuffle } from '../../services/exam';
import type { BattleRecord, OptionKey, Question, QuestionStat } from '../../types';

type Level = BattleRecord['level'];

const BOTS: Record<Level, { name: string; elo: number; accuracy: number; meanTime: number; blurb: string }> = {
  easy: { name: 'নবীন বট', elo: 1000, accuracy: 0.55, meanTime: 9, blurb: 'ধীরে ভাবে, প্রায় অর্ধেক ঠিক করে' },
  medium: { name: 'প্রস্তুত বট', elo: 1300, accuracy: 0.7, meanTime: 7, blurb: 'নিয়মিত পড়ুয়া — দ্রুত ও নির্ভরযোগ্য' },
  hard: { name: 'ক্যাডার বট', elo: 1600, accuracy: 0.85, meanTime: 5, blurb: 'প্রিলি টপারের গতি ও নির্ভুলতা' },
};

const ROUNDS = 10;
const ROUND_SECONDS = 15;
const REVEAL_MS = 1800;

interface Round {
  q: Question;
  order: OptionKey[];
  botCorrect: boolean;
  botTime: number; // seconds; > ROUND_SECONDS means bot ran out of time
  botPick: OptionKey | null;
}

interface RoundResult {
  selected: OptionKey | null;
  time: number;
  youPts: number;
  botPts: number;
}

function points(correct: boolean, time: number) {
  if (!correct) return 0;
  return 10 + Math.max(0, Math.round(10 * (1 - time / ROUND_SECONDS)));
}

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function buildRounds(level: Level): Round[] {
  const bot = BOTS[level];
  const pool = allQuestions(getState().customQuestions);
  // Mix subjects: take a shuffled pool and avoid more than 2 from one subject when possible.
  const picked: Question[] = [];
  const perSubject: Record<string, number> = {};
  for (const q of shuffle(pool)) {
    if ((perSubject[q.subjectCode] ?? 0) >= 2) continue;
    picked.push(q);
    perSubject[q.subjectCode] = (perSubject[q.subjectCode] ?? 0) + 1;
    if (picked.length === ROUNDS) break;
  }
  for (const q of shuffle(pool)) {
    if (picked.length >= ROUNDS) break;
    if (!picked.includes(q)) picked.push(q);
  }
  return picked.map((q) => {
    const diffAdj = q.difficulty === 'hard' ? -0.12 : q.difficulty === 'easy' ? 0.08 : 0;
    const botCorrect = Math.random() < Math.min(0.97, Math.max(0.2, bot.accuracy + diffAdj));
    const botTime = Math.max(1.6, bot.meanTime + gaussian() * 2.6);
    const wrongKeys = q.options.filter((o) => !o.isCorrect).map((o) => o.key);
    const botPick = botTime > ROUND_SECONDS ? null : botCorrect ? q.correctOptionKey : wrongKeys[Math.floor(Math.random() * wrongKeys.length)] ?? null;
    return { q, order: shuffle(q.options.map((o) => o.key)), botCorrect: botPick === q.correctOptionKey, botTime, botPick };
  });
}

export function eloChange(you: number, opponent: number, outcome: 0 | 0.5 | 1, k = 32): number {
  const expected = 1 / (1 + Math.pow(10, (opponent - you) / 400));
  return Math.round(k * (outcome - expected));
}

export default function BattlePage() {
  const { pathname, state, key } = useLocation();
  const level = (state as { level?: Level } | null)?.level;
  if (pathname.startsWith('/battles/play')) {
    if (!level || !BOTS[level]) return <Navigate to="/battles" replace />;
    // key: "play again" navigates to the same URL; remount for a fresh game.
    return <Game key={key} level={level} />;
  }
  return <Lobby />;
}

function Lobby() {
  const navigate = useNavigate();
  const elo = useStore((s) => s.profile.elo);
  const battles = useStore((s) => s.battles);
  const wins = battles.filter((b) => b.won).length;
  const draws = battles.filter((b) => !b.won && b.you === b.bot).length;
  const losses = battles.length - wins - draws;
  const best = battles.reduce((m, b) => Math.max(m, b.you), 0);

  return (
    <div>
      <PageHeader
        eyebrow={<><Swords className="h-3.5 w-3.5" /> কুইজ ব্যাটল</>}
        title="গতি আর নির্ভুলতার লড়াই"
        description={`${bn(ROUNDS)}টি প্রশ্ন, প্রতিটিতে ${bn(ROUND_SECONDS)} সেকেন্ড। দ্রুত সঠিক উত্তরে বেশি পয়েন্ট। জিতলে রেটিং বাড়ে।`}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat tone="lime" label="আপনার রেটিং" value={bn(elo)} icon={<Crown />} />
        <Stat label="জয়" value={bn(wins)} hint={battles.length ? `${bn(Math.round((wins / battles.length) * 100))}% জয়ের হার` : 'এখনো খেলা হয়নি'} icon={<Trophy />} />
        <Stat label="হার / ড্র" value={`${bn(losses)} / ${bn(draws)}`} icon={<X />} />
        <Stat label="সেরা স্কোর" value={bn(best)} hint={`সর্বোচ্চ ${bn(ROUNDS * 20)}`} icon={<Zap />} />
      </div>

      <SectionTitle title="প্রতিপক্ষ বেছে নিন" hint="রেটিং যত কাছাকাছি, লড়াই তত সমান" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(Object.keys(BOTS) as Level[]).map((lv) => {
          const b = BOTS[lv];
          const winGain = eloChange(elo, b.elo, 1);
          return (
            <Card key={lv} interactive onClick={() => navigate('/battles/play', { state: { level: lv } })} className="flex flex-col">
              <div className="flex items-center gap-3">
                <div className={cn('flex h-12 w-12 items-center justify-center rounded-2xl', lv === 'easy' ? 'bg-brand-100 text-brand-800' : lv === 'medium' ? 'bg-emerald-100 text-emerald-800' : 'bg-ink-900 text-brand-300')}>
                  <Bot className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[16px] font-bold">{b.name}</div>
                  <div className="num text-[12.5px] text-ink-500">রেটিং {bn(b.elo)}</div>
                </div>
              </div>
              <p className="mt-3 flex-1 text-[13.5px] text-ink-600">{b.blurb}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="num text-[12.5px] font-semibold text-brand-800">জিতলে +{bn(winGain)}</span>
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold">
                  শুরু <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <section className="mt-8">
        <SectionTitle title="সাম্প্রতিক লড়াই" />
        {battles.length === 0 ? (
          <Card>
            <EmptyState icon={<Swords />} title="এখনো কোনো লড়াই হয়নি" description="একটি বট বেছে নিয়ে প্রথম ব্যাটল খেলুন।" />
          </Card>
        ) : (
          <Card pad="none" className="divide-y divide-ink-900/[0.06]">
            {battles.slice(0, 10).map((b) => (
              <div key={b.id} className="flex items-center gap-3 px-4 py-3">
                <Badge tone={b.won ? 'lime' : b.you === b.bot ? 'neutral' : 'rose'}>{b.won ? 'জয়' : b.you === b.bot ? 'ড্র' : 'হার'}</Badge>
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold">{BOTS[b.level].name}</div>
                  <div className="text-[12px] text-ink-500">{relativeDay(b.at)}</div>
                </div>
                <div className="num text-right">
                  <div className="text-[14px] font-bold">
                    {bn(b.you)} – {bn(b.bot)}
                  </div>
                  <div className={cn('text-[12px] font-semibold', b.eloDelta >= 0 ? 'text-brand-700' : 'text-rose-600')}>
                    {b.eloDelta >= 0 ? '+' : '−'}
                    {bn(Math.abs(b.eloDelta))}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}

function Game({ level }: { level: Level }) {
  const navigate = useNavigate();
  const bot = BOTS[level];
  const [rounds] = useState(() => buildRounds(level));
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [phase, setPhase] = useState<'countdown' | 'play' | 'reveal' | 'done'>('countdown');
  const [count, setCount] = useState(3);
  const [now, setNow] = useState(() => Date.now());
  const [quit, setQuit] = useState(false);
  const startRef = useRef(0);
  const savedRef = useRef<BattleRecord | null>(null);

  const round = rounds[idx];
  const elapsed = phase === 'play' ? Math.min(ROUND_SECONDS, (now - startRef.current) / 1000) : 0;
  const remaining = Math.max(0, ROUND_SECONDS - elapsed);
  const botAnswered = phase === 'play' && round && round.botTime <= elapsed;
  const youTotal = results.reduce((a, r) => a + r.youPts, 0);
  const botTotal = results.reduce((a, r) => a + r.botPts, 0);

  // 3-2-1 countdown
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (count <= 0) {
      startRef.current = Date.now();
      setNow(Date.now());
      setPhase('play');
      return;
    }
    const t = window.setTimeout(() => setCount((c) => c - 1), 650);
    return () => window.clearTimeout(t);
  }, [phase, count]);

  // Ticking clock while a round is live
  useEffect(() => {
    if (phase !== 'play') return;
    const t = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(t);
  }, [phase]);

  const answer = useCallback(
    (key: OptionKey | null) => {
      if (phase !== 'play' || !round) return;
      const t = Math.min(ROUND_SECONDS, (Date.now() - startRef.current) / 1000);
      const correct = key === round.q.correctOptionKey;
      setResults((r) => [...r, { selected: key, time: t, youPts: points(correct, t), botPts: points(round.botCorrect, round.botTime) }]);
      setPhase('reveal');
    },
    [phase, round]
  );

  // Time up
  useEffect(() => {
    if (phase === 'play' && remaining <= 0) answer(null);
  }, [phase, remaining, answer]);

  // Advance after reveal
  useEffect(() => {
    if (phase !== 'reveal') return;
    const t = window.setTimeout(() => {
      if (idx + 1 >= rounds.length) setPhase('done');
      else {
        setIdx((i) => i + 1);
        startRef.current = Date.now();
        setNow(Date.now());
        setPhase('play');
      }
    }, REVEAL_MS);
    return () => window.clearTimeout(t);
  }, [phase, idx, rounds.length]);

  // Keyboard 1–4
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'play' || !round) return;
      const n = Number(e.key);
      if (n >= 1 && n <= round.order.length) answer(round.order[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, round, answer]);

  // Persist once when the game ends
  useEffect(() => {
    if (phase !== 'done' || savedRef.current) return;
    const s = getState();
    const outcome: 0 | 0.5 | 1 = youTotal > botTotal ? 1 : youTotal === botTotal ? 0.5 : 0;
    const delta = eloChange(s.profile.elo, bot.elo, outcome);
    const record: BattleRecord = { id: uid('bt'), level, you: youTotal, bot: botTotal, won: outcome === 1, eloDelta: delta, at: new Date().toISOString() };
    savedRef.current = record;
    const at = record.at;
    const patch: Record<string, QuestionStat> = {};
    results.forEach((r, i) => {
      if (!r.selected) return;
      const ok = r.selected === rounds[i].q.correctOptionKey;
      patch[rounds[i].q.id] = { attempts: 1, correct: ok ? 1 : 0, lastCorrect: ok, lastAt: at };
    });
    update((st) => ({
      battles: [record, ...st.battles].slice(0, 100),
      profile: { ...st.profile, elo: Math.max(100, st.profile.elo + delta) },
      qstats: mergeQstats(st.qstats, patch),
    }));
    const answered = Object.keys(patch).length;
    const correct = Object.values(patch).filter((p) => p.correct).length;
    logActivity({ questions: answered, correct }, correct * 3 + (outcome === 1 ? 20 : 5));
    if (outcome === 1) celebrate(0.6, 90);
  }, [phase, youTotal, botTotal, bot.elo, level, results, rounds]);

  if (phase === 'done') {
    const rec = savedRef.current;
    const outcome = youTotal > botTotal ? 'win' : youTotal === botTotal ? 'draw' : 'loss';
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center py-8 pt-safe">
        <Card tone="strong" pad="lg" className="animate-rise-in text-center">
          <div className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-3xl', outcome === 'win' ? 'bg-brand-400 text-ink-900' : outcome === 'draw' ? 'bg-ink-900/[0.06] text-ink-700' : 'bg-rose-100 text-rose-600')}>
            {outcome === 'win' ? <Trophy className="h-8 w-8" /> : outcome === 'draw' ? <Swords className="h-8 w-8" /> : <X className="h-8 w-8" />}
          </div>
          <h1 className="mt-4 text-[26px] font-extrabold">{outcome === 'win' ? 'আপনি জিতেছেন!' : outcome === 'draw' ? 'সমান সমান!' : 'এবার হলো না'}</h1>
          <p className="mt-1 text-[14px] text-ink-500">{bot.name}-এর বিপক্ষে</p>
          <div className="num mt-5 flex items-center justify-center gap-6">
            <div>
              <div className="text-[36px] font-extrabold">{bn(youTotal)}</div>
              <div className="text-[12.5px] text-ink-500">আপনি</div>
            </div>
            <div className="text-[20px] font-bold text-ink-300">–</div>
            <div>
              <div className="text-[36px] font-extrabold text-ink-500">{bn(botTotal)}</div>
              <div className="text-[12.5px] text-ink-500">বট</div>
            </div>
          </div>
          {rec && (
            <div className={cn('num mx-auto mt-4 inline-flex rounded-full px-3 py-1 text-[13px] font-bold', rec.eloDelta >= 0 ? 'bg-brand-100 text-brand-900' : 'bg-rose-50 text-rose-700')}>
              রেটিং {rec.eloDelta >= 0 ? '+' : '−'}
              {bn(Math.abs(rec.eloDelta))}
            </div>
          )}
          <div className="mt-6 space-y-1.5 text-left">
            {rounds.map((r, i) => {
              const res = results[i];
              const ok = res?.selected === r.q.correctOptionKey;
              return (
                <div key={r.q.id} className="flex items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2 text-[13px]">
                  <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-lg', ok ? 'bg-brand-400 text-ink-900' : 'bg-rose-100 text-rose-600')}>
                    {ok ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{r.q.questionTextBn}</span>
                  <span className="num shrink-0 font-semibold text-ink-500">
                    {bn(res?.youPts ?? 0)}/{bn(res?.botPts ?? 0)}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" className="flex-1" onClick={() => navigate('/battles', { replace: true })}>
              লবিতে ফিরুন
            </Button>
            <Button className="flex-1" icon={<Swords className="h-4 w-4" />} onClick={() => navigate('/battles/play', { replace: true, state: { level } })}>
              আবার খেলুন
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const last = results[idx];
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-2xl flex-col pb-safe pt-safe">
      <header className="sticky top-0 z-20 -mx-4 bg-white/75 px-4 pb-3 pt-3 backdrop-blur-xl sm:mx-0 sm:rounded-b-3xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setQuit(true)} className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-900/5" aria-label="লড়াই ছেড়ে দিন">
            <X className="h-5 w-5" />
          </button>
          <div className="num flex flex-1 items-center justify-center gap-3">
            <div className="text-right">
              <div className="text-[11.5px] text-ink-500">আপনি</div>
              <div className="text-[22px] font-extrabold leading-none">{bn(youTotal)}</div>
            </div>
            <div className="rounded-lg bg-ink-900 px-2 py-1 text-[12px] font-bold text-brand-300">
              {bn(Math.min(idx + 1, ROUNDS))}/{bn(ROUNDS)}
            </div>
            <div>
              <div className="text-[11.5px] text-ink-500">{bot.name}</div>
              <div className="text-[22px] font-extrabold leading-none text-ink-500">{bn(botTotal)}</div>
            </div>
          </div>
          <div className="w-10" />
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-900/[0.07]">
          <div
            className={cn('h-full rounded-full transition-[width] duration-100 ease-linear', remaining <= 5 ? 'bg-rose-400' : 'bg-gradient-to-r from-brand-400 to-brand-500')}
            style={{ width: `${phase === 'play' ? (remaining / ROUND_SECONDS) * 100 : phase === 'reveal' ? 0 : 100}%` }}
          />
        </div>
      </header>

      {phase === 'countdown' ? (
        <div className="flex flex-1 flex-col items-center justify-center py-20">
          <p className="text-[14px] font-semibold text-ink-500">প্রস্তুত হোন</p>
          <div key={count} className="num mt-2 animate-rise-in text-[88px] font-extrabold leading-none text-brand-600">
            {count > 0 ? bn(count) : 'শুরু!'}
          </div>
        </div>
      ) : (
        round && (
          <div className="flex-1 py-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <Badge tone="neutral">{SUBJECT_SHORT[round.q.subjectCode]}</Badge>
              <div className="flex items-center gap-2">
                {phase === 'play' && (
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition', botAnswered ? 'bg-ink-900 text-brand-300' : 'bg-ink-900/[0.05] text-ink-500')}>
                    <Bot className="h-3.5 w-3.5" /> {botAnswered ? 'বট উত্তর দিয়েছে' : 'বট ভাবছে…'}
                  </span>
                )}
                <span className={cn('num inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-bold', remaining <= 5 && phase === 'play' ? 'bg-rose-50 text-rose-600' : 'bg-white/80 text-ink-700')}>
                  <Timer className="h-3.5 w-3.5" /> {bn(Math.ceil(remaining))}
                </span>
              </div>
            </div>
            <Card tone="strong" pad="lg">
              <p className="text-[18px] font-bold leading-relaxed sm:text-[20px]">{round.q.questionTextBn}</p>
            </Card>
            <div className="mt-4 grid gap-2.5" role="radiogroup" aria-label="উত্তরের বিকল্প">
              {round.order.map((key, i) => {
                const opt = round.q.options.find((o) => o.key === key);
                if (!opt) return null;
                const reveal = phase === 'reveal';
                const chosen = last?.selected === key;
                const correct = key === round.q.correctOptionKey;
                const botPicked = reveal && round.botPick === key;
                return (
                  <button
                    key={key}
                    role="radio"
                    aria-checked={chosen}
                    disabled={reveal}
                    onClick={() => answer(key)}
                    className={cn(
                      'relative flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition active:scale-[0.99]',
                      !reveal && 'border-white bg-white/80 shadow-glass hover:border-brand-300 hover:bg-white',
                      reveal && correct && 'border-brand-500 bg-brand-100',
                      reveal && !correct && chosen && 'border-rose-300 bg-rose-50',
                      reveal && !correct && !chosen && 'border-white bg-white/50 text-ink-400'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold',
                        reveal && correct ? 'bg-brand-500 text-white' : reveal && chosen ? 'bg-rose-500 text-white' : 'bg-ink-900/[0.05] text-ink-600'
                      )}
                    >
                      {reveal && correct ? <Check className="h-4 w-4" strokeWidth={3} /> : reveal && chosen ? <X className="h-4 w-4" strokeWidth={3} /> : optionLabel(i)}
                    </span>
                    <span className="flex-1 text-[15px] font-medium leading-snug">{opt.textBn}</span>
                    {botPicked && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink-900 px-2 py-0.5 text-[11px] font-semibold text-brand-300">
                        <Bot className="h-3 w-3" /> বট
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {phase === 'reveal' && last && (
              <div className="num mt-4 grid animate-fade-in grid-cols-2 gap-2 text-center text-[13px]">
                <div className={cn('rounded-xl px-3 py-2 font-semibold', last.youPts ? 'bg-brand-100 text-brand-900' : 'bg-rose-50 text-rose-700')}>
                  আপনি +{bn(last.youPts)} {last.selected ? `• ${bn(last.time.toFixed(1))}সে` : '• সময় শেষ'}
                </div>
                <div className={cn('rounded-xl px-3 py-2 font-semibold', last.botPts ? 'bg-ink-900 text-white' : 'bg-ink-900/[0.05] text-ink-500')}>
                  বট +{bn(last.botPts)} {round.botPick ? `• ${bn(round.botTime.toFixed(1))}সে` : '• সময় শেষ'}
                </div>
              </div>
            )}
          </div>
        )
      )}

      <ConfirmSheet
        open={quit}
        onClose={() => setQuit(false)}
        onConfirm={() => navigate('/battles', { replace: true })}
        title="লড়াই ছেড়ে দেবেন?"
        description="এই লড়াইয়ের ফল সংরক্ষিত হবে না এবং রেটিং বদলাবে না।"
        confirmLabel="ছেড়ে দিন"
        cancelLabel="খেলা চালিয়ে যান"
        danger
      />
    </div>
  );
}
