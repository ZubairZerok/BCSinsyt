import React from 'react';
import { cn } from '../../lib/cn';

export function ProgressBar({
  value,
  max = 100,
  className,
  tone = 'lime',
  size = 'md',
  label,
}: {
  value: number;
  max?: number;
  className?: string;
  tone?: 'lime' | 'ink' | 'amber' | 'rose' | 'green';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const tones = {
    lime: 'bg-gradient-to-r from-brand-400 to-brand-500',
    ink: 'bg-ink-900',
    amber: 'bg-amber-400',
    rose: 'bg-rose-400',
    green: 'bg-emerald-500',
  };
  const heights = { sm: 'h-1.5', md: 'h-2', lg: 'h-3' };
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
      className={cn('w-full overflow-hidden rounded-full bg-ink-900/[0.07]', heights[size], className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', tones[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({
  value,
  size = 72,
  stroke = 8,
  className,
  children,
  tone = 'lime',
  track = 'rgba(12,20,16,0.08)',
}: {
  value: number; // 0..100
  size?: number;
  stroke?: number;
  className?: string;
  children?: React.ReactNode;
  tone?: 'lime' | 'ink' | 'white';
  track?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  const color = tone === 'lime' ? 'url(#ringLime)' : tone === 'white' ? '#ffffff' : '#0C1410';
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id="ringLime" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#BEF264" />
            <stop offset="100%" stopColor="#65A30D" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.16,1,0.3,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}
