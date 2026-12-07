import type { CardState, DayActivity, MissionItem, Question, QuestionStat, SubjectCode, TestResult } from '../types';
import type { AppState } from '../lib/store';
import { addDays, bn, dayKey } from '../lib/bn';
import { isDue, cardStage } from '../lib/sm2';
import { SUBJECTS, LESSONS, SUBJECT_SHORT, allFlashcards, allQuestions, questionMap } from './content';

// ───────────── Streak & activity ─────────────

export function isActiveDay(d: DayActivity | undefined): boolean {
  return !!d && (d.questions > 0 || d.cards > 0 || d.lessons > 0 || d.written > 0 || d.minutes >= 1);
}

/** Consecutive active days ending today (or yesterday, so the streak survives until you study today). */
export function computeStreak(activity: Record<string, DayActivity>, now = new Date()): { current: number; best: number; activeToday: boolean } {
  const activeToday = isActiveDay(activity[dayKey(now)]);
  let cursor = activeToday ? now : addDays(now, -1);
  let current = 0;
  while (isActiveDay(activity[dayKey(cursor)])) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  // best streak across history
  const days = Object.keys(activity).filter((k) => isActiveDay(activity[k])).sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of days) {
    if (prev && dayKey(addDays(new Date(prev + 'T12:00:00'), 1)) === k) run += 1;
    else run = 1;
    best = Math.max(best, run);
    prev = k;
  }
  return { current, best: Math.max(best, current), activeToday };
}

export function lastNDays(activity: Record<string, DayActivity>, n: number, now = new Date()) {
  const out: { key: string; date: Date; a: DayActivity | undefined }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(now, -i);
    const key = dayKey(d);
    out.push({ key, date: d, a: activity[key] });
  }
  return out;
}

// ───────────── Accuracy ─────────────

export interface SubjectPerf {
  code: SubjectCode;
  attempted: number; // distinct questions attempted
  attempts: number;
  correct: number;
  accuracy: number | null; // 0..100 over attempts, null if none
  smoothed: number; // 0..1 Bayesian-smoothed probability of being right
  bankSize: number;
}

export function subjectPerformance(qstats: Record<string, QuestionStat>, custom: Question[]): SubjectPerf[] {
  const qs = allQuestions(custom);
  const map = questionMap(custom);
  const bankSize: Partial<Record<SubjectCode, number>> = {};
  qs.forEach((q) => (bankSize[q.subjectCode] = (bankSize[q.subjectCode] ?? 0) + 1));
  const agg: Partial<Record<SubjectCode, { attempted: number; attempts: number; correct: number }>> = {};
  for (const [id, st] of Object.entries(qstats)) {
    const q = map.get(id);
    if (!q) continue;
    const a = (agg[q.subjectCode] ??= { attempted: 0, attempts: 0, correct: 0 });
    a.attempted += 1;
    a.attempts += st.attempts;
    a.correct += st.correct;
  }
  return SUBJECTS.map((s) => {
    const a = agg[s.code] ?? { attempted: 0, attempts: 0, correct: 0 };
    return {
      code: s.code,
      attempted: a.attempted,
      attempts: a.attempts,
      correct: a.correct,
      accuracy: a.attempts > 0 ? Math.round((a.correct / a.attempts) * 100) : null,
      // prior of 2 right / 4 tries (=50%) so tiny samples don't swing wildly
      smoothed: (a.correct + 2) / (a.attempts + 4),
      bankSize: bankSize[s.code] ?? 0,
    };
  });
}

/** Expected preliminary net score out of 200 if you answer everything at your current accuracy (−0.5 per wrong). */
export function expectedNet(perf: SubjectPerf[]): number {
  return SUBJECTS.reduce((sum, s) => {
    const p = perf.find((x) => x.code === s.code)?.smoothed ?? 0.5;
    return sum + s.marks * Math.max(0, 1.5 * p - 0.5);
  }, 0);
}

export interface Readiness {
  score: number; // 0..100
  hasData: boolean;
  parts: { key: string; label: string; value: number; weight: number; hint: string }[];
  expected: number;
}

