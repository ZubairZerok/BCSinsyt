import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  BookOpen,
  CheckSquare,
  RotateCcw,
  User,
  Zap,
  PenTool,
  Newspaper,
  Mic2,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';

export type ActiveTab =
  | 'home'
  | 'learn'
  | 'practice'
  | 'revision'
  | 'written'
  | 'current_affairs'
  | 'viva'
  | 'battles'
  | 'circulars'
  | 'profile'
  | 'admin';

interface NavbarProps {
  revisionDueCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  revisionDueCount = 5,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  const isTabActive = (route: string) => {
    if (route === '/home') {
      return currentPath === '/' || currentPath === '/home';
    }
    return currentPath.startsWith(route);
  };

  const navItems = [
    { route: '/home', labelBn: 'হোম', icon: Compass },
    { route: '/learn', labelBn: 'সিলেবাস', icon: BookOpen },
    { route: '/practice', labelBn: 'অনুশীলন', icon: CheckSquare },
    {
      route: '/revision',
      labelBn: 'রিভিশন',
      icon: RotateCcw,
      badge: revisionDueCount > 0 ? revisionDueCount : undefined,
    },
    { route: '/profile', labelBn: 'প্রোফাইল', icon: User },
  ];

  const quickLaunchItems = [
    {
      labelBn: 'কুইক ৫-মিনিট প্র্যাকটিস স্প্রিন্ট',
      icon: Zap,
      action: () => navigate('/practice'),
    },
    {
      labelBn: 'আজকের মেমোরি রিভিশন ফ্ল্যাশকার্ড',
      icon: RotateCcw,
      action: () => navigate('/revision'),
    },
    {
      labelBn: 'লিখিত প্রশ্ন ও মডেল উত্তর স্টুডিও',
      icon: PenTool,
      action: () => navigate('/written'),
    },
    {
      labelBn: 'কারেন্ট অ্যাফেয়ার্স দৈনিক ক্যাপসুল',
      icon: Newspaper,
      action: () => navigate('/current-affairs'),
    },
    {
      labelBn: 'এআই মক ভাইভা স্পিচ সেশন',
      icon: Mic2,
      action: () => navigate('/viva'),
    },
  ];

  return (
    <>
      {/* Mobile Quick Action Floating Drawer */}
      {isQuickActionOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-dark-900/60 backdrop-blur-sm animate-fade-in">
          <div
            className="fixed inset-0"
            onClick={() => setIsQuickActionOpen(false)}
          />
          <div className="relative bg-white rounded-t-3xl border-t border-surface-200 p-6 space-y-4 shadow-2xl z-10 animate-slide-up pb-8">
            <div className="flex items-center justify-between pb-3 border-b border-surface-200">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-500" />
                <span className="text-xs font-mono font-bold text-dark-900 uppercase">
                  QUICK LAUNCHER (দ্রুত শুরু করুন)
                </span>
              </div>
              <button
                onClick={() => setIsQuickActionOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-100 flex items-center justify-center text-dark-500 hover:text-dark-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {quickLaunchItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setIsQuickActionOpen(false);
                      item.action();
                    }}
                    className="w-full p-3.5 rounded-xl border border-surface-200 bg-surface-50 hover:bg-brand-50 hover:border-brand-300 flex items-center gap-3 text-left transition-all group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-dark-900 text-brand-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-dark-900 group-hover:text-dark-900 font-sans">
                      {item.labelBn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-surface-200 shadow-xl px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)]">
        <div className="flex items-center justify-around h-16 max-w-md mx-auto relative">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isTabActive(item.route);
            return (
              <button
                key={item.route}
                onClick={() => navigate(item.route)}
                className={clsx(
                  'relative flex flex-col items-center justify-center w-14 h-12 rounded-xl transition-all duration-150 active:scale-95 touch-manipulation',
                  active
                    ? 'text-dark-900 font-bold'
                    : 'text-dark-400 hover:text-dark-700 font-medium'
                )}
              >
                <div className="relative">
                  <Icon
                    className={clsx(
                      'w-5 h-5 transition-transform',
                      active && 'scale-110 text-dark-900 stroke-[2.5]'
                    )}
                  />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 bg-brand-500 text-dark-900 font-mono text-[10px] font-extrabold px-1.5 py-0.2 rounded-full border border-white shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] mt-1 tracking-tight font-sans">
                  {item.labelBn}
                </span>
                {active && (
                  <div className="absolute -bottom-1 w-5 h-0.5 bg-brand-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
