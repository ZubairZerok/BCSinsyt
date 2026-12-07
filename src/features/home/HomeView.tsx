import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Circle,
  AlertTriangle,
  Play,
  RotateCcw,
  BookOpen,
  PenTool,
  Clock,
  TrendingUp,
  Target,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Modal } from '../../components/ui/Modal';
import { UserProfile, DailyMissionItem, TestResult } from '../../types';
import { calculateBCSReadiness, ReadinessBreakdown } from '../../lib/readiness';
import { ActiveTab } from '../../components/layout/Navbar';

interface HomeViewProps {
  profile: UserProfile;
  missions: DailyMissionItem[];
  recentTests: TestResult[];
  onToggleMission: (id: string) => void;
  onNavigate: (tab: ActiveTab, payload?: any) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  missions,
  recentTests,
  onToggleMission,
  onNavigate,
}) => {
  const [showReadinessModal, setShowReadinessModal] = useState(false);

  const readiness: ReadinessBreakdown = calculateBCSReadiness({
    conceptMastery: 78,
    pyqAccuracy: 71,
    mockPerformance: 74,
    retentionIndex: 69,
    writtenReadiness: 61,
    speedStability: 80,
  });

  const completedCount = missions.filter((m) => m.isCompleted).length;
  const missionProgress = Math.round((completedCount / (missions.length || 1)) * 100);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* 1. Candidate Greeting & Command Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              COMMAND CONSOLE • {profile.targetBcsBatch}TH BCS
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-brand-700 font-semibold">
              ACTIVE
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            শুভ সকাল, <span className="text-dark-900">{profile.fullName.split(' ')[0]}</span>
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            আজকের সার্বিক লক্ষ্য: ৪টি সুনির্দিষ্ট ধাপ সম্পন্ন করে বিসিএস রেডিনেস বৃদ্ধি করুন।
          </p>
        </div>

        {/* Readiness Snapshot Card */}
        <div
          onClick={() => setShowReadinessModal(true)}
          className="cursor-pointer bg-white hover:bg-surface-50 p-4 rounded-2xl border border-surface-200 hover:border-brand-300 shadow-subtle hover:shadow-card transition-all flex items-center gap-4 group"
        >
          <div className="relative flex items-center justify-center">
            {/* Circular Gauge Graphic */}
            <svg className="w-16 h-16 -rotate-90 transform" viewBox="0 0 36 36">
              <path
                className="text-surface-200"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-brand-500 transition-all duration-1000 ease-out"
                strokeDasharray={`${readiness.compositeScore}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute font-mono text-base font-extrabold text-dark-900">
              {readiness.compositeScore}%
            </span>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold uppercase text-dark-900">
                BCS READINESS
              </span>
              <Badge variant="brand" size="xs">
                {readiness.statusLabel}
              </Badge>
            </div>
            <p className="text-[11px] text-dark-500 mt-0.5 font-mono">
              কাট-অফ প্রজেকশন: {readiness.predictedCutoffRange}
            </p>
            <span className="text-[10px] text-brand-700 font-mono font-semibold flex items-center gap-0.5 mt-1 group-hover:underline">
              সম্পূর্ণ বিশ্লেষণ দেখুন <ChevronRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      {/* 2. Today's Mission Sequence */}
      <section className="bg-surface-50/60 rounded-2xl border border-surface-200 p-5 sm:p-6 shadow-subtle">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-dark-900" />
            <h2 className="text-sm sm:text-base font-extrabold font-mono text-dark-900 uppercase tracking-wide">
              TODAY'S MISSION (আজকের মিশন)
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-dark-600">
            <span>
              সম্পন্ন: {completedCount}/{missions.length}
            </span>
            <span className="text-dark-300">•</span>
            <span className="font-bold text-dark-900">{missionProgress}%</span>
          </div>
        </div>

        <ProgressBar
          value={missionProgress}
          size="sm"
          variant="brand"
          showPercentage={false}
          className="mb-4"
        />

        <div className="space-y-2.5">
          {missions.map((mission, index) => {
            const isCompleted = mission.isCompleted;
            return (
              <div
                key={mission.id}
                className={`p-3.5 sm:p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  isCompleted
                    ? 'bg-surface-100/60 border-surface-200 text-dark-400'
                    : 'bg-white border-surface-200 hover:border-brand-300 shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3 flex-1">
                  <button
                    onClick={() => onToggleMission(mission.id)}
                    className="shrink-0 text-dark-400 hover:text-brand-600 transition-colors"
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-brand-600 fill-brand-100" />
                    ) : (
                      <Circle className="w-5 h-5 text-dark-300" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-[10px] font-bold text-dark-400 uppercase">
                        STEP 0{index + 1}
                      </span>
                      <span className="text-dark-300 font-mono text-[10px]">•</span>
                      <span className="font-mono text-[10px] text-dark-500 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" /> {mission.durationMinutes} মিনিট
                      </span>
                    </div>
                    <p
                      className={`text-xs sm:text-sm font-medium tracking-tight ${
                        isCompleted ? 'line-through text-dark-400' : 'text-dark-900'
                      }`}
                    >
                      {mission.titleBn}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant={isCompleted ? 'secondary' : 'primary'}
                  onClick={() => onNavigate(mission.targetSlug as ActiveTab)}
                  icon={<Play className="w-3 h-3" />}
                  className="shrink-0"
                >
                  {isCompleted ? 'পুনরায় দেখুন' : 'শুরু করুন'}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Weakness Snapshot & Fast Recovery */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
              WEAKNESS SNAPSHOT (দুর্বল টপিক ডায়াগনোসিস)
            </h2>
          </div>
          <button
            onClick={() => onNavigate('practice', { mode: 'weakness' })}
            className="text-xs font-mono text-brand-700 hover:text-brand-800 font-semibold flex items-center gap-1"
          >
            সব দুর্বলতা দেখুন <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Weakness Item 1 */}
          <div className="p-4 rounded-xl border border-surface-200 bg-white hover:border-brand-300 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded border border-amber-200">
                  বাংলাদেশ বিষয়াবলী
                </span>
                <span className="font-mono text-xs font-bold text-rose-600">
                  ৬১% নির্ভুলতা
                </span>
              </div>
              <h3 className="text-xs font-bold text-dark-900">
                জাতীয় বাজেট ও মুদ্রানীতি কাঠামো
              </h3>
              <p className="text-[11px] text-dark-500 mt-1">
                মুদ্রাস্ফীতি ও ক্রলিং পেগ সংক্রান্ত প্রশ্নে ৩টি ভুল সনাক্ত হয়েছে।
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 w-full justify-between"
              onClick={() => onNavigate('practice', { mode: 'weakness', subjectCode: 'BD_AFFAIRS' })}
            >
              <span>২০টি প্রশ্ন ড্রিল করুন</span>
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>

          {/* Weakness Item 2 */}
          <div className="p-4 rounded-xl border border-surface-200 bg-white hover:border-brand-300 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold bg-purple-50 text-purple-800 px-1.5 py-0.5 rounded border border-purple-200">
                  মানসিক দক্ষতা
                </span>
                <span className="font-mono text-xs font-bold text-rose-600">
                  ৪৮% নির্ভুলতা
                </span>
              </div>
              <h3 className="text-xs font-bold text-dark-900">
                সংখ্যা ও বর্ণ ধারা (Series Completion)
              </h3>
              <p className="text-[11px] text-dark-500 mt-1">
                গড় সময় বেশি ব্যয় হচ্ছে এবং কনফিউশনে অপশন সুইচের প্রবণতা রয়েছে।
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 w-full justify-between"
              onClick={() => onNavigate('practice', { mode: 'weakness', subjectCode: 'MENTAL_ABILITY' })}
            >
              <span>সিরিজ প্র্যাকটিস করুন</span>
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>

          {/* Weakness Item 3 */}
          <div className="p-4 rounded-xl border border-surface-200 bg-white hover:border-brand-300 transition-all flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold bg-blue-50 text-blue-800 px-1.5 py-0.5 rounded border border-blue-200">
                  বাংলা সাহিত্য
                </span>
                <span className="font-mono text-xs font-bold text-amber-600">
                  ৬২% নির্ভুলতা
                </span>
              </div>
              <h3 className="text-xs font-bold text-dark-900">
                মধ্যযুগের সাহিত্য ও মঙ্গলকাব্য
              </h3>
              <p className="text-[11px] text-dark-500 mt-1">
                রচয়িতা ও চরিত্র সংক্রান্ত স্মৃতিভিত্তিক তথ্য রিভিশন প্রয়োজন।
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 w-full justify-between"
              onClick={() => onNavigate('revision')}
            >
              <span>ফ্ল্যাশকার্ড রিভিশন</span>
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </section>

      {/* 4. Upcoming Deadlines & Live Intelligence */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Upcoming Exam & Live Mock */}
        <div className="p-5 rounded-2xl border border-surface-200 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold uppercase text-dark-400">
                SCHEDULED PREPARATION
              </span>
              <Badge variant="brand" size="xs">
                NEXT MOCK
              </Badge>
            </div>
            <h3 className="text-sm font-bold text-dark-900">
              ৪৭তম বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ ২০০ নম্বরের মডেল টেস্ট #০৩
            </h3>
            <p className="text-xs text-dark-500 mt-1">
              নেগেটিভ মার্কিং: ০.৫০ • সময়: ২ ঘণ্টা • জাতীয় মেরিট ও ডায়াগনস্টিক রিপোর্ট।
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-surface-100 flex items-center justify-between">
            <span className="text-xs font-mono text-dark-600">
              লাইভ শুরু: আগামী শনিবার, রাত ৮:০০
            </span>
            <Button
              size="sm"
              onClick={() => onNavigate('practice', { mode: 'full_mock' })}
            >
              প্র্যাকটিস মোডে দিন
            </Button>
          </div>
        </div>

        {/* Right: Current Affairs Capsule */}
        <div className="p-5 rounded-2xl border border-surface-200 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold uppercase text-dark-400">
                DAILY INTELLIGENCE
              </span>
              <Badge variant="dark" size="xs">
                VERIFIED FACTS
              </Badge>
            </div>
            <h3 className="text-sm font-bold text-dark-900">
              আজকের দৈনিক কারেন্ট অ্যাফেয়ার্স ক্যাপসুল (১২ আগস্ট ২০২৬)
            </h3>
            <p className="text-xs text-dark-500 mt-1">
              পিআইডি, বাংলাদেশ ব্যাংক ও গেজেট সূত্রে সুপ্রিম কোর্টের রায় ও মুদ্রানীতি পর্যবেক্ষণ।
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-surface-100 flex items-center justify-between">
            <span className="text-xs font-mono text-dark-600">
              ১০টি হাই-ইমপ্যাক্ট তথ্য • ৫টি প্রশ্ন
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate('current_affairs')}
            >
              ক্যাপসুল পড়ুন
            </Button>
          </div>
        </div>
      </div>

      {/* BCS Readiness Breakdown Modal */}
      <Modal
        isOpen={showReadinessModal}
        onClose={() => setShowReadinessModal(false)}
        title="BCS Readiness Index Algorithm"
        subtitle="কম্পোজিট পারফরম্যান্স সূচক ব্যাখ্যা ও মানদণ্ড"
      >
        <div className="space-y-4">
          <div className="p-4 bg-surface-50 rounded-xl border border-surface-200">
            <div className="flex justify-between items-baseline mb-2">
              <span className="text-xs font-mono font-bold uppercase text-dark-700">
                সামগ্রিক রেডিনেস স্কোর
              </span>
              <span className="font-mono text-2xl font-extrabold text-brand-700">
                {readiness.compositeScore} / ১০০
              </span>
            </div>
            <p className="text-xs text-dark-500 leading-relaxed">
              এই স্কোরটি কোনো সাধারণ গড় নয়; এটি সিলেবাস মাস্টারি, বিগত বছরের প্রশ্ন নির্ভুলতা, মক পারফরম্যান্স, মেমোরি রিটেনশন এবং লিখিত প্রস্তুতির ওজনযুক্ত সমষ্টি।
            </p>
          </div>

          <div className="space-y-3">
            <ProgressBar
              label="১. সিলেবাস কনসেপ্ট মাস্টারি (২৫% ওয়েট)"
              value={readiness.conceptMastery}
              variant="brand"
            />
            <ProgressBar
              label="২. বিগত বছরের প্রশ্ন (PYQ) নির্ভুলতা (২০% ওয়েট)"
              value={readiness.pyqAccuracy}
              variant="brand"
            />
            <ProgressBar
              label="৩. মক সিমুলেশন অ্যাকুরেসি (২০% ওয়েট)"
              value={readiness.mockPerformance}
              variant="brand"
            />
            <ProgressBar
              label="৪. স্পেসড মেমোরি রিটেনশন সূচক (১৫% ওয়েট)"
              value={readiness.retentionIndex}
              variant="brand"
            />
            <ProgressBar
              label="৫. লিখিত উত্তর প্রস্তুতি সূচক (১০% ওয়েট)"
              value={readiness.writtenReadiness}
              variant="brand"
            />
            <ProgressBar
              label="৬. অধ্যয়ন ধারাবাহিকতা ও স্পিড স্ট্যাবিলিটি (১০% ওয়েট)"
              value={readiness.speedStability}
              variant="brand"
            />
          </div>

          <div className="pt-3 border-t border-surface-200 flex justify-end">
            <Button onClick={() => setShowReadinessModal(false)}>
              বুঝেছি
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
