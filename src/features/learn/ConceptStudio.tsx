import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Bookmark,
  RotateCcw,
  CheckSquare,
  PenTool,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Concept, Question } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { dataService } from '../../services/dataService';

interface ConceptStudioProps {
  conceptTag: string;
  onBack: () => void;
  onLaunchPractice: (conceptId: string) => void;
  onLaunchFlashcard: (conceptId: string) => void;
}

export const ConceptStudio: React.FC<ConceptStudioProps> = ({
  conceptTag,
  onBack,
  onLaunchPractice,
  onLaunchFlashcard,
}) => {
  const [activeTab, setActiveTab] = useState<'study' | 'facts' | 'pyq' | 'written'>('study');
  const concept = dataService.getConcept(conceptTag);
  const relatedQuestions = dataService
    .getQuestions({ searchQuery: concept?.titleBn || '' })
    .slice(0, 4);

  if (!concept) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      {/* Top Breadcrumb & Actions */}
      <div className="flex items-center justify-between pb-4 border-b border-surface-200">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-mono font-medium text-dark-500 hover:text-dark-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>সিলেবাস ম্যাপে ফিরে যান</span>
        </button>

        <div className="flex items-center gap-2">
          <Badge variant="brand" size="sm">
            {concept.tagCode}
          </Badge>
          <span className="text-xs font-mono text-dark-500">
            মাস্টারি: <strong className="text-dark-900">{concept.masteryPercentage}%</strong>
          </span>
        </div>
      </div>

      {/* Concept Header */}
      <div className="bg-surface-50 p-6 rounded-2xl border border-surface-200 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono text-dark-500 uppercase">
          <Layers className="w-3.5 h-3.5 text-brand-600" />
          <span>সিলেবাস মাইক্রো-কনসেপ্ট স্টুডিও</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-dark-900 font-sans tracking-tight">
          {concept.titleBn}
        </h1>
        <p className="text-xs font-mono text-dark-500">{concept.titleEn}</p>

        {/* Progress & Quick Links Bar */}
        <div className="pt-3 border-t border-surface-200/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs font-mono text-dark-600">
            <span>বিসিএস প্রশ্ন: <strong>{concept.pyqCount}টি</strong></span>
            <span>•</span>
            <span>মেমোরি ফ্ল্যাশকার্ড: <strong>{concept.flashcardsCount}টি</strong></span>
            <span>•</span>
            <span>লিখিত প্রশ্ন: <strong>{concept.writtenQuestionsCount}টি</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onLaunchFlashcard(concept.id)}
              icon={<RotateCcw className="w-3 h-3" />}
            >
              ফ্ল্যাশকার্ড
            </Button>
            <Button
              size="sm"
              onClick={() => onLaunchPractice(concept.id)}
              icon={<CheckSquare className="w-3 h-3" />}
            >
              এমসিকিউ অনুশীলন
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-surface-200 text-xs font-mono font-medium">
        {[
          { id: 'study', label: 'তত্ত্ব ও ব্যাখ্যা (Analysis)' },
          { id: 'facts', label: `গুরুত্বপূর্ণ তথ্য (${concept.keyFacts.length})` },
          { id: 'pyq', label: `বিগত বিসিএস প্রশ্ন (${relatedQuestions.length})` },
          { id: 'written', label: 'লিখিত টাই-ইন (Written Link)' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 transition-all relative ${
              activeTab === tab.id
                ? 'text-dark-900 font-bold border-b-2 border-dark-900'
                : 'text-dark-400 hover:text-dark-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {/* Tab 1: Theory & Analysis */}
        {activeTab === 'study' && (
          <div className="space-y-6">
            {/* Short Summary */}
            <div className="p-4 bg-brand-50/50 rounded-xl border border-brand-200/80">
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-brand-900 mb-1 uppercase">
                <Sparkles className="w-3.5 h-3.5 text-brand-600" /> সংক্ষেপসার (Core Summary)
              </div>
              <p className="text-xs sm:text-sm text-dark-800 leading-relaxed font-sans font-medium">
                {concept.summaryExplanationBn}
              </p>
            </div>

            {/* Deep Explanation */}
            <div className="p-6 bg-white rounded-xl border border-surface-200 shadow-subtle space-y-3">
              <h3 className="text-sm font-bold text-dark-900 font-mono uppercase tracking-wider">
                বিশদ পর্যালোচনা ও সাংবিধানিক বিশ্লেষণ (Deep Dive Analysis)
              </h3>
              <div className="text-xs sm:text-sm text-dark-700 leading-relaxed space-y-3 whitespace-pre-line font-sans">
                {concept.deepDiveExplanationBn}
              </div>
            </div>

            {/* Constitutional References */}
            {concept.constitutionalArticles && concept.constitutionalArticles.length > 0 && (
              <div className="p-4 rounded-xl border border-surface-200 bg-surface-50 space-y-2">
                <span className="text-xs font-mono font-semibold text-dark-500 uppercase">
                  সংযুক্ত সাংবিধানিক অনুচ্ছেদসমূহ:
                </span>
                <div className="flex flex-wrap gap-2">
                  {concept.constitutionalArticles.map((art: string) => (
                    <Badge key={art} variant="dark" size="sm">
                      {art}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Key Facts */}
        {activeTab === 'facts' && (
          <div className="space-y-3">
            {(concept.keyFacts || []).map((fact: string, i: number) => (
              <div
                key={i}
                className="p-3.5 bg-white rounded-xl border border-surface-200 flex items-start gap-3 shadow-subtle"
              >
                <span className="w-5 h-5 rounded-full bg-dark-900 text-brand-400 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <p className="text-xs sm:text-sm font-medium text-dark-900 leading-relaxed">
                  {fact}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: PYQ Tested on this concept */}
        {activeTab === 'pyq' && (
          <div className="space-y-4">
            {relatedQuestions.map((q) => (
              <div
                key={q.id}
                className="p-5 bg-white rounded-xl border border-surface-200 shadow-subtle space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="dark" size="xs">
                    {q.sourceReference}
                  </Badge>
                  <Badge variant="brand" size="xs">
                    {q.difficulty.toUpperCase()}
                  </Badge>
                </div>
                <h4 className="text-sm font-bold text-dark-900">{q.questionTextBn}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => (
                    <div
                      key={opt.id}
                      className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                        opt.isCorrect
                          ? 'border-brand-500 bg-brand-50/50 text-dark-900 font-bold'
                          : 'border-surface-200 text-dark-600 bg-surface-50/30'
                      }`}
                    >
                      <span className="w-5 h-5 rounded bg-surface-200 text-dark-700 font-mono text-[10px] font-bold flex items-center justify-center">
                        {opt.key}
                      </span>
                      <span>{opt.textBn}</span>
                    </div>
                  ))}
                </div>
                <div className="p-3 bg-surface-50 rounded-lg text-xs text-dark-600 leading-relaxed border border-surface-200">
                  <strong className="text-dark-900 font-mono uppercase text-[11px]">
                    ব্যাখ্যা:
                  </strong>{' '}
                  {q.explanationBn}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 4: Written Link */}
        {activeTab === 'written' && (
          <div className="p-5 bg-white rounded-xl border border-surface-200 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-dark-500 uppercase">
                লিখিত পরীক্ষার প্রয়োগ (Written Application)
              </span>
              <Badge variant="purple" size="xs">
                ১০ - ১৫ নম্বর কাঠামো
              </Badge>
            </div>
            <h3 className="text-sm font-bold text-dark-900">
              মৌলিক অধিকারের সুরক্ষা ও অনুচ্ছেদ ১০২ এর বিচারিক প্রয়োগ
            </h3>
            <p className="text-xs text-dark-600 leading-relaxed">
              বিসিএস লিখিত পরীক্ষায় কেবল অনুচ্ছেদ মুখস্থ করা যথেষ্ট নয়; মৌলিক অধিকারের বিচারিক বলবৎযোগ্যতা (Enforceability) এবং রিট এখতিয়ারের সমন্বয়ে উত্তর উপস্থাপন শিখতে হবে।
            </p>
            <div className="pt-2">
              <Button
                size="sm"
                variant="outline"
                icon={<PenTool className="w-3.5 h-3.5" />}
              >
                লিখিত স্টুডিওতে পূর্ণাঙ্গ মডেল উত্তর দেখুন
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
