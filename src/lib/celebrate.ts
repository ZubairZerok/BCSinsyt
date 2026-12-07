import { getState } from './store';

function motionReduced(): boolean {
  if (getState().settings.reduceMotion) return true;
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Lime confetti burst, skipped when the learner (or their OS) prefers reduced motion. */
export function celebrate(originY = 0.35, particleCount = 110) {
  if (motionReduced()) return;
  import('canvas-confetti')
    .then((m) => m.default({ particleCount, spread: 75, origin: { y: originY }, colors: ['#A3E635', '#84CC16', '#D9F99D', '#0C1410'], disableForReducedMotion: true }))
    .catch(() => undefined);
}
