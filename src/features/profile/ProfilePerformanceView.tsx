import React from 'react';
import {
  User,
  Flame,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  TrendingUp,
  MapPin,
  GraduationCap,
  Shield,
  Layers,
  Target,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { StatCard } from '../../components/ui/StatCard';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { dataService } from '../../services/dataService';

interface ProfilePerformanceViewProps {
  profile?: UserProfile;
}

export const ProfilePerformanceView: React.FC<ProfilePerformanceViewProps> = ({
  profile: propProfile,
}) => {
  const profile = propProfile || dataService.getProfile();
  const subjects = dataService.getSubjects();

  const studyCadence = [
    { dayBn: 'শনিবার', hours: 4.5, completed: true },
    { dayBn: 'রবিবার', hours: 5.0, completed: true },
    { dayBn: 'সোমবার', hours: 3.5, completed: true },
    { dayBn: 'মঙ্গলবার', hours: 4.0, completed: true },
    { dayBn: 'বুধবার', hours: 5.5, completed: true },
    { dayBn: 'বৃহস্পতিবার', hours: 4.0, completed: true },
    { dayBn: 'শুক্রবার', hours: 6.0, completed: true },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* 1. Profile Header Card */}
      <div className="bg-white rounded-3xl border border-surface-200 p-6 sm:p-8 shadow-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-dark-900 text-white font-mono text-xl font-bold flex items-center justify-center border-4 border-brand-500 overflow-hidden shadow-md shrink-0">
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
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-dark-900">
                {profile.fullName}
              </h1>
              <Badge variant="brand" size="xs">
                {profile.role.toUpperCase()}
              </Badge>
            </div>
            <p className="text-xs text-dark-500 font-mono mt-0.5">
              {profile.targetBcsBatch}তম বিসিএস প্রার্থী • {profile.targetCadre}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-dark-400 mt-2">
              <span className="flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" /> {profile.university}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {profile.district}
              </span>
            </div>
          </div>
        </div>

        {/* Study Goal & Streak Box */}
        <div className="flex items-center gap-3 font-mono">
          <div className="p-3 bg-surface-50 rounded-2xl border border-surface-200 text-center min-w-[100px]">
            <span className="text-[10px] text-dark-400 uppercase">দৈনিক লক্ষ্য</span>
            <div className="text-xl font-extrabold text-brand-700 mt-0.5">
              {profile.dailyStudyGoalHours} ঘণ্টা
            </div>
          </div>
          <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-center min-w-[100px]">
            <span className="text-[10px] text-amber-800 uppercase">স্ট্রিক</span>
            <div className="text-xl font-extrabold text-amber-600 mt-0.5 flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              {profile.streakCount} দিন
            </div>
          </div>
        </div>
      </div>

      {/* 2. Longitudinal Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="BCS READINESS"
          value={`${profile.readinessScore}%`}
          trend="up"
          trendText="+৩% অগ্রগতি"
          variant="highlight"
        />
        <StatCard
          label="গড় নির্ভুলতা (ACCURACY)"
          value="৭৩.৫%"
          trend="up"
          trendText="মক সিমুলেশন"
        />
        <StatCard
          label="মেমোরি রিটেনশন (RETENTION)"
          value="৮৪%"
          subValue="SM-2"
          trend="neutral"
          trendText="স্মৃতি সুরক্ষা"
        />
        <StatCard
          label="সাপ্তাহিক অধ্যয়ন সময়"
          value="৩২.৫h"
          trend="up"
          trendText="লক্ষ্যমাত্রা অর্জিত"
        />
      </div>

      {/* 3. Subject Mastery & Performance Matrix */}
      <section className="bg-white rounded-2xl border border-surface-200 p-6 shadow-subtle space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-600" />
            <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
              SUBJECT MASTERY & ACCURACY MATRIX (বিষয়ভিত্তিক পারফরম্যান্স)
            </h2>
          </div>
          <span className="text-xs font-mono text-dark-400">
            ১০টি প্রিলিমিনারি বিষয়
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {subjects.map((sub) => (
            <div
              key={sub.code}
              className="p-4 bg-surface-50/60 rounded-xl border border-surface-200 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold bg-dark-900 text-white px-1.5 py-0.2 rounded">
                    {sub.totalMarks}M
                  </span>
                  <span className="font-bold text-dark-900 font-sans">{sub.nameBn}</span>
                </div>
                <span className="font-mono font-bold text-brand-700">
                  {sub.accuracyPercentage}% অ্যাকুরেসি
                </span>
              </div>

              <ProgressBar
                value={sub.masteryPercentage}
                size="sm"
                variant="brand"
                label="মাস্টারি"
                showPercentage={true}
              />
            </div>
          ))}
        </div>
      </section>

      {/* 4. Weekly Study Cadence & Cadre Goal Projections */}
      <section className="bg-white rounded-2xl border border-surface-200 p-6 shadow-subtle space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-dark-900" />
            <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
              WEEKLY STUDY CADENCE (সাপ্তাহিক অধ্যয়নের ধারাবাহিকতা)
            </h2>
          </div>
          <span className="text-xs font-mono text-brand-700 font-bold">
            ১০০% ধারাবাহিকতা
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center font-mono">
          {studyCadence.map((cad, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-surface-50 border border-surface-200 flex flex-col items-center justify-between min-h-[90px]"
            >
              <span className="text-[10px] text-dark-400 font-sans">{cad.dayBn}</span>
              <span className="text-sm font-extrabold text-dark-900 mt-1">
                {cad.hours}h
              </span>
              <span className="w-2 h-2 rounded-full bg-brand-500 mt-1" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