export function computeReadiness(s: AppState, now = new Date()): Readiness {
  const perf = subjectPerformance(s.qstats, s.customQuestions);
  const totalAttempts = perf.reduce((a, p) => a + p.attempts, 0);
  const weighted = SUBJECTS.reduce((acc, sub) => acc + sub.marks * (perf.find((p) => p.code === sub.code)?.smoothed ?? 0.5), 0) / SUBJECTS.reduce((a, b) => a + b.marks, 0);
  // Accuracy: shrink toward 0 until enough evidence exists, so an empty profile isn't "50% ready".
  const evidence = Math.min(1, totalAttempts / 60);
  const accuracyPart = weighted * 100 * evidence;

  const bank = allQuestions(s.customQuestions).length;
  const distinct = Object.keys(s.qstats).length;
  const coverage = bank > 0 ? Math.min(100, (distinct / bank) * 100) : 0;

  const days = lastNDays(s.activity, 14, now);
  const consistency = (days.filter((d) => isActiveDay(d.a)).length / 14) * 100;

  const cardStates = Object.values(s.cards);
  const studied = cardStates.filter((c) => c.reps > 0 || c.last);
  const overdue = studied.filter((c) => isDue(c, now)).length;
  const mature = studied.filter((c) => cardStage(c) === 'young' || cardStage(c) === 'mature').length;
  const retention = studied.length > 0 ? Math.max(0, Math.min(100, ((mature + (studied.length - overdue)) / (2 * studied.length)) * 100)) : 0;

  const parts = [
    { key: 'accuracy', label: 'নির্ভুলতা', value: accuracyPart, weight: 0.5, hint: totalAttempts < 60 ? `আরও ${bn(60 - totalAttempts)}টি প্রশ্নের উত্তর দিলে পূর্ণ হিসাব হবে` : 'নম্বর-ভারযুক্ত গড় নির্ভুলতা' },
    { key: 'coverage', label: 'সিলেবাস কভারেজ', value: coverage, weight: 0.2, hint: `${bn(distinct)}/${bn(bank)} প্রশ্ন অনুশীলিত` },
    { key: 'consistency', label: 'ধারাবাহিকতা', value: consistency, weight: 0.15, hint: 'গত ১৪ দিনে সক্রিয় দিন' },
    { key: 'retention', label: 'স্মৃতিধারণ', value: retention, weight: 0.15, hint: studied.length ? `${bn(overdue)}টি কার্ড বকেয়া` : 'রিভিশন এখনো শুরু হয়নি' },
  ];
  const score = Math.round(parts.reduce((a, p) => a + p.value * p.weight, 0));
  return { score, hasData: totalAttempts > 0 || studied.length > 0, parts, expected: expectedNet(perf) };
}

// ───────────── Flashcard queue ─────────────

export function dueCards(s: AppState, now = new Date()) {
  const cards = allFlashcards(s.customCards);
  const due = cards.filter((c) => isDue(s.cards[c.id], now));
  const fresh = cards.filter((c) => !s.cards[c.id]);
  const introducedToday = s.newCardsIntroduced[dayKey(now)] ?? 0;
  const newAllowance = Math.max(0, s.profile.newCardsPerDay - introducedToday);
  return { due, fresh, newToday: fresh.slice(0, newAllowance), introducedToday };
}

export function cardStats(cards: Record<string, CardState>, total: number) {
  let learning = 0;
  let young = 0;
  let mature = 0;
  Object.values(cards).forEach((c) => {
    const st = cardStage(c);
    if (st === 'learning') learning += 1;
    else if (st === 'young') young += 1;
    else if (st === 'mature') mature += 1;
  });
  return { learning, young, mature, unseen: Math.max(0, total - learning - young - mature) };
}

// ───────────── Weak spots ─────────────

export function wrongQuestionIds(qstats: Record<string, QuestionStat>): string[] {
  return Object.entries(qstats)
    .filter(([, st]) => !st.lastCorrect)
    .sort((a, b) => (a[1].lastAt < b[1].lastAt ? 1 : -1))
    .map(([id]) => id);
}

export function weakestSubjects(perf: SubjectPerf[], n = 3): SubjectPerf[] {
  const tried = perf.filter((p) => p.attempts >= 3);
  return [...tried].sort((a, b) => a.smoothed - b.smoothed).slice(0, n);
}

// ───────────── Daily missions ─────────────

