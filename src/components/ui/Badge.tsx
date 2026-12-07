import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'brand' | 'dark' | 'neutral' | 'warning' | 'danger' | 'purple' | 'blue';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'brand',
  size = 'sm',
  className,
  dot = false,
}) => {
  const baseStyles =
    'inline-flex items-center font-mono font-medium rounded border uppercase tracking-wider select-none';

  const variants = {
    brand: 'bg-brand-50 text-brand-900 border-brand-200',
    dark: 'bg-dark-900 text-white border-dark-800',
    neutral: 'bg-surface-100 text-dark-700 border-surface-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
    purple: 'bg-purple-50 text-purple-800 border-purple-200',
    blue: 'bg-sky-50 text-sky-800 border-sky-200',
  };

  const sizes = {
    xs: 'text-[10px] px-1.5 py-0.5 gap-1',
    sm: 'text-xs px-2 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  const dotColors = {
    brand: 'bg-brand-500',
    dark: 'bg-white',
    neutral: 'bg-dark-400',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    purple: 'bg-purple-500',
    blue: 'bg-sky-500',
  };

  return (
    <span className={twMerge(clsx(baseStyles, variants[variant], sizes[size], className))}>
      {dot && <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', dotColors[variant])} />}
      {children}
    </span>
  );
};
