import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  CheckSquare,
  RotateCcw,
  PenTool,
  Sparkles,
  ArrowRight,
  Command,
  X,
  Compass,
  Newspaper,
  Mic2,
  Swords,
  Briefcase,
  User,
  Shield,
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { Question } from '../../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Question[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSearchResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSearch = (text: string) => {
    setQuery(text);
    if (!text.trim()) {
      setSearchResults([]);
      return;
    }
    const results = dataService.getQuestions({ searchQuery: text, limit: 4 });
    setSearchResults(results);
  };

  const quickActions = [
    {
      id: 'act_learn_bangla',
      titleBn: 'বাংলা ভাষা ও সাহিত্য • চর্যাপদ ও আদি সাহিত্য',
      category: 'সিলেবাস ও লার্ন',
      icon: BookOpen,
      action: () => {
        navigate('/learn/BANGLA/ancient-medieval/charyapada/charyapada-discovery-analysis');
        onClose();
      },
    },
    {
      id: 'act_learn_const',
      titleBn: 'সংবিধানের ৩য় ভাগ: মৌলিক অধিকার (অনুচ্ছেদ ২৭-৪৪)',
      category: 'সিলেবাস ও লার্ন',
      icon: BookOpen,
      action: () => {
        navigate('/learn/BD_AFFAIRS/constitution-governance/fundamental-rights/articles-26-to-47-rights');
        onClose();
      },
    },
    {
      id: 'act_practice',
      titleBn: 'কুইক প্র্যাকটিস স্প্রিন্ট শুরু করুন',
      category: 'অনুশীলন',
      icon: CheckSquare,
      action: () => {
        navigate('/practice');
        onClose();
      },
    },
    {
      id: 'act_revision',
      titleBn: 'আজকের নির্ধারিত স্পেসড রিভিশন ফ্ল্যাশকার্ড ড্রিল',
      category: 'মেমোরি',
      icon: RotateCcw,
      action: () => {
        navigate('/revision');
        onClose();
      },
    },
    {
      id: 'act_written',
      titleBn: 'লিখিত উত্তর রচনা ও এআই মূল্যায়ন স্টুডিও',
      category: 'লিখিত প্রস্তুতি',
      icon: PenTool,
      action: () => {
        navigate('/written');
        onClose();
      },
    },
    {
      id: 'act_affairs',
      titleBn: 'কারেন্ট অ্যাফেয়ার্স দৈনিক ক্যাপসুল ও তথ্যপ্রবাহ',
      category: 'কারেন্ট অ্যাফেয়ার্স',
      icon: Newspaper,
      action: () => {
        navigate('/current-affairs');
        onClose();
      },
    },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center bg-dark-900/60 backdrop-blur-sm animate-fade-in">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-3xl border border-surface-200 shadow-2xl w-full max-w-xl overflow-hidden z-10 animate-scale-in">
        {/* Input Bar */}
        <div className="flex items-center px-4 border-b border-surface-200 h-14 bg-surface-50/50">
          <Search className="w-4 h-4 text-dark-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="বিষয়, অধ্যায়, প্রশ্ন, কনসেপ্ট বা কমান্ড খুঁজুন..."
            className="w-full bg-transparent px-3 text-sm text-dark-900 placeholder:text-dark-400 focus:outline-none font-sans"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md text-dark-400 hover:text-dark-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Section */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {/* Real Search Results from Question Bank */}
          {searchResults.length > 0 && (
            <div className="space-y-1">
              <span className="px-3 text-[10px] font-mono font-bold text-dark-400 uppercase">
                প্রশ্নব্যাংক ফলাফল
              </span>
              {searchResults.map((q) => (
                <button
                  key={q.id}
                  onClick={() => {
                    navigate('/practice');
                    onClose();
                  }}
                  className="w-full p-2.5 rounded-xl hover:bg-surface-100 flex items-start justify-between text-left transition-colors group"
                >
                  <div className="space-y-0.5 min-w-0 pr-2">
                    <span className="text-[10px] font-mono text-dark-400">
                      {q.subjectCode} • {q.isPyq ? 'বিসিএস প্রশ্ন' : 'অনুশীলন প্রশ্ন'}
                    </span>
                    <p className="text-xs font-medium text-dark-900 group-hover:text-brand-900 truncate">
                      {q.questionTextBn}
                    </p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-dark-300 group-hover:text-dark-900 shrink-0 mt-2" />
                </button>
              ))}
            </div>
          )}

          {/* Quick Actions List */}
          <div className="space-y-1">
            <span className="px-3 text-[10px] font-mono font-bold text-dark-400 uppercase">
              {query ? 'প্রস্তাবিত কমান্ড' : 'জনপ্রিয় শর্টকাট ও পাঠ'}
            </span>
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  onClick={action.action}
                  className="w-full p-2.5 rounded-xl hover:bg-brand-50/50 hover:border-brand-200 border border-transparent flex items-center justify-between text-left transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface-100 group-hover:bg-brand-100 text-dark-600 group-hover:text-brand-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-dark-900 group-hover:text-brand-950 font-sans truncate">
                        {action.titleBn}
                      </p>
                      <span className="text-[10px] font-mono text-dark-400">
                        {action.category}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-dark-300 group-hover:text-brand-600 shrink-0 group-hover:translate-x-0.5 transition-all" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-surface-200 bg-surface-50 flex items-center justify-between text-[10px] font-mono text-dark-400">
          <span>Esc দিয়ে বন্ধ করুন</span>
          <span>BCSinsyt Omnibar</span>
        </div>
      </div>
    </div>
  );
};
