import { useSyncExternalStore } from 'react';
import type {
  ActiveExam,
  BattleRecord,
  CardState,
  CurrentAffairItem,
  DayActivity,
  Flashcard,
  LessonNote,
  LessonProgress,
  Profile,
  Question,
  QuestionStat,
  TestResult,
  TrackedCircular,
  VivaAttempt,
  WrittenSubmission,
} from '../types';
import { dayKey } from './bn';

/**
 * Single local-first store. Everything the learner produces lives here and is
 * persisted to localStorage under one versioned key. Components subscribe to
 * slices with `useStore(selector)`; slices that do not change keep their
 * identity, so unrelated components do not re-render.
 */

export const STORAGE_KEY = 'bcsinsyt:v2';
const SCHEMA_VERSION = 2;

export interface Settings {
  instantFeedback: boolean;
  shuffleOptions: boolean;
  readerTheme: 'light' | 'sepia' | 'dark';
  readerSize: 'sm' | 'md' | 'lg';
  reduceMotion: boolean;
}

export interface AppState {
  v: number;
  profile: Profile;
  settings: Settings;
  results: TestResult[];
  activeExam: ActiveExam | null;
  qstats: Record<string, QuestionStat>;
  cards: Record<string, CardState>;
  customCards: Flashcard[];
  customQuestions: Question[];
  lessons: Record<string, LessonProgress>;
  notes: Record<string, LessonNote>;
  written: WrittenSubmission[];
  writtenDrafts: Record<string, string>;
  viva: VivaAttempt[];
  customNews: CurrentAffairItem[];
  savedNews: string[];
  circulars: TrackedCircular[];
  battles: BattleRecord[];
  activity: Record<string, DayActivity>;
  missionsDone: Record<string, string[]>;
  newCardsIntroduced: Record<string, number>;
}

export function defaultProfile(): Profile {
  return {
    name: '',
    targetBatch: 50,
    targetCadre: 'প্রশাসন',
    stage: 'Preliminary',
    dailyGoalMinutes: 90,
    newCardsPerDay: 15,
    onboarded: false,
    createdAt: new Date().toISOString(),
    xp: 0,
    elo: 1200,
  };
}

export function defaultState(): AppState {
  return {
    v: SCHEMA_VERSION,
    profile: defaultProfile(),
    settings: { instantFeedback: false, shuffleOptions: true, readerTheme: 'light', readerSize: 'md', reduceMotion: false },
    results: [],
    activeExam: null,
    qstats: {},
    cards: {},
    customCards: [],
    customQuestions: [],
    lessons: {},
    notes: {},
    written: [],
    writtenDrafts: {},
    viva: [],
    customNews: [],
    savedNews: [],
    circulars: [],
    battles: [],
    activity: {},
    missionsDone: {},
    newCardsIntroduced: {},
  };
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** Merge a possibly-partial/older persisted blob onto defaults so new fields always exist. */
export function normalize(input: unknown): AppState {
  const base = defaultState();
  if (!input || typeof input !== 'object') return base;
  const s = input as Partial<AppState>;
  const out: AppState = { ...base };
  (Object.keys(base) as (keyof AppState)[]).forEach((k) => {
    const v = s[k];
    if (v === undefined || v === null) {
      if (k === 'activeExam') out.activeExam = null;
      return;
    }
    const def = base[k];
    if (Array.isArray(def)) {
      if (Array.isArray(v)) (out as unknown as Record<string, unknown>)[k] = v;
    } else if (def && typeof def === 'object') {
      if (typeof v === 'object' && !Array.isArray(v)) (out as unknown as Record<string, unknown>)[k] = { ...(def as object), ...(v as object) };
    } else {
      (out as unknown as Record<string, unknown>)[k] = v;
    }
  });
  out.v = SCHEMA_VERSION;
  // Drop an active exam that ended more than a day ago — it can never be resumed meaningfully.
  if (out.activeExam && (!Array.isArray(out.activeExam.questionIds) || Date.now() - out.activeExam.endsAt > 86400000)) {
    out.activeExam = null;
  }
  return out;
}

/** Pull what is salvageable from the previous app version's scattered keys. */
function migrateLegacy(): AppState | null {
  if (typeof localStorage === 'undefined') return null;
  const legacyProgress = safeParse<Record<string, { isCompleted?: boolean; completedAt?: string; timeSpentSeconds?: number; quizScore?: number; quizTotal?: number; isBookmarked?: boolean; lastStudiedAt?: string }>>(
    localStorage.getItem('bcsinsyt_lesson_progress')
  );
  const legacyNotes = safeParse<Record<string, { content?: string; updatedAt?: string }>>(localStorage.getItem('bcsinsyt_lesson_notes'));
  const legacyResults = safeParse<Array<Record<string, unknown>>>(localStorage.getItem('bcsinsyt_test_results'));
  if (!legacyProgress && !legacyNotes && !legacyResults) return null;

  const state = defaultState();
  if (legacyProgress) {
    for (const [id, p] of Object.entries(legacyProgress)) {
      state.lessons[id] = {
        completed: !!p.isCompleted,
        completedAt: p.completedAt,
        timeSpentSeconds: Number(p.timeSpentSeconds) || 0,
        quizBest: typeof p.quizScore === 'number' ? p.quizScore : undefined,
        quizTotal: typeof p.quizTotal === 'number' ? p.quizTotal : undefined,
        bookmarked: !!p.isBookmarked,
        lastOpenedAt: p.lastStudiedAt || new Date().toISOString(),
      };
    }
  }
  if (legacyNotes) {
    for (const [id, n] of Object.entries(legacyNotes)) {
      if (n?.content) state.notes[id] = { content: n.content, updatedAt: n.updatedAt || new Date().toISOString() };
    }
  }
  if (Array.isArray(legacyResults)) {
    state.results = legacyResults.slice(0, 30).map((r, i) => {
      const total = Number(r.totalQuestions) || 0;
      const correct = Number(r.correctCount) || 0;
      const wrong = Number(r.wrongCount) || 0;
      const net = Number(r.netScore) || 0;
      return {
        id: String(r.id || `legacy_${i}`),
        title: String(r.testTitle || 'পুরোনো পরীক্ষা'),
        mode: 'mixed',
        totalQuestions: total,
        correct,
        wrong,
        unanswered: Math.max(0, total - correct - wrong),
        negativeMark: 0.5,
        netScore: net,
        accuracy: correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0,
        scorePct: total > 0 ? Math.round((net / total) * 100) : 0,
        totalTimeSeconds: Number(r.totalTimeSeconds) || 0,
        durationSeconds: Number(r.totalTimeSeconds) || 0,
        answers: [],
        bySubject: {},
        diagnosis: { optimal: correct, knowledge_gap: wrong, rushed_guess: 0, concept_confusion: 0, low_confidence_switch: 0, calculation_error: 0, unanswered: 0 },
        completedAt: String(r.completedAt || new Date().toISOString()),
      } satisfies TestResult;
    });
  }
  return state;
}

function load(): AppState {
  if (typeof localStorage === 'undefined') return defaultState();
  const current = safeParse<unknown>(localStorage.getItem(STORAGE_KEY));
  if (current) return normalize(current);
  return migrateLegacy() ?? defaultState();
}

let state: AppState = load();
const listeners = new Set<() => void>();
let saveTimer: number | undefined;
let lastSaveError = false;

function persistNow() {
  if (saveTimer !== undefined) {
    window.clearTimeout(saveTimer);
    saveTimer = undefined;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    lastSaveError = false;
  } catch (err) {
    if (!lastSaveError) {
      lastSaveError = true;
      // Storage full or disabled (private mode). Keep working in memory and tell the user once.
      window.dispatchEvent(new CustomEvent('bcsinsyt:storage-error', { detail: String(err) }));
    }
  }
}

function schedulePersist() {
  if (typeof window === 'undefined') return;
  if (saveTimer !== undefined) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(persistNow, 120);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', persistNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persistNow();
  });
  // Keep multiple tabs in sync.
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    const next = safeParse<unknown>(e.newValue);
    if (!next) return;
    state = normalize(next);
    listeners.forEach((l) => l());
  });
}

