import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Flame,
  AlertTriangle,
  RotateCcw,
  TrendingUp,
  ArrowRight,
  Target,
  Clock,
  CheckCircle,
} from 'lucide-react';
import { SyllabusIntelligence } from '../../../types';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';

interface SyllabusIntelligenceCardProps {
  intelligence: SyllabusIntelligence;
}

export const SyllabusIntelligenceCard: React.FC<SyllabusIntelligenceCardProps> = ({
  intelligence,
}) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* Top Banner: Academic OS Intelligence Bar */}
      <div className="p-5 bg-dark-900 text-white rounded-2xl border border-dark-800 shadow-card relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-brand-400 font-bold uppercase tracking-wider bg-brand-950/80 border border-brand-800/80 px-2 py-0.5 rounded">
                SYLLABUS INTELLIGENCE ENGINE
              </span>
              <span className="text-xs font-mono text-dark-400">
                {intelligence.totalPyqAnalysed}+ PYQ প্রশ্ন বিশ্লেষিত
              </span>
            </div>
            <h3 className="text-lg font-bold tracking-tight text-white">
              {intelligence.subjectNameBn} ইন্টেলিজেন্স ও প্রায়োরিটি ম্যাট্রিক্স
            </h3>
            <p className="text-xs text-dark-300">
              বিগত ১০টি বিসিএস প্রিলিমিনারি ও লিখিত পরীক্ষার প্রশ্ন প্যাটার্ন অনুযায়ী উচ্চ-ফলনশীল (High-Yield) টপিক বাছাই করা হয়েছে।
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-center min-w-[100px]">
              <span className="text-xl font-bold font-mono text-brand-400">
                {intelligence.highYieldTopics.length}
              </span>
              <p className="text-[10px] font-mono text-dark-400">High-Yield টপিক</p>
            </div>
            <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-center min-w-[100px]">
              <span className="text-xl font-bold font-mono text-amber-400">
                {intelligence.overdueRevisions.length}
              </span>
              <p className="text-[10px] font-mono text-dark-400">রিভিশন ডিউ</p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: High-Yield Topics & Recommended Study Loop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: High Yield & Frequent Topics */}
        <div className="p-5 bg-white rounded-2xl border border-surface-200 shadow-subtle space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-surface-100">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
              <h4 className="text-sm font-bold text-dark-900 font-sans">
                সর্বোচ্চ সম্ভাব্য প্রশ্ন-উৎপাদক টপিক (High-Yield)
              </h4>
            </div>
            <Badge variant="brand" size="sm">
              TOP PRIORITY
            </Badge>
          </div>

          <div className="space-y-2.5">
            {intelligence.highYieldTopics.map((topic, i) => (
              <div
                key={i}
                onClick={() => navigate(topic.routePath)}
                className="p-3 bg-surface-50 hover:bg-brand-50/50 hover:border-brand-300 border border-surface-200 rounded-xl transition-all cursor-pointer group flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded">
                      🎯 {topic.pyqCount}টি PYQs
                    </span>
                    <span className="text-[10px] font-mono text-dark-400 truncate">
                      {topic.unitTitleBn}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-dark-900 group-hover:text-brand-900 transition-colors">
                    {topic.titleBn}
                  </h5>
                  <p className="text-[11px] text-dark-500 line-clamp-1">
                    {topic.frequencyDescriptionBn}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-dark-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Weakness Diagnosis & Next Recommended Actions */}
        <div className="p-5 bg-white rounded-2xl border border-surface-200 shadow-subtle space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-100">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-rose-600" />
                <h4 className="text-sm font-bold text-dark-900 font-sans">
                  ব্যক্তিগত দুর্বলতা ও "Study Next" নির্দেশিকা
                </h4>
              </div>
              <Badge variant="neutral" size="sm">
                AI DIAGNOSED
              </Badge>
            </div>

            <div className="space-y-3 mt-3">
              {intelligence.studyRecommendations.map((rec, i) => (
                <div
                  key={i}
                  className="p-3.5 bg-brand-50/40 border border-brand-200/80 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-brand-700 bg-brand-100 px-1.5 py-0.5 rounded">
                      পড়ার পরামর্শ • {rec.readTimeMinutes} মিনিট
                    </span>
                    <span className="text-[10px] font-mono text-dark-400">
                      {rec.subjectNameBn}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-dark-900">
                    {rec.titleBn}
                  </h5>
                  <p className="text-[11px] text-dark-600">
                    {rec.rationaleBn}
                  </p>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => navigate(rec.routePath)}
                    className="w-full text-xs mt-1"
                    icon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    এখনই পাঠ শুরু করুন
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Trend Notice Box */}
          {intelligence.trendInsights.length > 0 && (
            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1 mt-3">
              <div className="flex items-center gap-1.5 font-bold text-amber-900 text-[11px]">
                <TrendingUp className="w-3.5 h-3.5 text-amber-700" />
                <span>সাম্প্রতিক প্রশ্ন প্যাটার্ন পরিবর্তন নোট:</span>
              </div>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                {intelligence.trendInsights[0].insightBn}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
