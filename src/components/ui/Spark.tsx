import React from 'react';
import { cn } from '../../lib/cn';
import { bn } from '../../lib/bn';
import { EXAM_LABELS, SPECIAL_EXAMS } from '../../data/topicIntel.generated';

const SPECIAL = new Set<string>(SPECIAL_EXAMS);

/** Per-exam question counts (35th → 46th) as tiny bars. Special BCS exams are drawn hollow. */
export function ExamSpark({ values, className, height = 28, showLabels = false }: { values: number[]; className?: string; height?: number; showLabels?: boolean }) {
  const max = Math.max(1, ...values);
  return (
    <div className={cn('flex items-end gap-[3px]', className)} role="img" aria-label={`৩৫তম থেকে ৪৬তম বিসিএসে প্রশ্নসংখ্যা: ${values.map((v) => bn(v)).join(', ')}`}>
      {values.map((v, i) => {
        const label = EXAM_LABELS[i];
        const special = SPECIAL.has(label);
        return (
          <div key={label} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex w-full items-end" style={{ height }}>
              <div
                title={`${label.replace(/[a-z]+$/, '')}তম বিসিএস: ${bn(v)}টি প্রশ্ন${special ? ' (বিশেষ বিসিএস)' : ''}`}
                className={cn(
                  'w-full rounded-[3px]',
                  v === 0 ? 'bg-ink-900/[0.07]' : special ? 'border border-brand-500 bg-transparent' : i >= values.length - 4 ? 'bg-brand-500' : 'bg-brand-300'
                )}
                style={{ height: v === 0 ? 3 : Math.max(4, (v / max) * height) }}
              />
            </div>
            {showLabels && <span className="text-[9.5px] font-medium text-ink-400">{bn(label.replace(/[a-z]+$/, ''))}</span>}
          </div>
        );
      })}
    </div>
  );
}

export const TIER_TONE: Record<string, 'lime' | 'green' | 'neutral' | 'amber'> = { S: 'lime', A: 'green', B: 'neutral', C: 'neutral' };
export const TIER_LABEL: Record<string, string> = { S: 'S • সর্বোচ্চ', A: 'A • উচ্চ', B: 'B • মধ্যম', C: 'C • কম' };
