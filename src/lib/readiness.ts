/**
 * BCS Readiness Calculation Engine
 * Replaces simplistic average percentages with an intelligent multi-weighted performance formula.
 *
 * Factors:
 * 1. Syllabus Concept Mastery (25% weight)
 * 2. PYQ Benchmark Accuracy (20% weight)
 * 3. Mock Exam Simulation Accuracy (20% weight)
 * 4. Spaced Retention / Memory Index (15% weight)
 * 5. Written Question Readiness (10% weight)
 * 6. Daily Consistency / Speed Stability (10% weight)
 */

export interface ReadinessBreakdown {
  compositeScore: number; // 0-100
  conceptMastery: number; // 0-100
  pyqAccuracy: number; // 0-100
  mockPerformance: number; // 0-100
  retentionIndex: number; // 0-100
  writtenReadiness: number; // 0-100
  speedStability: number; // 0-100
  predictedCutoffRange: string; // e.g. "122 - 134 / 200"
  statusLabel: 'Critical' | 'Developing' | 'Competitive' | 'Cadre Range';
}

export function calculateBCSReadiness(params: {
  conceptMastery: number;
  pyqAccuracy: number;
  mockPerformance: number;
  retentionIndex: number;
  writtenReadiness: number;
  speedStability: number;
}): ReadinessBreakdown {
  const {
    conceptMastery,
    pyqAccuracy,
    mockPerformance,
    retentionIndex,
    writtenReadiness,
    speedStability,
  } = params;

  const rawScore =
    conceptMastery * 0.25 +
    pyqAccuracy * 0.2 +
    mockPerformance * 0.2 +
    retentionIndex * 0.15 +
    writtenReadiness * 0.1 +
    speedStability * 0.1;

  const compositeScore = Math.min(100, Math.max(0, Math.round(rawScore)));

  let statusLabel: 'Critical' | 'Developing' | 'Competitive' | 'Cadre Range' = 'Developing';
  let predictedCutoffRange = '95 - 105 / 200';

  if (compositeScore >= 80) {
    statusLabel = 'Cadre Range';
    predictedCutoffRange = '132 - 146 / 200';
  } else if (compositeScore >= 70) {
    statusLabel = 'Competitive';
    predictedCutoffRange = '120 - 132 / 200';
  } else if (compositeScore >= 55) {
    statusLabel = 'Developing';
    predictedCutoffRange = '105 - 118 / 200';
  } else {
    statusLabel = 'Critical';
    predictedCutoffRange = '< 95 / 200';
  }

  return {
    compositeScore,
    conceptMastery,
    pyqAccuracy,
    mockPerformance,
    retentionIndex,
    writtenReadiness,
    speedStability,
    predictedCutoffRange,
    statusLabel,
  };
}
