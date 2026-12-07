import type {
  ActiveExam,
  AnswerRecord,
  CognitiveErrorType,
  ExamConfig,
  OptionKey,
  Question,
  QuestionStat,
  SubjectCode,
  TestMode,
  TestResult,
} from '../types';
import { SUBJECTS } from './content';
import { uid } from '../lib/store';

export const SECONDS_PER_QUESTION = 36; // BCS preliminary: 200 questions in 120 minutes

export function shuffle<T>(arr: T[], rand = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface BuildOptions {
  mode: TestMode;
  title: string;
  pool: Question[];
  count: number;
  subjectCode?: SubjectCode;
  /** Questions to put first (e.g. never-seen or previously wrong). */
  prefer?: Set<string>;
  /** Spread questions across subjects in proportion to syllabus marks. */
  weighted?: boolean;
  secondsPerQuestion?: number;
  durationSeconds?: number;
  negativeMark: number;
  instantFeedback: boolean;
  shuffleOptions: boolean;
  keepOrder?: boolean;
}

function pick(pool: Question[], count: number, prefer?: Set<string>): Question[] {
  const shuffled = shuffle(pool);
  if (!prefer || prefer.size === 0) return shuffled.slice(0, count);
  const first = shuffled.filter((q) => prefer.has(q.id));
  const rest = shuffled.filter((q) => !prefer.has(q.id));
  return [...first, ...rest].slice(0, count);
}

export function buildExam(o: BuildOptions): ExamConfig | null {
  if (o.pool.length === 0 || o.count <= 0) return null;
  let chosen: Question[];
  if (o.keepOrder) {
    chosen = o.pool.slice(0, o.count);
  } else if (o.weighted) {
    const total = SUBJECTS.reduce((a, s) => a + s.marks, 0);
    const bySubject = new Map<SubjectCode, Question[]>();
    o.pool.forEach((q) => bySubject.set(q.subjectCode, [...(bySubject.get(q.subjectCode) ?? []), q]));
    chosen = [];
    // largest-remainder apportionment so the counts add up exactly
    const quotas = SUBJECTS.map((s) => ({ code: s.code, exact: (o.count * s.marks) / total }));
    const alloc = quotas.map((q) => ({ code: q.code, n: Math.floor(q.exact), rem: q.exact - Math.floor(q.exact) }));
    let left = o.count - alloc.reduce((a, x) => a + x.n, 0);
    [...alloc].sort((a, b) => b.rem - a.rem).forEach((x) => {
      if (left > 0) {
        x.n += 1;
        left -= 1;
      }
    });
    for (const a of alloc) chosen.push(...pick(bySubject.get(a.code) ?? [], a.n, o.prefer));
    // top up if some subject didn't have enough questions
    if (chosen.length < o.count) {
      const have = new Set(chosen.map((q) => q.id));
      chosen.push(...pick(o.pool.filter((q) => !have.has(q.id)), o.count - chosen.length, o.prefer));
    }
    chosen = shuffle(chosen);
  } else {
    chosen = pick(o.pool, o.count, o.prefer);
  }
  if (chosen.length === 0) return null;
  const optionOrder: Record<string, OptionKey[]> = {};
  chosen.forEach((q) => {
    const keys = q.options.map((op) => op.key);
    optionOrder[q.id] = o.shuffleOptions ? shuffle(keys) : keys;
  });
  return {
    title: o.title,
    mode: o.mode,
    subjectCode: o.subjectCode,
    questionIds: chosen.map((q) => q.id),
    optionOrder,
    durationSeconds: o.durationSeconds ?? Math.max(60, chosen.length * (o.secondsPerQuestion ?? SECONDS_PER_QUESTION)),
    negativeMark: o.negativeMark,
    instantFeedback: o.instantFeedback,
  };
}

export function startExam(cfg: ExamConfig, now = Date.now()): ActiveExam {
  return { ...cfg, id: uid('exam'), startedAt: now, endsAt: now + cfg.durationSeconds * 1000, current: 0, answers: {} };
}

// ───────────── Diagnosis ─────────────

export function diagnose(args: {
  selected: OptionKey | null;
  correct: OptionKey;
  time: number;
  switched: boolean;
  firstChoice?: OptionKey;
  subject: SubjectCode;
}): CognitiveErrorType {
  const { selected, correct, time, switched, firstChoice, subject } = args;
  if (!selected) return 'unanswered';
  if (selected === correct) return 'optimal';
  if (switched && firstChoice === correct) return 'concept_confusion';
  if (switched) return 'low_confidence_switch';
  if (time > 0 && time < 8) return 'rushed_guess';
  if ((subject === 'MATH' || subject === 'MENTAL_ABILITY') && time >= 20) return 'calculation_error';
  return 'knowledge_gap';
}

export const DIAGNOSIS_META: Record<CognitiveErrorType, { label: string; advice: string; tone: 'lime' | 'amber' | 'rose' | 'violet' | 'sky' | 'neutral' }> = {
  optimal: { label: 'সঠিক', advice: 'ধারণা ও গতির ভালো ভারসাম্য।', tone: 'lime' },
  knowledge_gap: { label: 'জ্ঞানের ঘাটতি', advice: 'টপিকটি আবার পড়ুন এবং ভুল প্রশ্নগুলো ফ্ল্যাশকার্ডে যোগ করুন।', tone: 'amber' },
  rushed_guess: { label: 'তাড়াহুড়ো', advice: '৮ সেকেন্ডের কম সময়ে ভুল উত্তর — নিশ্চিত না হলে ছেড়ে দিন, নেগেটিভ মার্ক বাঁচবে।', tone: 'rose' },
  concept_confusion: { label: 'ধারণাগত দ্বিধা', advice: 'প্রথমে সঠিকটিই বেছেছিলেন, পরে বদলে ভুল করেছেন। প্রথম প্রবৃত্তিতে আস্থা রাখুন।', tone: 'violet' },
  low_confidence_switch: { label: 'দ্বিধায় পরিবর্তন', advice: 'ভুল থেকে আরেক ভুলে গেছেন — অনিশ্চিত প্রশ্ন এড়িয়ে যাওয়াই নিরাপদ।', tone: 'sky' },
  calculation_error: { label: 'হিসাবের ভুল', advice: 'সময় নিয়েও ভুল — সূত্র ও ধাপগুলো আবার যাচাই করুন, শর্টকাট অনুশীলন করুন।', tone: 'amber' },
  unanswered: { label: 'উত্তর দেননি', advice: 'নিশ্চিত না হলে বাদ দেওয়া কৌশলগতভাবে ঠিক হতে পারে।', tone: 'neutral' },
};

// ───────────── Grading ─────────────

export function gradeExam(exam: ActiveExam, qmap: Map<string, Question>, now = Date.now()): { result: TestResult; qstatPatch: Record<string, QuestionStat> } {
  const answers: AnswerRecord[] = [];
  const bySubject: TestResult['bySubject'] = {};
  const diagnosis: Record<CognitiveErrorType, number> = {
    optimal: 0,
    knowledge_gap: 0,
    rushed_guess: 0,
    concept_confusion: 0,
    low_confidence_switch: 0,
    calculation_error: 0,
    unanswered: 0,
  };
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  let totalTime = 0;
  const at = new Date(now).toISOString();
  const qstatPatch: Record<string, QuestionStat> = {};

  for (const id of exam.questionIds) {
    const q = qmap.get(id);
    if (!q) continue;
    const a = exam.answers[id];
    const selected = a?.selected ?? null;
    const isCorrect = selected !== null && selected === q.correctOptionKey;
    const time = Math.round(a?.time ?? 0);
    totalTime += time;
    if (selected === null) unanswered += 1;
    else if (isCorrect) correct += 1;
    else wrong += 1;
    const d = diagnose({ selected, correct: q.correctOptionKey, time, switched: !!a?.switched, firstChoice: a?.firstChoice, subject: q.subjectCode });
    diagnosis[d] += 1;
    answers.push({ questionId: id, selected, isCorrect, timeSpentSeconds: time, switched: !!a?.switched, firstChoice: a?.firstChoice, flagged: a?.flagged, diagnosis: d });
    const bs = (bySubject[q.subjectCode] ??= { total: 0, correct: 0, wrong: 0 });
    bs.total += 1;
    if (isCorrect) bs.correct += 1;
    else if (selected !== null) bs.wrong += 1;
    if (selected !== null) qstatPatch[id] = { attempts: 1, correct: isCorrect ? 1 : 0, lastCorrect: isCorrect, lastAt: at };
  }

  const total = answers.length;
  const net = correct - wrong * exam.negativeMark;
  const elapsed = Math.round((Math.min(now, exam.endsAt) - exam.startedAt) / 1000);
  const result: TestResult = {
    id: exam.id,
    title: exam.title,
    mode: exam.mode,
    subjectCode: exam.subjectCode,
    totalQuestions: total,
    correct,
    wrong,
    unanswered,
    negativeMark: exam.negativeMark,
    netScore: Math.round(net * 100) / 100,
    accuracy: correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0,
    scorePct: total > 0 ? Math.round((Math.max(0, net) / total) * 100) : 0,
    totalTimeSeconds: Math.max(totalTime, Math.min(elapsed, exam.durationSeconds)),
    durationSeconds: exam.durationSeconds,
    answers,
    bySubject,
    diagnosis,
    completedAt: at,
  };
  return { result, qstatPatch };
}

/** Merge per-exam stats into the long-lived per-question stats. */
export function mergeQstats(prev: Record<string, QuestionStat>, patch: Record<string, QuestionStat>): Record<string, QuestionStat> {
  const out = { ...prev };
  for (const [id, p] of Object.entries(patch)) {
    const o = prev[id];
    out[id] = o ? { attempts: o.attempts + p.attempts, correct: o.correct + p.correct, lastCorrect: p.lastCorrect, lastAt: p.lastAt } : p;
  }
  return out;
}
