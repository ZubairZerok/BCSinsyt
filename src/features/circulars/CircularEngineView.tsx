import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Calendar,
  Clock,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { Circular } from '../../types';
import { dataService } from '../../services/dataService';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const CircularEngineView: React.FC = () => {
  const [circulars, setCirculars] = useState<Circular[]>(() =>
    dataService.getCirculars()
  );
  const eligibleCount = circulars.filter((c) => c.isEligible).length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              GOVERNMENT CIRCULAR & OPPORTUNITY INTELLIGENCE
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">সার্কুলার ট্র্যাকার</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            সরকারি চাকরির নিয়োগ বিজ্ঞপ্তি ও যোগ্যতা যাচাই
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            বয়স, শিক্ষাগত যোগ্যতা ও কোটা অনুযায়ী স্বয়ংক্রিয় যোগ্যতা যাচাই ও পরীক্ষার সময়রেখা।
          </p>
        </div>

        <div className="p-3 bg-brand-50 rounded-xl border border-brand-200 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
          <span className="text-xs font-mono font-bold text-brand-900">
            আপনার প্রোফাইল অনুসারে {eligibleCount}টি সার্কুলারে যোগ্য
          </span>
        </div>
      </div>

      {/* Circulars List */}
      <div className="space-y-4">
        {circulars.map((circ) => (
          <div
            key={circ.id}
            className={`p-6 rounded-2xl border transition-all space-y-4 shadow-subtle ${
              circ.isEligible
                ? 'bg-white border-surface-200 hover:border-brand-300'
                : 'bg-surface-50/50 border-surface-200 opacity-80'
            }`}
          >
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-dark-900 text-white px-2 py-0.5 rounded">
                  গ্রেড {circ.grade}
                </span>
                <span className="text-xs font-mono text-dark-600 font-medium">
                  {circ.organizationName}
                </span>
              </div>

              {circ.isEligible ? (
                <Badge variant="brand" size="xs">
                  <CheckCircle2 className="w-3 h-3 mr-1 inline" /> শতভাগ যোগ্য
                </Badge>
              ) : (
                <Badge variant="neutral" size="xs">
                  <AlertCircle className="w-3 h-3 mr-1 inline" /> যোগ্যতা অপ্রতুল
                </Badge>
              )}
            </div>

            {/* Title & Salary */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dark-900 leading-snug">
                {circ.postTitle}
              </h2>
              <p className="text-xs font-mono text-dark-500 mt-0.5">
                স্কেল: {circ.salaryScale}
              </p>
            </div>

            {/* Criteria Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-surface-50 rounded-xl border border-surface-200/80 text-xs font-mono">
              <div>
                <span className="text-dark-400 block text-[10px] uppercase">
                  বয়সসীমা (সাধারণ / কোটা):
                </span>
                <strong className="text-dark-900">
                  {circ.minAge} - {circ.maxAge} বছর (কোটা: {circ.quotaMaxAge} বছর)
                </strong>
              </div>

              <div>
                <span className="text-dark-400 block text-[10px] uppercase">
                  আবেদনের শেষ সময়:
                </span>
                <strong className="text-rose-700">
                  {circ.applicationDeadline.split('T')[0]}
                </strong>
              </div>

              <div>
                <span className="text-dark-400 block text-[10px] uppercase">
                  সম্ভাব্য পরীক্ষার তারিখ:
                </span>
                <strong className="text-brand-800">
                  {circ.examDateTentative || 'ঘোষণা হয়নি'}
                </strong>
              </div>
            </div>

            {/* Eligibility Notes */}
            {circ.eligibilityReason && (
              <div className="flex items-center gap-2 text-xs font-mono text-dark-600">
                <Sparkles className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                <span>ম্যাচিং স্ট্যাটাস: {circ.eligibilityReason}</span>
              </div>
            )}

            {/* Actions */}
            <div className="pt-2 border-t border-surface-100 flex items-center justify-between">
              <a
                href={circ.officialPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono text-dark-600 hover:text-dark-900 flex items-center gap-1 hover:underline"
              >
                অফিসিয়াল গেজেট / সার্কুলার PDF <ExternalLink className="w-3 h-3" />
              </a>

              <a
                href={circ.applicationUrl}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" variant="primary">
                  টেলিটক অনলাইনে আবেদন করুন
                </Button>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
