import type { CardState } from '../types';

/**
 * SM-2 spaced repetition with Anki-style 4-button ratings.
 *   1 = Again (forgot)   2 = Hard   3 = Good   4 = Easy
 *
 * Fixes vs the previous implementation:
 *  - callers used to pass (rating, interval, ease, reps) in the wrong order;
 *    this takes the whole CardState so that can't happen again.
 *  - "Hard" no longer resets progress, and "Easy" gets a bonus.
 *  - a lapse (Again) is due again in 10 minutes, not tomorrow.
 */

export type Rating = 1 | 2 | 3 | 4;

export function newCardState(now = new Date()): CardState {
  return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: now.toISOString() };
}

const MIN_EASE = 1.3;

export function schedule(prev: CardState | undefined, rating: Rating, now = new Date()): CardState {
  const s = prev ?? newCardState(now);
  let { ease, interval, reps, lapses } = s;
  let dueMs: number;

  if (rating === 1) {
    lapses += 1;
    reps = 0;
    interval = 0;
    ease = Math.max(MIN_EASE, ease - 0.2);
    dueMs = now.getTime() + 10 * 60 * 1000;
  } else {
    // Compute all three so the buttons are always strictly ordered Hard < Good < Easy.
    let hard: number;
    let good: number;
    let easy: number;
    if (reps === 0) {
      [hard, good, easy] = [1, 2, 4];
    } else if (reps === 1) {
      [hard, good, easy] = [2, 4, 7];
    } else {
      const base = Math.max(1, interval);
      hard = Math.max(base + 1, Math.round(base * 1.2));
      good = Math.round(base * ease);
      easy = Math.round(base * ease * 1.3);
    }
    good = Math.max(good, hard + 1);
    easy = Math.max(easy, good + 1);
    interval = rating === 2 ? hard : rating === 3 ? good : easy;
    if (rating === 2) ease = Math.max(MIN_EASE, ease - 0.15);
    if (rating === 4) ease = ease + 0.15;
    reps += 1;
    interval = Math.min(interval, 365);
    const due = new Date(now);
    due.setDate(due.getDate() + interval);
    due.setHours(4, 0, 0, 0); // due at the start of that study day
    dueMs = due.getTime();
  }

  return {
    ease: Math.round(ease * 100) / 100,
    interval,
    reps,
    lapses,
    due: new Date(dueMs).toISOString(),
    last: now.toISOString(),
    lastRating: rating,
  };
}

/** Human preview of the next interval for each button, e.g. "১০ মি", "৪ দিন". */
export function previewIntervals(prev: CardState | undefined, now = new Date()): Record<Rating, number> {
  const out = {} as Record<Rating, number>;
  ([1, 2, 3, 4] as Rating[]).forEach((r) => {
    const next = schedule(prev, r, now);
    out[r] = r === 1 ? 0 : next.interval;
  });
  return out;
}

export function isDue(state: CardState | undefined, now = new Date()): boolean {
  if (!state) return false;
  return new Date(state.due).getTime() <= now.getTime();
}

/** Mastery bucket for a card. */
export function cardStage(state: CardState | undefined): 'new' | 'learning' | 'young' | 'mature' {
  if (!state || (state.reps === 0 && !state.last)) return 'new';
  if (state.reps === 0 || state.interval < 2) return 'learning';
  if (state.interval < 21) return 'young';
  return 'mature';
}