export function getState(): AppState {
  return state;
}

/** Shallow-merge a partial update produced from the current state. */
export function update(recipe: (s: AppState) => Partial<AppState> | void) {
  const patch = recipe(state);
  if (!patch) return;
  state = { ...state, ...patch };
  schedulePersist();
  listeners.forEach((l) => l());
}

export function replaceState(next: AppState) {
  state = normalize(next);
  persistNow();
  listeners.forEach((l) => l());
}

export function resetState() {
  state = defaultState();
  persistNow();
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state)
  );
}

// ───────────── Activity helpers ─────────────

const EMPTY_DAY: DayActivity = { minutes: 0, questions: 0, correct: 0, cards: 0, lessons: 0, written: 0 };

/** Add to today's activity counters and award XP. */
export function logActivity(delta: Partial<DayActivity>, xp = 0) {
  const key = dayKey();
  update((s) => {
    const prev = s.activity[key] ?? EMPTY_DAY;
    const next: DayActivity = { ...prev };
    (Object.keys(delta) as (keyof DayActivity)[]).forEach((k) => {
      next[k] = Math.round(((prev[k] ?? 0) + (delta[k] ?? 0)) * 100) / 100;
    });
    return {
      activity: { ...s.activity, [key]: next },
      profile: xp ? { ...s.profile, xp: s.profile.xp + xp } : s.profile,
    };
  });
}

export function updateProfile(patch: Partial<Profile>) {
  update((s) => ({ profile: { ...s.profile, ...patch } }));
}

export function updateSettings(patch: Partial<Settings>) {
  update((s) => ({ settings: { ...s.settings, ...patch } }));
}

export function uid(prefix = 'id'): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

/** Export all learner data as a JSON string (for backup). */
export function exportData(): string {
  persistNow();
  return JSON.stringify({ app: 'bcsinsyt', exportedAt: new Date().toISOString(), state }, null, 2);
}

/** Import a backup produced by exportData. Returns false if the file is not recognised. */
export function importData(raw: string): boolean {
  const parsed = safeParse<{ app?: string; state?: unknown }>(raw);
  if (!parsed || parsed.app !== 'bcsinsyt' || !parsed.state) return false;
  replaceState(normalize(parsed.state));
  return true;
}
