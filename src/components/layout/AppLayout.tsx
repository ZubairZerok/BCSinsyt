import React, { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Ellipsis, Flame, Search } from 'lucide-react';
import { cn } from '../../lib/cn';
import { bn } from '../../lib/bn';
import { logActivity, useStore } from '../../lib/store';
import { computeStreak, levelFromXp } from '../../services/stats';
import { ALL_NAV, BOTTOM_NAV, NAV_GROUPS, isActivePath } from './nav';
import { Sheet } from '../ui/Sheet';
import { Kbd, Skeleton } from '../ui/Misc';
import { CommandPalette } from './CommandPalette';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5 rounded-xl" aria-label="BCSinsyt হোম">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-[11px] bg-ink-900 shadow-lime-sm transition group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
          <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#A3E635" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[19px] font-extrabold tracking-tight text-ink-900">
          BCS<span className="text-brand-600">insyt</span>
        </span>
      )}
    </Link>
  );
}

function useStreak() {
  const activity = useStore((s) => s.activity);
  return computeStreak(activity);
}

function StreakChip({ className }: { className?: string }) {
  const { current, activeToday } = useStreak();
  return (
    <Link
      to="/profile"
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold transition',
        activeToday ? 'bg-brand-100 text-brand-900 ring-1 ring-brand-300/70' : 'bg-ink-900/[0.05] text-ink-600',
        className
      )}
      aria-label={`ধারাবাহিকতা ${bn(current)} দিন`}
      title="টানা পড়াশোনার দিন"
    >
      <Flame className={cn('h-4 w-4', activeToday ? 'text-brand-600' : 'text-ink-400')} />
      <span className="num">{bn(current)}</span>
    </Link>
  );
}

function SidebarProfile() {
  const profile = useStore((s) => s.profile);
  const { level, into, need } = levelFromXp(profile.xp);
  const initial = (profile.name || 'শি').trim().charAt(0);
  return (
    <Link to="/profile" className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-white/70">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-300 to-brand-500 text-[15px] font-bold text-ink-900">
        {initial}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{profile.name || 'শিক্ষার্থী'}</span>
        <span className="mt-1 flex items-center gap-2">
          <span className="text-[11.5px] font-semibold text-ink-500">লেভেল {bn(level)}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-900/[0.07]">
            <span className="block h-full rounded-full bg-brand-500" style={{ width: `${(into / need) * 100}%` }} />
          </span>
        </span>
      </span>
    </Link>
  );
}

function Sidebar({ onSearch }: { onSearch: () => void }) {
  const { pathname } = useLocation();
  const navRef = React.useRef<HTMLElement>(null);
  // On short laptop screens the menu scrolls; keep the current page visible.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
  }, [pathname]);
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col p-3 lg:flex">
      <div className="glass flex h-full flex-col rounded-[28px] p-3">
        <div className="flex items-center justify-between px-2 pb-2.5 pt-1">
          <Logo />
          <StreakChip />
        </div>
        <button
          onClick={onSearch}
          className="mb-2.5 flex h-10 items-center gap-2 rounded-xl border border-ink-200/70 bg-white/70 px-3 text-[13.5px] text-ink-500 transition hover:border-ink-300 hover:text-ink-800"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 text-left">খুঁজুন…</span>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </button>
        <nav ref={navRef} className="no-scrollbar -mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1" aria-label="প্রধান মেনু">
          {NAV_GROUPS.map((g) => (
            <div key={g.title}>
              <div className="eyebrow mb-0.5 px-3 text-[11px]">{g.title}</div>
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActivePath(pathname, item.to);
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={cn(
                          'group flex h-9 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition',
                          active ? 'bg-ink-900 text-white shadow-sm' : 'text-ink-600 hover:bg-white/80 hover:text-ink-900'
                        )}
                      >
                        <Icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-brand-300' : 'text-ink-400 group-hover:text-ink-700')} />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-2 border-t pt-2 hairline">
          <SidebarProfile />
        </div>
      </div>
    </aside>
  );
}

function TopBar({ onSearch }: { onSearch: () => void }) {
  const { pathname } = useLocation();
  const current = ALL_NAV.find((n) => isActivePath(pathname, n.to));
  return (
    <header className="pt-safe sticky top-0 z-40 lg:hidden">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 border-b bg-white/70 px-4 backdrop-blur-xl hairline sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo compact />
          <span className="truncate text-[16px] font-bold">{current && current.to !== '/' ? current.label : <>BCS<span className="text-brand-600">insyt</span></>}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onSearch}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-600 transition hover:bg-ink-900/5"
            aria-label="খুঁজুন"
          >
            <Search className="h-[19px] w-[19px]" />
          </button>
          <StreakChip />
        </div>
      </div>
    </header>
  );
}

