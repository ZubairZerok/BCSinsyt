import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

export type ToastTone = 'success' | 'info' | 'warn' | 'error';
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

let seq = 0;
const listeners = new Set<(t: ToastItem) => void>();

export function toast(message: string, tone: ToastTone = 'success') {
  const item = { id: ++seq, message, tone };
  listeners.forEach((l) => l(item));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const add = (t: ToastItem) => {
      setItems((prev) => [...prev.slice(-2), t]);
      window.setTimeout(() => setItems((prev) => prev.filter((p) => p.id !== t.id)), 3200);
    };
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex flex-col items-center gap-2 px-4"
      style={{ paddingTop: 'calc(var(--safe-top) + 12px)' }}
    >
      {items.map((t) => {
        const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'warn' ? AlertTriangle : t.tone === 'error' ? XCircle : Info;
        return (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className="glass-strong pointer-events-auto flex max-w-md animate-rise-in items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-ink-800"
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0',
                t.tone === 'success' && 'text-brand-600',
                t.tone === 'warn' && 'text-amber-500',
                t.tone === 'info' && 'text-sky-500',
                t.tone === 'error' && 'text-rose-500'
              )}
            />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>,
    document.body
  );
}
