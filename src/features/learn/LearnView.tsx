import React, { useState } from 'react';
import {
  BookOpen,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronRight,
  RotateCcw,
  Target,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Subject, Concept } from '../../types';
import { dataService } from '../../services/dataService';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConceptStudio } from './ConceptStudio';

interface LearnViewProps {
  initialConceptTag?: string;
  onLaunchPractice: (conceptId: string) => void;
  onLaunchFlashcard: (conceptId: string) => void;
}

export const LearnView: React.FC<LearnViewProps> = ({
  initialConceptTag,
  onLaunchPractice,
  onLaunchFlashcard,
}) => {
  const [selectedConceptTag, setSelectedConceptTag] = useState<string | null>(
    initialConceptTag || null
  );
  const subjects = dataService.getSubjects();

  if (selectedConceptTag) {
    return (
      <ConceptStudio
        conceptTag={selectedConceptTag}
        onBack={() => setSelectedConceptTag(null)}
        onLaunchPractice={onLaunchPractice}
        onLaunchFlashcard={onLaunchFlashcard}
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* 1. Header & Continue Where Left Off Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              SYLLABUS TAXONOMY HIERARCHY
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">১০টি বিষয়</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ সিলেবাস ম্যাপ
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            কন্টেন্ট রিডিং ও কনসেপ্ট মাস্টারি আলাদাভাবে ট্র্যাক করুন।
          </p>
        </div>

        {/* Continue Learning Card */}
        <div className="p-4 bg-dark-900 text-white rounded-2xl border border-dark-800 shadow-md flex items-center justify-between gap-4 min-w-[280px]">
          <div>
            <span className="text-[10px] font-mono text-brand-400 font-bold uppercase tracking-wider">
              CONTINUE STUDYING
            </span>
            <h3 className="text-xs font-bold mt-0.5">
              সংবিধান: অনুচ্ছেদ ২৭ (সমতা)
            </h3>
            <p className="text-[11px] text-dark-400 font-mono mt-0.5">
              মাস্টারি: ৭৮% • ৪টি ফ্ল্যাশকার্ড বাকি
            </p>
          </div>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setSelectedConceptTag('BD-CONST-ART27')}
            icon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            পড়ুন
          </Button>
        </div>
      </div>

      {/* 2. Distinction Philosophy Banner */}
      <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white border border-surface-200 flex items-center justify-center text-dark-900 shrink-0 font-mono font-bold">
            VS
          </div>
          <div>
            <strong className="text-dark-900">
              কন্টেন্ট সমাপ্তি (Content Completion) বনাম কনসেপ্ট মাস্টারি (Concept Mastery)
            </strong>
            <p className="text-dark-500 text-[11px] mt-0.5">
              একটি অধ্যায় ১০০% পড়া সত্ত্বেও পরীক্ষায় ভুলের কারণে মাস্টারি ৫০% হতে পারে। সিস্টেম দুটিকে পৃথকভাবে ট্র্যাক করে।
            </p>
          </div>
        </div>
        <Badge variant="brand" size="sm">
          SMART REVISION ACTIVE
        </Badge>
      </div>

      {/* 3. Subjects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {subjects.map((subject) => (
          <div
            key={subject.id}
            className="p-5 rounded-2xl border border-surface-200 bg-white hover:border-surface-300 hover:shadow-card transition-all flex flex-col justify-between space-y-4"
          >
            {/* Subject Top Row */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold bg-dark-900 text-white px-2 py-0.5 rounded">
                    {subject.totalMarks} MARKS
                  </span>
                  <span className="text-xs font-mono text-dark-400 uppercase">
                    {subject.code}
                  </span>
                </div>
                {subject.revisionDebtCards > 0 && (
                  <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                    {subject.revisionDebtCards} রিভিশন ডিউ
                  </span>
                )}
              </div>

              <h2 className="text-base font-bold text-dark-900 tracking-tight">
                {subject.nameBn}
              </h2>
              <p className="text-xs font-mono text-dark-400">{subject.nameEn}</p>
            </div>

            {/* Dual Progress: Completion vs Mastery */}
            <div className="space-y-2.5 pt-2 border-t border-surface-100">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-dark-500">সিলেবাস কন্টেন্ট কভারেজ:</span>
                <span className="font-bold text-dark-900">
                  {subject.completionPercentage}%
                </span>
              </div>
              <div className="w-full bg-surface-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-dark-900 h-full rounded-full transition-all duration-500"
                  style={{ width: `${subject.completionPercentage}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-brand-800 font-semibold">
                  কনসেপ্ট টেস্ট মাস্টারি:
                </span>
                <span className="font-bold text-brand-700">
                  {subject.masteryPercentage}%
                </span>
              </div>
              <div className="w-full bg-brand-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-brand-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${subject.masteryPercentage}%` }}
                />
              </div>
            </div>

            {/* Weakest Topic Flag */}
            <div className="p-2.5 bg-surface-50 rounded-lg border border-surface-200/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-dark-600">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">
                  সবচেয়ে দুর্বল: <strong>{subject.weakestTopicBn}</strong>
                </span>
              </div>
              <span className="font-mono font-bold text-dark-900 text-[11px] shrink-0 ml-2">
                {subject.accuracyPercentage}% অ্যাকুরেসি
              </span>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs font-mono text-dark-400">
                {subject.unitsCount} ইউনিট • {subject.conceptsCount} কনসেপ্ট
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedConceptTag('BD-CONST-ART27')}
                icon={<ChevronRight className="w-3.5 h-3.5" />}
                iconPosition="right"
              >
                টপিক ড্রিল
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
