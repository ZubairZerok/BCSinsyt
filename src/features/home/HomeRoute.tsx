import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeView } from './HomeView';
import { dataService } from '../../services/dataService';
import { UserProfile, DailyMissionItem, TestResult } from '../../types';
import { ActiveTab } from '../../components/layout/Navbar';

export const HomeRoute: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile>(() => dataService.getProfile());
  const [missions, setMissions] = useState<DailyMissionItem[]>(() => dataService.getDailyMission());
  const [recentTests] = useState<TestResult[]>(() => dataService.getRecentTestResults());

  const handleToggleMission = (id: string) => {
    const updated = dataService.toggleMissionItem(id);
    setMissions(updated);
    setProfile(dataService.getProfile());
  };

  const handleNavigate = (tab: ActiveTab, payload?: any) => {
    const routeMap: Record<ActiveTab, string> = {
      home: '/home',
      learn: '/learn',
      practice: '/practice',
      revision: '/revision',
      written: '/written',
      current_affairs: '/current-affairs',
      viva: '/viva',
      battles: '/battles',
      circulars: '/circulars',
      profile: '/profile',
      admin: '/admin',
    };
    navigate(routeMap[tab] || '/home');
  };

  return (
    <HomeView
      profile={profile}
      missions={missions}
      recentTests={recentTests}
      onToggleMission={handleToggleMission}
      onNavigate={handleNavigate}
    />
  );
};
