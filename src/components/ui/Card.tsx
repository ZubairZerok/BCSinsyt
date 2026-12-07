import React from 'react';
import { cn } from '../../lib/cn';

type Tone = 'glass' | 'strong' | 'lime' | 'ink' | 'plain';

const tones: Record<Tone, string> = {
  glass: 'glass',
  strong: 'glass-strong',
  lime: 'glass-lime',
  ink: 'glass-ink text-white',
  plain: 'bg-white border hairline',
};

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: Tone;
  pad?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  as?: 'div' | 'section' | 'article' | 'li';
}

const pads = { none: '', sm: 'p-4', md: 'p-4 sm:p-5', lg: 'p-5 sm:p-7' };

export function Card({ tone = 'glass', pad = 'md', interactive, as = 'div', className, ...rest }: CardProps) {
  const Comp = as as React.ElementType;
  return (
    <Comp
      className={cn(
        'rounded-3xl',
        tones[tone],
        pads[pad],
        interactive && 'cursor-pointer transition duration-200 hover:-translate-y-0.5 hover:shadow-glass-lg active:translate-y-0 active:scale-[0.995]',
        className
      )}
      {...rest}
    />
  );
}

export function SectionTitle({
  title,
  hint,
  action,
  className,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="text-[17px] font-bold sm:text-lg">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-ink-500">{hint}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
