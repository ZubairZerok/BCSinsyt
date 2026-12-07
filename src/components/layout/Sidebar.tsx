import React from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Compass,
  BookOpen,
  CheckSquare,
  RotateCcw,
  PenTool,
  Newspaper,
  Mic2,
  Swords,
  Briefcase,
  User,
  Shield,
  Layers,
} from 'lucide-react';
import { clsx } from 'clsx';

interface SidebarProps {
  revisionDueCount?: number;
  isAdmin?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  revisionDueCount = 5,
  isAdmin = false,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const isTabActive = (route: string) => {
    if (route === '/home') {
      return currentPath === '/' || currentPath === '/home';
    }
    return currentPath.startsWith(route);
  };

  const primaryNavItems = [
    { route: '/home', labelBn: 'কমান্ড সেন্টার (Home)', labelEn: 'Command Center', icon: Compass },
    { route: '/learn', labelBn: 'সিলেবাস ও লার্ন', labelEn: 'Academic OS', icon: BookOpen },
    { route: '/practice', labelBn: 'অনুশীলন ও মক টেস্ট', labelEn: 'Practice Engine', icon: CheckSquare },
    {
      route: '/revision',
      labelBn: 'স্পেসড রিভিশন',
      labelEn: 'Spaced Revision',
      icon: RotateCcw,
      badge: revisionDueCount > 0 ? `${revisionDueCount} Due` : undefined,
    },
  ];

  const secondaryNavItems = [
    { route: '/written', labelBn: 'লিখিত প্রস্তুতি স্টুডিও', labelEn: 'Written Studio', icon: PenTool },
    { route: '/current-affairs', labelBn: 'কারেন্ট অ্যাফেয়ার্স', labelEn: 'Current Affairs', icon: Newspaper },
    { route: '/viva', labelBn: 'ভাইভা সিমুলেটর', labelEn: 'Viva Studio', icon: Mic2 },
    { route: '/battles', labelBn: 'লাইভ কুইজ ব্যাটেল', labelEn: 'Live Quiz Arena', icon: Swords },
    { route: '/circulars', labelBn: 'সার্কুলার ও সুযোগ', labelEn: 'Circular Engine', icon: Briefcase },
    { route: '/profile', labelBn: 'পারফরম্যান্স ও প্রোফাইল', labelEn: 'Performance & Profile', icon: User },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-white border-r border-surface-200 sticky top-0 shrink-0 select-none z-30">
      {/* Brand Header */}
      <Link to="/home" className="flex items-center gap-3 px-6 h-16 border-b border-surface-200 bg-surface-50/40 hover:bg-surface-100/60 transition-colors">
        <div className="w-8 h-8 rounded-lg bg-dark-900 flex items-center justify-center text-brand-500 shadow-sm">
          <Layers className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold tracking-tight text-dark-900 text-base font-mono">
              BCS<span className="text-brand-600">insyt</span>
            </span>
            <span className="text-[9px] font-mono font-bold bg-dark-900 text-brand-400 px-1 py-0.2 rounded">
              PRO
            </span>
          </div>
          <p className="text-[10px] text-dark-400 font-mono tracking-wider">
            PREPARATION OS
          </p>
        </div>
      </Link>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Core Loop */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between text-[11px] font-mono font-semibold text-dark-400 uppercase tracking-wider">
            <span>CORE LOOP</span>
            <span className="text-[9px] text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded font-mono">
              DAILY
            </span>
          </div>
          <div className="space-y-1">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const active = isTabActive(item.route);
              return (
                <button
                  key={item.route}
                  onClick={() => navigate(item.route)}
                  className={clsx(
                    'w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-150 group',
                    active
                      ? 'bg-dark-900 text-white font-semibold shadow-sm'
                      : 'text-dark-700 hover:bg-surface-100 hover:text-dark-900'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={clsx(
                        'w-4 h-4 shrink-0 transition-colors',
                        active
                          ? 'text-brand-400 stroke-[2.5]'
                          : 'text-dark-400 group-hover:text-dark-900'
                      )}
                    />
                    <span className="tracking-tight text-xs font-medium">
                      {item.labelBn}
                    </span>
                  </div>
                  {item.badge && (
                    <span
                      className={clsx(
                        'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full',
                        active
                          ? 'bg-brand-500 text-dark-900'
                          : 'bg-brand-100 text-brand-900'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Specialized Modules */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-mono font-semibold text-dark-400 uppercase tracking-wider">
            SPECIALIZED SUITE
          </div>
          <div className="space-y-1">
            {secondaryNavItems.map((item) => {
              const Icon = item.icon;
              const active = isTabActive(item.route);
              return (
                <button
                  key={item.route}
                  onClick={() => navigate(item.route)}
                  className={clsx(
                    'w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-150 group',
                    active
                      ? 'bg-dark-900 text-white font-semibold shadow-sm'
                      : 'text-dark-700 hover:bg-surface-100 hover:text-dark-900'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={clsx(
                        'w-4 h-4 shrink-0 transition-colors',
                        active
                          ? 'text-brand-400 stroke-[2.5]'
                          : 'text-dark-400 group-hover:text-dark-900'
                      )}
                    />
                    <span className="tracking-tight text-xs font-medium">
                      {item.labelBn}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Administration CMS */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-mono font-semibold text-dark-400 uppercase tracking-wider">
            GOVERNANCE
          </div>
          <button
            onClick={() => navigate('/admin')}
            className={clsx(
              'w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-150 group',
              isTabActive('/admin')
                ? 'bg-dark-900 text-white font-semibold shadow-sm'
                : 'text-dark-700 hover:bg-surface-100 hover:text-dark-900'
            )}
          >
            <div className="flex items-center gap-2.5">
              <Shield
                className={clsx(
                  'w-4 h-4 shrink-0',
                  isTabActive('/admin')
                    ? 'text-brand-400 stroke-[2.5]'
                    : 'text-dark-400 group-hover:text-dark-900'
                )}
              />
              <span className="tracking-tight text-xs font-medium">
                অ্যাডমিন CMS ও গভর্নেন্স
              </span>
            </div>
            <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-surface-200 text-dark-600">
              CMS
            </span>
          </button>
        </div>
      </div>

      {/* System Status Footer */}
      <div className="p-3 border-t border-surface-200 bg-surface-50/50 text-[11px] font-mono text-dark-500 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
          <span>SUPABASE SYNCED</span>
        </div>
        <span className="text-dark-400">v2.5.0</span>
      </div>
    </aside>
  );
};
