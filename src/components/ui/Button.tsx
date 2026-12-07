import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'soft';
type Size = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const base =
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300/70 disabled:pointer-events-none disabled:opacity-45 active:scale-[0.97]';

const variants: Record<Variant, string> = {
  primary: 'bg-brand-400 text-ink-900 shadow-lime-sm hover:bg-brand-300 hover:shadow-lime',
  dark: 'bg-ink-900 text-white shadow-sm hover:bg-ink-800 [&_svg]:text-brand-300',
  secondary: 'glass text-ink-800 hover:bg-white/90',
  soft: 'bg-brand-100/80 text-brand-900 hover:bg-brand-200/80',
  ghost: 'text-ink-600 hover:bg-ink-900/5 hover:text-ink-900',
  outline: 'border border-ink-200 bg-white/60 text-ink-800 hover:border-ink-300 hover:bg-white',
  danger: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-100',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-[15px]',
  icon: 'h-11 w-11',
  'icon-sm': 'h-9 w-9',
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  block?: boolean;
}

export type ButtonProps = CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, iconRight, loading, block, className, children, disabled, type = 'button', ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], block && 'w-full', className)}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
      {!loading && iconRight}
    </button>
  );
});

export type ButtonLinkProps = CommonProps & LinkProps;

export function ButtonLink({ variant = 'primary', size = 'md', icon, iconRight, block, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={cn(base, variants[variant], sizes[size], block && 'w-full', className)} {...rest}>
      {icon}
      {children}
      {iconRight}
    </Link>
  );
}
