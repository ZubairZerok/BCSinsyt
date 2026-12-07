import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Navbar } from './Navbar';
import { CommandPalette } from './CommandPalette';
import { OnboardingModal } from '../../features/auth/OnboardingModal';
import { dataService } from '../../services/dataService';
import { UserProfile } from '../../types';

export const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [profile, setProfile] = useState<UserProfile>(() => dataService.getProfile());
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  const handleToggleRole = () => {
    const nextRole = profile.role === 'candidate' ? 'admin' : 'candidate';
    const updated = dataService.updateProfile({ role: nextRole });
    setProfile(updated);
  };

  const handleCompleteOnboarding = (updates: Partial<UserProfile>) => {
    const updated = dataService.updateProfile(updates);
    setProfile(updated);
    setIsOnboardingOpen(false);
  };

  const revisionDueCount = dataService.getFlashcards().filter((c) => c.isDue).length;

  return (
    <div className="min-h-screen bg-white text-dark-900 flex font-sans antialiased selection:bg-brand-100">
      {/* Desktop Sidebar Rail */}
      <Sidebar
        revisionDueCount={revisionDueCount}
        isAdmin={profile.role === 'admin'}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
        {/* Global Header */}
        <Header
          profile={profile}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onToggleRole={handleToggleRole}
          onNavigateToProfile={() => navigate('/profile')}
        />

        {/* Nested Route Content */}
        <main className="flex-1">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <Navbar
        revisionDueCount={revisionDueCount}
      />

      {/* Omnibar Global Command Palette */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />

      {/* Initial Onboarding Modal */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onComplete={handleCompleteOnboarding}
      />
    </div>
  );
};
