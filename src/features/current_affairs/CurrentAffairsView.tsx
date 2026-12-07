import React, { useState } from 'react';
import {
  Newspaper,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Sparkles,
  Award,
  ExternalLink,
  BookOpen,
  Filter,
} from 'lucide-react';
import { CurrentAffairItem, NewsCategory } from '../../types';
import { dataService } from '../../services/dataService';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const CurrentAffairsView: React.FC = () => {
  const [items, setItems] = useState<CurrentAffairItem[]>(() =>
    dataService.getCurrentAffairs()
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const filteredItems = items.filter((item) => {
    if (selectedCategory === 'ALL') return true;
    return item.category === selectedCategory;
  });

  const categories: { id: string; labelBn: string }[] = [
    { id: 'ALL', labelBn: 'সকল ক্যাটাগরি' },
    { id: 'bangladesh', labelBn: 'বাংলাদেশ' },
    { id: 'economy', labelBn: 'অর্থনীতি ও বাজেট' },
    { id: 'international', labelBn: 'আন্তর্জাতিক' },
    { id: 'science_tech', labelBn: 'বিজ্ঞান ও প্রযুক্তি' },
    { id: 'organizations', labelBn: 'সংস্থা ও কূটনীতি' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              VERIFIED CURRENT AFFAIRS INTELLIGENCE
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">টায়ার ১-৩ উৎস</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            দৈনিক ও মাসিক কারেন্ট অ্যাফেয়ার্স ক্যাপসুল
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            পিআইডি, বাংলাদেশ ব্যাংক, গেজেট ও আন্তর্জাতিক প্রামাণ্য তথ্যের ভিত্তিতে যাচাইকৃত পরীক্ষা উপযোগী সংকলন।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="brand" size="md">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 inline" /> ফ্যাক্টস ভেরিফায়েড
          </Badge>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium shrink-0 transition-all ${
              selectedCategory === cat.id
                ? 'bg-dark-900 text-white font-bold border-dark-900 shadow-sm'
                : 'bg-white text-dark-700 border-surface-200 hover:border-surface-300'
            }`}
          >
            {cat.labelBn}
          </button>
        ))}
      </div>

      {/* Daily Intelligence Items Feed */}
      <div className="space-y-4">
        {filteredItems.map((item) => (
          <article
            key={item.id}
            className="p-6 bg-white rounded-2xl border border-surface-200 shadow-subtle hover:border-brand-300 transition-all space-y-4"
          >
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold bg-dark-900 text-brand-400 px-2 py-0.5 rounded uppercase">
                  টায়ার {item.sourceTier} • {item.sourceName}
                </span>
                <span className="text-xs font-mono text-dark-400">
                  {item.publishedDate}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold text-brand-800 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                  পরীক্ষা গুরুত্ব: {item.examRelevanceScore}%
                </span>
              </div>
            </div>

            {/* Title & Summary */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-dark-900 leading-snug">
                {item.titleBn}
              </h2>
              {item.titleEn && (
                <p className="text-xs font-mono text-dark-400 mt-0.5">{item.titleEn}</p>
              )}
              <p className="text-xs sm:text-sm text-dark-700 leading-relaxed mt-2 font-sans">
                {item.summaryBn}
              </p>
            </div>

            {/* High-Yield Verified Facts */}
            {item.facts && item.facts.length > 0 && (
              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200/80 space-y-2">
                <span className="text-[11px] font-mono font-bold text-dark-700 uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" /> প্রিলিমিনারি ও লিখিত গুরুত্বপূর্ণ ফ্যাক্টস:
                </span>
                <ul className="space-y-1.5 text-xs text-dark-800">
                  {item.facts.map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
