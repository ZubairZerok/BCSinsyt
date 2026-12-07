import React from 'react';
import { clsx } from 'clsx';

interface ProgressBarProps {
  value: number; // 0 to 100
  max?: number;
  label?: string;
  sublabel?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'brand' | 'dark' | 'warning' | 'danger';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  sublabel,
  showPercentage = true,
  size = 'md',
  variant = 'brand',
  className,
}) => {
  const percentage = Math.min(100, Math.max(0, Math.round((value / max) * 100)));

  const heights = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  const barColors = {
    brand: 'bg-brand-500',
    dark: 'bg-dark-900',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
  };

  return (
    <div className={clsx('w-full flex flex-col gap-1.5', className)}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-1.5">
            {label && <span className="font-semibold text-dark-900">{label}</span>}
            {sublabel && <span className="text-dark-400 font-sans text-[11px]">{sublabel}</span>}
          </div>
          {showPercentage && (
            <span className="font-bold text-dark-900">{percentage}%</span>
          )}
        </div>
      )}
      <div className={clsx('w-full bg-surface-200 rounded-full overflow-hidden', heights[size])}>
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-500 ease-out',
            barColors[variant]
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
