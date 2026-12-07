import React from 'react';
import {
  Search,
  Flame,
  Trophy,
  Bell,
  Command,
  UserCheck,
  Calendar,
} from 'lucide-react';
import { UserProfile } from '../../types';

interface HeaderProps {
  profile: UserProfile;
  onOpenCommandPalette: () => void;
  onToggleRole: () => void;
  onNavigateToProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  onOpenCommandPalette,
  onToggleRole,
  onNavigateToProfile,
}) => {
  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-surface-200 px-4 sm:px-6 h-16 flex items-center justify-between shadow-subtle">
      {/* Left: Mobile Title or Search Omnibar Trigger */}
      <div className="flex items-center gap-3 flex-1 max-w-lg">
        <button
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between px-3 py-2 bg-surface-100 hover:bg-surface-200/80 border border-surface-200 rounded-lg text-xs text-dark-500 transition-colors group"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-dark-400 group-hover:text-dark-900" />
            <span className="font-sans font-medium text-dark-600">
              অনুসন্ধান বা কমান্ড লিখুন (যেমন: সংবিধান ২৭ অনুচ্ছেদ, দুর্বল টপিক)...
            </span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-white text-dark-500 rounded border border-surface-200">
            <Command className="w-2.5 h-2.5" /> K
          </kbd>
        </button>
      </div>

      {/* Right: Metrics, Countdown, Role Switch & Avatar */}
      <div className="flex items-center gap-2 sm:gap-4 ml-3">
        {/* Countdown Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-surface-100 rounded-lg border border-surface-200 text-xs font-mono">
          <Calendar className="w-3.5 h-3.5 text-brand-600" />
          <span className="text-dark-600">৪৭তম প্রিলি:</span>
          <span className="font-bold text-dark-900">৯৮ দিন</span>
        </div>

        {/* Streak Counter */}
        <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-900 rounded-lg border border-amber-200 text-xs font-mono font-bold">
          <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>{profile.streakCount} দিন</span>
        </div>

        {/* ELO Rating */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-brand-50 text-brand-900 rounded-lg border border-brand-200 text-xs font-mono font-bold">
          <Trophy className="w-3.5 h-3.5 text-brand-600" />
          <span>ELO {profile.eloRating}</span>
        </div>

        {/* Role Switcher Toggle */}
        <button
          onClick={onToggleRole}
          title="Toggle Candidate / Admin Mode"
          className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono bg-surface-100 hover:bg-surface-200 text-dark-700 rounded border border-surface-200 transition-colors"
        >
          <UserCheck className="w-3 h-3 text-dark-500" />
          <span className="uppercase">{profile.role}</span>
        </button>

        {/* User Avatar */}
        <button
          onClick={onNavigateToProfile}
          className="relative flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-brand-500 transition-all"
        >
          <div className="w-8 h-8 rounded-full bg-dark-900 text-white font-mono text-xs font-bold flex items-center justify-center border-2 border-brand-500 overflow-hidden">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              'TI'
            )}
          </div>
        </button>
      </div>
    </header>
  );
};
