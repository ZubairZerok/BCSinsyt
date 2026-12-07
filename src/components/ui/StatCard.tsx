import React from 'react';
import { clsx } from 'clsx';

interface StatCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendText?: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'highlight' | 'dark';
  className?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subValue,
  trend,
  trendText,
  icon,
  variant = 'default',
  className,
  onClick,
}) => {
  const isClickable = !!onClick;

  const variants = {
    default: 'bg-white border-surface-200 hover:border-surface-300 text-dark-900',
    highlight: 'bg-brand-50/40 border-brand-200 hover:border-brand-300 text-dark-900',
    dark: 'bg-dark-900 border-dark-800 text-white',
  };

  return (
    <div
      onClick={onClick}
      className={clsx(
        'p-4 rounded-xl border transition-all duration-200 flex flex-col justify-between shadow-subtle',
        variants[variant],
        isClickable && 'cursor-pointer hover:shadow-card active:scale-[0.99]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-mono font-medium text-dark-500 uppercase tracking-wider">
          {label}
        </span>
        {icon && <span className="text-dark-400">{icon}</span>}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold font-mono tracking-tight">{value}</span>
        {subValue && (
          <span className="text-xs text-dark-400 font-sans font-medium">{subValue}</span>
        )}
      </div>

      {trendText && (
        <div className="mt-2 flex items-center gap-1.5 text-xs font-mono">
          <span
            className={clsx(
              'font-semibold',
              trend === 'up' && 'text-brand-600',
              trend === 'down' && 'text-rose-600',
              trend === 'neutral' && 'text-dark-400'
            )}
          >
            {trend === 'up' && '↑ '}
            {trend === 'down' && '↓ '}
            {trendText}
          </span>
        </div>
      )}
    </div>
  );
};