function BottomNav({ onMore, moreActive }: { onMore: () => void; moreActive: boolean }) {
  const { pathname } = useLocation();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden"
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 10px)' }}
      aria-label="প্রধান নেভিগেশন"
    >
      <div className="glass-strong mx-auto flex max-w-md items-stretch justify-between rounded-[26px] p-1.5">
        {BOTTOM_NAV.map((item) => {
          const active = isActivePath(pathname, item.to);
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 text-[11px] font-semibold transition active:scale-95',
                active ? 'bg-ink-900 text-white' : 'text-ink-500'
              )}
            >
              <Icon className={cn('h-[21px] w-[21px]', active && 'text-brand-300')} strokeWidth={active ? 2.4 : 2} />
              <span className="truncate">{item.short ?? item.label}</span>
            </NavLink>
          );
        })}
        <button
          onClick={onMore}
          className={cn(
            'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 text-[11px] font-semibold transition active:scale-95',
            moreActive ? 'bg-ink-900 text-white' : 'text-ink-500'
          )}
          aria-label="আরও মেনু"
        >
          <Ellipsis className={cn('h-[21px] w-[21px]', moreActive && 'text-brand-300')} />
          <span>আরও</span>
        </button>
      </div>
    </nav>
  );
}

function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pathname } = useLocation();
  return (
    <Sheet open={open} onClose={onClose} title="সব ফিচার" size="lg">
      <div className="space-y-5 pt-1">
        {NAV_GROUPS.slice(1).map((g) => (
          <div key={g.title}>
            <div className="eyebrow mb-2">{g.title}</div>
            <div className="grid grid-cols-2 gap-2.5">
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(pathname, item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={cn(
                      'flex min-h-[92px] flex-col justify-between rounded-2xl border p-3.5 transition active:scale-[0.98]',
                      active ? 'border-ink-900 bg-ink-900 text-white' : 'border-white bg-white/80 shadow-glass hover:bg-white'
                    )}
                  >
                    <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', active ? 'bg-white/10 text-brand-300' : 'bg-brand-100 text-brand-700')}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span>
                      <span className="block text-[14px] font-bold leading-tight">{item.label}</span>
                      <span className={cn('mt-0.5 block text-[11.5px] leading-snug', active ? 'text-white/70' : 'text-ink-500')}>{item.description}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function Ambient() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-white">
      <div className="absolute -left-24 -top-32 h-[420px] w-[420px] animate-float rounded-full bg-brand-200/60 blur-[90px]" />
      <div className="absolute -right-24 top-1/4 h-[380px] w-[380px] animate-float rounded-full bg-emerald-100/80 blur-[90px] [animation-delay:-5s]" />
      <div className="absolute -bottom-40 left-1/3 h-[420px] w-[420px] animate-float rounded-full bg-lime-100/90 blur-[100px] [animation-delay:-9s]" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(rgba(12,20,16,0.07) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'linear-gradient(to bottom, black, transparent 70%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 70%)',
        }}
      />
    </div>
  );
}

export function PageFallback() {
  return (
    <div className="space-y-4 pt-2" aria-busy="true" aria-label="লোড হচ্ছে">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

/**
 * Counts real study time: one minute is logged for every minute the tab is
 * visible and the learner interacted (tap, key, scroll) during that minute.
 * An idle open tab adds nothing.
 */
function useActiveTimeTracker() {
  useEffect(() => {
    let lastInput = Date.now();
    const mark = () => {
      lastInput = Date.now();
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'];
    events.forEach((e) => window.addEventListener(e, mark, { passive: true, capture: true }));
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastInput < 60_000) logActivity({ minutes: 1 });
    }, 60_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, mark, { capture: true }));
      window.clearInterval(t);
    };
  }, []);
}

function useReduceMotionClass() {
  const reduce = useStore((s) => s.settings.reduceMotion);
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduce);
  }, [reduce]);
}

export function AppLayout() {
  const { pathname } = useLocation();
  useActiveTimeTracker();
  useReduceMotionClass();
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const focusMode = pathname.startsWith('/practice/exam') || pathname.startsWith('/battles/play');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === '/' && !typing && !focusMode) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  const moreActive = !BOTTOM_NAV.some((n) => isActivePath(pathname, n.to));

  return (
    <div className="relative min-h-[100dvh]">
      <Ambient />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:shadow-glass">
        মূল কনটেন্টে যান
      </a>
      {!focusMode && <Sidebar onSearch={() => setSearchOpen(true)} />}
      <div className={cn(!focusMode && 'lg:pl-[264px]')}>
        {!focusMode && <TopBar onSearch={() => setSearchOpen(true)} />}
        <main
          id="main"
          className={cn('mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10', focusMode ? 'py-0' : 'pb-[calc(var(--safe-bottom)+104px)] pt-4 sm:pt-6 lg:pb-12 lg:pt-8')}
        >
          <Suspense fallback={<PageFallback />}>
            <div key={pathname.split('/').slice(0, 3).join('/')} className="animate-fade-in">
              <Outlet />
            </div>
          </Suspense>
        </main>
      </div>
      {!focusMode && <BottomNav onMore={() => setMoreOpen(true)} moreActive={moreActive} />}
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
