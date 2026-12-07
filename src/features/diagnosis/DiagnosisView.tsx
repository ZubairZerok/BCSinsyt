import React, { useState } from 'react';
import {
  Trophy,
  Target,
  Clock,
  AlertTriangle,
  RotateCcw,
  BookOpen,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  XCircle,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';
import { TestResult, CognitiveErrorType, Question } from '../../types';
import { COGNITIVE_DIAGNOSIS_METADATA } from '../../lib/behavioral';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { dataService } from '../../services/dataService';
import { ActiveTab } from '../../components/layout/Navbar';

interface DiagnosisViewProps {
  result: TestResult;
  onRetest: () => void;
  onNavigate: (tab: ActiveTab, payload?: any) => void;
}

export const DiagnosisView: React.FC<DiagnosisViewProps> = ({
  result,
  onRetest,
  onNavigate,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'wrong' | 'switched'>('all');
  const allQuestions = dataService.getQuestions();
  const questionMap = new Map(allQuestions.map((q) => [q.id, q]));

  const filteredAnswers = result.answers.filter((ans) => {
    if (selectedFilter === 'wrong') return !ans.isCorrect;
    if (selectedFilter === 'switched') return ans.switchedOption;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* 1. Header & Score Card */}
      <div className="bg-dark-900 text-white rounded-3xl p-6 sm:p-8 border border-dark-800 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-dark-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-brand-400 font-bold uppercase tracking-wider">
                POST-TEST INTELLIGENT DIAGNOSIS
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
              <span className="text-xs font-mono text-dark-300">
                {result.testMode.toUpperCase()}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {result.testTitle} — ফলাফল ও আচরণগত বিশ্লেষণ
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetest}
              icon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              পুনরায় পরীক্ষা দিন
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate('home')}
            >
              কমান্ড সেন্টারে যান
            </Button>
          </div>
        </div>

        {/* Primary Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 font-mono">
          <div className="bg-dark-800/80 p-4 rounded-xl border border-dark-700">
            <span className="text-[11px] text-dark-400 uppercase">নিট স্কোর</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-brand-400 mt-1">
              {result.netScore}
            </div>
            <span className="text-[10px] text-dark-400 font-sans">
              কাঁচা: {result.rawScore} • পেনাল্টি: -{result.negativePenalty}
            </span>
          </div>

          <div className="bg-dark-800/80 p-4 rounded-xl border border-dark-700">
            <span className="text-[11px] text-dark-400 uppercase">নির্ভুলতা</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {result.accuracyPercentage}%
            </div>
            <span className="text-[10px] text-brand-400 font-sans">
              {result.correctCount}টি সঠিক / {result.attemptedCount}
            </span>
          </div>

          <div className="bg-dark-800/80 p-4 rounded-xl border border-dark-700">
            <span className="text-[11px] text-dark-400 uppercase">ভুল উত্তর</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-rose-400 mt-1">
              {result.wrongCount}
            </div>
            <span className="text-[10px] text-rose-300 font-sans">
              -{result.negativePenalty} মার্ক কর্তন
            </span>
          </div>

          <div className="bg-dark-800/80 p-4 rounded-xl border border-dark-700">
            <span className="text-[11px] text-dark-400 uppercase">পার্সেন্টাইল</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-sky-400 mt-1">
              {result.percentile}%
            </div>
            <span className="text-[10px] text-dark-400 font-sans">টপ ক্যাডার ব্র্যাকেট</span>
          </div>

          <div className="bg-dark-800/80 p-4 rounded-xl border border-dark-700">
            <span className="text-[11px] text-dark-400 uppercase">প্রত্যাশিত র্যাংক</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-400 mt-1">
              #{result.predictedRank}
            </div>
            <span className="text-[10px] text-dark-400 font-sans">জাতীয় সিমুলেশন</span>
          </div>

          <div className="bg-dark-800/80 p-4 rounded-xl border border-dark-700">
            <span className="text-[11px] text-dark-400 uppercase">গড় সময় / প্রশ্ন</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {result.avgTimePerQuestion}s
            </div>
            <span className="text-[10px] text-dark-400 font-sans">
              মোট: {Math.round(result.totalTimeSeconds / 60)} মিনিট
            </span>
          </div>
        </div>
      </div>

      {/* 2. Cognitive Behavioral Error Classification Matrix */}
      <section className="bg-surface-50/70 p-6 rounded-2xl border border-surface-200 shadow-subtle space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
                COGNITIVE BEHAVIORAL DIAGNOSIS (আচরণগত ত্রুটির ম্যাট্রিক্স)
              </h2>
            </div>
            <p className="text-xs text-dark-500 mt-0.5">
              সময় ব্যয় ও অপশন পরিবর্তনের টেলিমেট্রি থেকে সংগৃহীত বুদ্ধিমত্তা।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(Object.keys(result.cognitiveBreakdown) as CognitiveErrorType[])
            .filter((type) => result.cognitiveBreakdown[type] > 0)
            .map((type) => {
              const meta = COGNITIVE_DIAGNOSIS_METADATA[type];
              const count = result.cognitiveBreakdown[type];
              return (
                <div
                  key={type}
                  className="p-4 bg-white rounded-xl border border-surface-200 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${meta.colorClass}`}>
                        {meta.labelBn}
                      </span>
                      <span className="text-sm font-mono font-extrabold text-dark-900">
                        {count}টি প্রশ্ন
                      </span>
                    </div>
                    <p className="text-xs text-dark-600 font-sans mt-2 leading-relaxed">
                      {meta.adviceBn}
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* 3. Interactive Weakness Heatmap & Immediate Loop Recovery */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
              WEAKNESS HEATMAP (শনাক্তকৃত দুর্বল টপিকসমূহ)
            </h2>
          </div>
          <span className="text-xs font-mono text-dark-500">
            লুপ: ডায়াগনোসিস → রিভিশন → মাস্টার
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {result.weakestConcepts.map((weak, idx) => (
            <div
              key={idx}
              className="p-5 bg-white rounded-2xl border border-surface-200 shadow-subtle hover:border-brand-300 transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="warning" size="xs">
                    {weak.subjectBn}
                  </Badge>
                  <span className="font-mono text-xs font-bold text-rose-600">
                    {weak.accuracy}% অ্যাকুরেসি
                  </span>
                </div>
                <h3 className="text-sm font-bold text-dark-900">{weak.titleBn}</h3>
                <p className="text-[11px] text-dark-500 mt-1 font-mono">
                  কোড: {weak.conceptTag}
                </p>
              </div>

              <div className="pt-2 border-t border-surface-100 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs"
                  onClick={() => onNavigate('learn', { conceptTag: weak.conceptTag })}
                  icon={<BookOpen className="w-3 h-3" />}
                >
                  থিওরি পড়ুন
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  className="flex-1 text-xs"
                  onClick={() => onNavigate('practice', { mode: 'weakness' })}
                  icon={<Target className="w-3 h-3" />}
                >
                  ড্রিল করুন
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Question-by-Question Detailed Review */}
      <section className="space-y-4 pt-4 border-t border-surface-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
            DETAILED QUESTION REVIEW (প্রতিটি প্রশ্নের বিশ্লেষণ)
          </h2>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            {(['all', 'wrong', 'switched'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-3 py-1 rounded-lg border uppercase transition-colors ${
                  selectedFilter === filter
                    ? 'bg-dark-900 text-white font-bold border-dark-900'
                    : 'bg-surface-100 text-dark-600 border-surface-200 hover:bg-surface-200'
                }`}
              >
                {filter === 'all' && `সকল (${result.answers.length})`}
                {filter === 'wrong' && `ভুল উত্তর (${result.wrongCount})`}
                {filter === 'switched' && 'অপশন সুইচ'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredAnswers.map((ans, index) => {
            const q = questionMap.get(ans.questionId);
            if (!q) return null;

            const diagMeta = COGNITIVE_DIAGNOSIS_METADATA[ans.cognitiveDiagnosis];

            return (
              <div
                key={ans.questionId}
                className={`p-6 rounded-2xl border bg-white shadow-subtle space-y-4 ${
                  ans.isCorrect ? 'border-surface-200' : 'border-rose-200/80 bg-rose-50/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-dark-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <Badge variant={ans.isCorrect ? 'brand' : 'danger'} size="xs">
                      {ans.isCorrect ? 'সঠিক' : 'ভুল উত্তর'}
                    </Badge>
                    <span className="text-xs font-mono text-dark-500">
                      সময়: {ans.timeSpentSeconds}s
                    </span>
                  </div>

                  <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${diagMeta.colorClass}`}>
                    {diagMeta.labelBn}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-dark-900 leading-relaxed font-sans">
                  {q.questionTextBn}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const isUserChoice = ans.selectedOptionKey === opt.key;
                    const isCorrectOpt = opt.isCorrect;

                    let optClass = 'border-surface-200 bg-surface-50/40 text-dark-700';
                    if (isCorrectOpt) {
                      optClass = 'border-brand-500 bg-brand-50/70 text-dark-900 font-bold';
                    } else if (isUserChoice && !isCorrectOpt) {
                      optClass = 'border-rose-400 bg-rose-50 text-rose-900 font-bold';
                    }

                    return (
                      <div
                        key={opt.id}
                        className={`p-3 rounded-xl border text-xs flex items-center justify-between ${optClass}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded bg-surface-200 font-mono text-[10px] font-bold flex items-center justify-center">
                            {opt.key}
                          </span>
                          <span>{opt.textBn}</span>
                        </div>
                        {isCorrectOpt && (
                          <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
                        )}
                        {isUserChoice && !isCorrectOpt && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Box */}
                <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 text-xs text-dark-700 leading-relaxed space-y-1">
                  <div className="font-mono font-bold text-dark-900 text-[11px] uppercase">
                    ব্যাখ্যা ও রেফারেন্স ({q.sourceReference || 'বিসিএস প্রশ্নব্যাংক'}):
                  </div>
                  <p>{q.explanationBn}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
