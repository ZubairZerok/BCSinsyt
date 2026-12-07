/**
 * SuperMemo 2 (SM-2) Spaced Repetition Algorithm Implementation
 * Calculates next review interval, ease factor, and repetition count based on user quality rating (1-4).
 * Ratings:
 * 1 = Again (Complete blackout, restart)
 * 2 = Hard (Correct response with significant hesitation)
 * 3 = Good (Correct response with normal effort)
 * 4 = Easy (Instant, effortless recall)
 */

export interface SM2Result {
  easeFactor: number;
  intervalDays: number;
  repetitionCount: number;
  nextReviewDate: string;
}

export function calculateSM2(
  rating: 1 | 2 | 3 | 4,
  currentEaseFactor: number = 2.5,
  currentIntervalDays: number = 0,
  currentRepetitions: number = 0
): SM2Result {
  // Map 1-4 scale to standard SM-2 (0-5 scale, where 1->1, 2->3, 3->4, 4->5)
  const qMap: Record<1 | 2 | 3 | 4, number> = {
    1: 1, // Again
    2: 3, // Hard
    3: 4, // Good
    4: 5, // Easy
  };
  const q = qMap[rating];

  let easeFactor = currentEaseFactor;
  let intervalDays = currentIntervalDays;
  let repetitionCount = currentRepetitions;

  if (q >= 3) {
    if (repetitionCount === 0) {
      intervalDays = 1;
    } else if (repetitionCount === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitionCount += 1;
  } else {
    // Failure (Again)
    repetitionCount = 0;
    intervalDays = 1;
  }

  // Adjust Ease Factor (EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
  easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (easeFactor < 1.3) {
    easeFactor = 1.3;
  }

  // Calculate Next Review Date
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + intervalDays);

  return {
    easeFactor: Number(easeFactor.toFixed(2)),
    intervalDays,
    repetitionCount,
    nextReviewDate: nextDate.toISOString(),
  };
}
