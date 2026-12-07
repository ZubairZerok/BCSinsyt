import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ArrowRight,
  Sparkles,
  Flame,
  RotateCcw,
  Target,
  CheckCircle,
  AlertCircle,
  Landmark,
  Globe,
  Languages,
  Calculator,
  Brain,
  Atom,
  Cpu,
  Compass,
  ShieldCheck,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { Subject, SyllabusIntelligence } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { SyllabusIntelligenceCard } from './components/SyllabusIntelligenceCard';

export const LearnHome: React.FC = () => {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [intelligence, setIntelligence] = useState<SyllabusIntelligence | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      dataService.getSubjectsFromSupabase(),
      dataService.getSyllabusIntelligenceFromSupabase('GLOBAL'),
    ]).then(([subs, intel]) => {
      if (isMounted) {
        setSubjects(subs);
        setIntelligence(intel);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => { isMounted = false; };
  }, []);

  const getSubjectIcon = (iconName: string) => {
    switch (iconName) {
      case 'Landmark': return Landmark;
      case 'Globe': return Globe;
      case 'Languages': return Languages;
      case 'Calculator': return Calculator;
      case 'Brain': return Brain;
      case 'Atom': return Atom;
      case 'Cpu': return Cpu;
      case 'Compass': return Compass;
      case 'ShieldCheck': return ShieldCheck;
      default: return BookOpen;
    }
  };

  const totalSyllabusMarks = subjects.reduce((acc, s) => acc + s.totalMarks, 0);
  const avgCompletion = subjects.length > 0
    ? Math.round(subjects.reduce((acc, s) => acc + s.completionPercentage, 0) / subjects.length)
    : 0;

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-4">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin mx-auto" />
        <p className="text-xs font-mono text-dark-500">ডাটাবেজ থেকে বিসিএস সিলেবাস ও পাঠ্যক্রম লোড হচ্ছে...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* 1. Header & Hero Dashboard */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-mono font-bold bg-dark-900 text-brand-400 px-2 py-0.5 rounded uppercase tracking-wider">
              ACADEMIC OS • SUPABASE SYNCED
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">
              {subjects.length}টি বিষয় • {totalSyllabusMarks || 200} নম্বর সিলেবাস
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-dark-900 tracking-tight font-sans">
            বিসিএস প্রিলিমিনারি সিলেবাস ও লার্ন হাব
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            ইন্টারেক্টিভ ডিজিটাল পাঠ্যবই, হাই-হিল্ড টপিক বিশ্লেষণ ও রিয়েল-টাইম সিলেবাস মাস্টারি ইঞ্জিন।
          </p>
        </div>

        {/* Global Syllabus Coverage Summary Card */}
        <div className="p-4 bg-surface-50 rounded-2xl border border-surface-200 shadow-subtle min-w-[260px] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-dark-500">সিলেবাস কভারেজ:</span>
            <span className="font-bold text-dark-900">{avgCompletion}%</span>
          </div>
          <ProgressBar value={avgCompletion} variant="brand" size="md" showPercentage={false} />
          <p className="text-[10px] font-mono text-dark-400 text-right">
            লাইভ ডাটাবেজ ট্র্যাকিং সক্রিয়
          </p>
        </div>
      </div>

      {/* 2. Global Syllabus Intelligence Engine */}
      {intelligence && <SyllabusIntelligenceCard intelligence={intelligence} />}

      {/* 3. Subjects Directory */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-dark-900 font-sans">
              ১০টি বিষয়ের পূর্ণাঙ্গ পাঠ্যক্রম
            </h2>
            <p className="text-xs text-dark-500 font-mono">
              যেকোনো বিষয়ে ক্লিক করে অধ্যায়, টপিক ও বিস্তারিত পাঠ পড়ুন।
            </p>
          </div>
        </div>

        {subjects.length === 0 ? (
          <div className="p-12 text-center bg-surface-50 rounded-2xl border border-surface-200">
            <BookOpen className="w-8 h-8 text-dark-300 mx-auto mb-2" />
            <p className="text-xs text-dark-500 font-mono">কোনো বিষয় খুঁজে পাওয়া যায়নি।</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((subject) => {
              const Icon = getSubjectIcon(subject.iconName);
              return (
                <div
                  key={subject.id}
                  onClick={() => navigate(`/learn/${subject.code}`)}
                  className="p-5 rounded-2xl border border-surface-200 bg-white hover:border-brand-400 hover:shadow-card transition-all cursor-pointer flex flex-col justify-between space-y-4 group"
                >
                  {/* Subject Top Row */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-surface-100 group-hover:bg-brand-50 text-dark-700 group-hover:text-brand-700 flex items-center justify-center transition-colors">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold bg-dark-900 text-white px-2 py-0.2 rounded">
                              {subject.totalMarks} MARKS
                            </span>
                            <span className="text-[10px] font-mono text-dark-400 uppercase">
                              {subject.code}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-dark-900 group-hover:text-brand-900 transition-colors mt-0.5">
                            {subject.nameBn}
                          </h3>
                        </div>
                      </div>

                      {subject.unitsCount > 0 && (
                        <span className="text-[10px] font-mono font-bold text-dark-600 bg-surface-100 border border-surface-200 px-2 py-0.5 rounded-full shrink-0">
                          {subject.unitsCount} অধ্যায় • {subject.conceptsCount} পাঠ
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-mono text-dark-400">{subject.nameEn}</p>
                  </div>

                  {/* Progress Indicators */}
                  <div className="space-y-2 pt-2 border-t border-surface-100 text-xs font-mono">
                    <div className="flex items-center justify-between">
                      <span className="text-dark-500">কন্টেন্ট কভারেজ:</span>
                      <span className="font-bold text-dark-900">{subject.completionPercentage}%</span>
                    </div>
                    <ProgressBar value={subject.completionPercentage} variant="brand" size="sm" showPercentage={false} />
                  </div>

                  {/* Action CTA */}
                  <div className="pt-2 flex items-center justify-between text-xs font-bold text-brand-700 group-hover:text-brand-900 transition-colors">
                    <span>সিলেবাস ও পাঠসমূহ দেখুন</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
