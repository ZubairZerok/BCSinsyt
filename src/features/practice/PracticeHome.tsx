import React, { useState, useEffect } from 'react';
import {
  Zap,
  BookOpen,
  Target,
  History,
  Shuffle,
  Timer,
  FileCheck2,
  Swords,
  Play,
  Filter,
  Search,
  CheckCircle,
} from 'lucide-react';
import { TestMode, Question } from '../../types';
import { dataService } from '../../services/dataService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

interface PracticeHomeProps {
  initialMode?: TestMode;
  initialSubjectCode?: string;
  onLaunchTest: (config: {
    title: string;
    mode: TestMode;
    questions: Question[];
    durationMinutes: number;
  }) => void;
}

export const PracticeHome: React.FC<PracticeHomeProps> = ({
  initialMode,
  initialSubjectCode,
  onLaunchTest,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>(
    initialSubjectCode || 'ALL'
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    'all' | 'easy' | 'medium' | 'hard'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cloudQuestionCount, setCloudQuestionCount] = useState(0);

  // Merge Supabase questions into local store on mount (non-blocking)
  useEffect(() => {
    dataService.getQuestionsFromSupabase({ limit: 500 }).then((cloudQs) => {
      if (cloudQs.length > 0) {
        setCloudQuestionCount(cloudQs.length);
        // Merge into localStorage question bank (dedup by id)
        const localQs = dataService.getQuestions();
        const existingIds = new Set(localQs.map((q) => q.id));
        const newQs = cloudQs.filter((q) => !existingIds.has(q.id));
        if (newQs.length > 0) {
          const merged = [...newQs, ...localQs];
          (dataService as any).setLocal?.('bcsinsyt_questions', merged);
        }
      }
    }).catch(() => {/* silent fail — mock data already loaded */});
  }, []);

  const subjects = dataService.getSubjects();

  const practiceModes = [
    {
      id: 'quick' as TestMode,
      titleBn: 'কুইক প্র্যাকটিস (Quick Drill)',
      descBn: 'দ্রুত ৫-১০টি গুরুত্বপূর্ণ প্রশ্নের তাত্ক্ষণিক অনুশীলন।',
      qCount: 10,
      duration: 8,
      icon: Zap,
      badge: '5-10 MINS',
    },
    {
      id: 'weakness' as TestMode,
      titleBn: 'দুর্বল টপিক রিকভারি (Weakness Drill)',
      descBn: 'আগের ভুল প্রশ্ন ও কম নির্ভুলতার টপিকভিত্তিক স্পেশাল টেস্ট।',
      qCount: 15,
      duration: 12,
      icon: Target,
      badge: 'RECOMMENDED',
      highlight: true,
    },
    {
      id: 'pyq' as TestMode,
      titleBn: 'বিগত বিসিএস প্রশ্ন (PYQ Engine)',
      descBn: '৩৫তম থেকে ৪৫তম বিসিএস প্রিলিমিনারির হুবহু প্রশ্নমালা।',
      qCount: 20,
      duration: 15,
      icon: History,
      badge: '35TH - 45TH BCS',
    },
    {
      id: 'topic' as TestMode,
      titleBn: 'সিলেবাস বিষয়ভিত্তিক টেস্ট (Topic Wise)',
      descBn: 'নির্দিষ্ট বিষয় যেমন বাংলাদেশ বা আন্তর্জাতিক এর ওপর স্পেসিফিক টেস্ট।',
      qCount: 25,
      duration: 20,
      icon: BookOpen,
      badge: 'SYLLABUS FOCUSED',
    },
    {
      id: 'mixed' as TestMode,
      titleBn: 'মিক্সড মাল্টি-সাবজেক্ট টেস্ট',
      descBn: 'সবগুলো ১০টি বিষয় থেকে র‍্যান্ডমাইজড সমন্বিত প্রশ্নমালা।',
      qCount: 30,
      duration: 25,
      icon: Shuffle,
      badge: 'MIXED DOMAINS',
    },
    {
      id: 'timed' as TestMode,
      titleBn: 'টাইমড স্পিড স্প্রিন্ট (Speed Sprint)',
      descBn: 'প্রতি প্রশ্নে মাত্র ৩০ সেকেন্ড সময় বরাদ্দযুক্ত কঠোর পরীক্ষা।',
      qCount: 20,
      duration: 10,
      icon: Timer,
      badge: 'STRICT TIMING',
    },
    {
      id: 'full_mock' as TestMode,
      titleBn: 'পূর্ণাঙ্গ প্রিলিমিনারি সিমুলেশন (Full Mock)',
      descBn: 'বিসিএস পরীক্ষার অবিকল ২০০ নম্বরের ২ ঘণ্টার মেগা সিমুলেশন।',
      qCount: 40,
      duration: 35,
      icon: FileCheck2,
      badge: '200 MARKS BPSC',
    },
    {
      id: 'live_battle' as TestMode,
      titleBn: 'লাইভ ১v১ কুইজ ব্যাটেল (Realtime Arena)',
      descBn: 'অন্যান্য পরীক্ষার্থীদের সাথে রিয়েলটাইম মুখোমুখি প্রতিযোগিতা।',
      qCount: 10,
      duration: 5,
      icon: Swords,
      badge: 'LIVE ELO BATTLE',
    },
  ];

  const handleStartMode = (modeItem: (typeof practiceModes)[0]) => {
    let questions = dataService.getQuestions({
      subjectCode: selectedSubject !== 'ALL' ? selectedSubject : undefined,
      isPyqOnly: modeItem.id === 'pyq',
      difficulty: selectedDifficulty !== 'all' ? selectedDifficulty : undefined,
      limit: modeItem.qCount,
    });

    if (questions.length === 0) {
      questions = dataService.getQuestions({ limit: modeItem.qCount });
    }

    onLaunchTest({
      title: `${modeItem.titleBn} ${selectedSubject !== 'ALL' ? `(${selectedSubject})` : ''}`,
      mode: modeItem.id,
      questions,
      durationMinutes: modeItem.duration,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="pb-6 border-b border-surface-200">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
            PRECISION PRACTICE ENGINE
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
          <span className="text-xs font-mono text-dark-600 font-bold">৮টি মোড</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
          বিসিএস অনুশীলন ও পরীক্ষা ইঞ্জিন
        </h1>
        <p className="text-xs sm:text-sm text-dark-500 mt-1">
          স্ট্যান্ডার্ড ০.৫০ নেগেটিভ মার্কিং সহ রিয়েলটাইম বিসিএস সিমুলেশন এবং তাৎক্ষণিক ডায়াগনস্টিকস।
        </p>
        {cloudQuestionCount > 0 && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            ☁ {cloudQuestionCount} টি প্রশ্ন ডেটাবেজ থেকে লোড হয়েছে
          </div>
        )}
      </div>

      {/* Subject Filter Pills */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-mono text-dark-500">
          <span>বিষয়ভিত্তিক ফিল্টার:</span>
          {selectedSubject !== 'ALL' && (
            <button
              onClick={() => setSelectedSubject('ALL')}
              className="text-brand-700 font-bold hover:underline"
            >
              সব দেখান (Clear Filter)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedSubject('ALL')}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium shrink-0 transition-all ${
              selectedSubject === 'ALL'
                ? 'bg-dark-900 text-white font-bold border-dark-900 shadow-sm'
                : 'bg-surface-100 text-dark-700 border-surface-200 hover:bg-surface-200'
            }`}
          >
            সব বিষয় (All Subjects)
          </button>
          {subjects.map((sub) => (
            <button
              key={sub.code}
              onClick={() => setSelectedSubject(sub.code)}
              className={`px-3 py-1.5 rounded-lg border text-xs shrink-0 font-medium transition-all ${
                selectedSubject === sub.code
                  ? 'bg-dark-900 text-white font-bold border-dark-900 shadow-sm'
                  : 'bg-white text-dark-800 border-surface-200 hover:border-surface-300'
              }`}
            >
              {sub.nameBn}
            </button>
          ))}
        </div>
      </div>

      {/* 8 Modes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {practiceModes.map((mode) => {
          const Icon = mode.icon;
          return (
            <div
              key={mode.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 shadow-subtle ${
                mode.highlight
                  ? 'bg-brand-50/40 border-brand-300 hover:border-brand-400'
                  : 'bg-white border-surface-200 hover:border-surface-300 hover:shadow-card'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold bg-dark-900 text-white px-2 py-0.5 rounded">
                    {mode.badge}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-mono text-dark-500">
                    <span>{mode.qCount}টি প্রশ্ন</span>
                    <span>•</span>
                    <span>{mode.duration} মিনিট</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 mt-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      mode.highlight
                        ? 'bg-brand-500 text-dark-900 shadow-sm'
                        : 'bg-surface-100 text-dark-800'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-dark-900">{mode.titleBn}</h3>
                    <p className="text-xs text-dark-500 mt-1 leading-relaxed">
                      {mode.descBn}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-surface-100 flex items-center justify-between">
                <span className="text-[11px] font-mono text-dark-400">
                  নেগেটিভ মার্কিং: -০.৫০
                </span>
                <Button
                  size="sm"
                  variant={mode.highlight ? 'primary' : 'secondary'}
                  onClick={() => handleStartMode(mode)}
                  icon={<Play className="w-3.5 h-3.5" />}
                >
                  পরীক্ষা শুরু করুন
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
