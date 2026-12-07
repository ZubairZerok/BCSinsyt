import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeTone = 'lime' | 'ink' | 'neutral' | 'amber' | 'rose' | 'sky' | 'violet' | 'green';

const tones: Record<BadgeTone, string> = {
  lime: 'bg-brand-100 text-brand-900 ring-brand-300/60',
  ink: 'bg-ink-900 text-white ring-ink-900',
  neutral: 'bg-ink-900/[0.05] text-ink-700 ring-ink-900/10',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  sky: 'bg-sky-50 text-sky-800 ring-sky-200',
  violet: 'bg-violet-50 text-violet-800 ring-violet-200',
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
  icon,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold ring-1 ring-inset',
        tones[tone],
        className
      )}
    >
      {icon}
      {children}
    </span>
  );
}