export function todaysMissions(s: AppState, now = new Date()): MissionItem[] {
  const key = dayKey(now);
  const today = s.activity[key];
  const missions: MissionItem[] = [];

  const { due, newToday } = dueCards(s, now);
  const reviewedToday = today?.cards ?? 0;
  const revisionTarget = Math.min(20, due.length + newToday.length + reviewedToday);
  if (revisionTarget > 0) {
    missions.push({
      id: 'revision',
      kind: 'revision',
      titleBn: 'ফ্ল্যাশকার্ড রিভিশন',
      detailBn: reviewedToday >= revisionTarget ? `${bn(reviewedToday)}টি কার্ড রিভিশন সম্পন্ন` : `${bn(Math.max(0, revisionTarget - reviewedToday))}টি কার্ড বাকি`,
      minutes: Math.max(3, Math.round(revisionTarget * 0.4)),
      to: '/revision',
      done: reviewedToday >= revisionTarget,
      auto: true,
    });
  }

  const perf = subjectPerformance(s.qstats, s.customQuestions);
  const weak = weakestSubjects(perf, 1)[0];
  const qToday = today?.questions ?? 0;
  missions.push({
    id: 'practice',
    kind: 'practice',
    titleBn: weak ? `${SUBJECT_SHORT[weak.code]}: দুর্বলতা দূর করুন` : 'আজকের ১০ প্রশ্নের কুইজ',
    detailBn: qToday >= 10 ? `${bn(qToday)}টি প্রশ্ন সমাধান হয়েছে` : weak ? `নির্ভুলতা ${bn(weak.accuracy ?? 0)}% — ১০টি প্রশ্ন অনুশীলন` : 'মিশ্র বিষয় থেকে ১০টি প্রশ্ন',
    minutes: 6,
    to: weak ? `/practice?start=subject&subject=${weak.code}&n=10` : '/practice?start=quick',
    done: qToday >= 10,
    auto: true,
  });

  const nextLesson = LESSONS.find((l) => !s.lessons[l.lesson.id]?.completed);
  const lessonsToday = today?.lessons ?? 0;
  if (nextLesson || lessonsToday > 0) {
    missions.push({
      id: 'learn',
      kind: 'learn',
      titleBn: nextLesson ? nextLesson.lesson.titleBn : 'পাঠ সম্পন্ন',
      detailBn: lessonsToday > 0 ? 'আজ একটি পাঠ শেষ করেছেন' : `${bn(nextLesson?.lesson.readTimeMinutes ?? 10)} মিনিটের পাঠ`,
      minutes: nextLesson?.lesson.readTimeMinutes ?? 10,
      to: nextLesson ? nextLesson.path : '/learn',
      done: lessonsToday > 0,
      auto: true,
    });
  }

  if (s.profile.stage === 'Written' || s.profile.stage === 'All-Rounder') {
    missions.push({
      id: 'written',
      kind: 'written',
      titleBn: 'একটি লিখিত উত্তর অনুশীলন',
      detailBn: (today?.written ?? 0) > 0 ? 'আজকের লিখিত অনুশীলন সম্পন্ন' : 'সময় ধরে উত্তর লিখে মূল্যায়ন নিন',
      minutes: 20,
      to: '/written',
      done: (today?.written ?? 0) > 0,
      auto: true,
    });
  } else if (s.profile.stage === 'Viva') {
    const vivaToday = s.viva.some((v) => v.at.startsWith(key) || dayKey(new Date(v.at)) === key);
    missions.push({
      id: 'viva',
      kind: 'viva',
      titleBn: 'মৌখিক পরীক্ষার একটি প্রশ্ন অনুশীলন',
      detailBn: vivaToday ? 'আজকের ভাইভা অনুশীলন সম্পন্ন' : 'জোরে বলে অনুশীলন করুন',
      minutes: 5,
      to: '/viva',
      done: vivaToday,
      auto: true,
    });
  }
  return missions;
}

// ───────────── Results helpers ─────────────

export function recentResults(results: TestResult[], n = 5): TestResult[] {
  return results.slice(0, n);
}

export function averageScorePct(results: TestResult[], n = 10): number | null {
  const r = results.slice(0, n).filter((x) => x.totalQuestions > 0);
  if (!r.length) return null;
  return Math.round(r.reduce((a, x) => a + x.scorePct, 0) / r.length);
}

export function totalStudyMinutes(activity: Record<string, DayActivity>): number {
  return Object.values(activity).reduce((a, d) => a + (d.minutes || 0), 0);
}

/** Level from XP — gentle curve: level n needs 100·n·(n+1)/2 xp. */
export function levelFromXp(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let floor = 0;
  while (xp >= floor + level * 100) {
    floor += level * 100;
    level += 1;
  }
  return { level, into: xp - floor, need: level * 100 };
}
