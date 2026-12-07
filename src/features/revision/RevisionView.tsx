import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Clock,
  Zap,
  HelpCircle,
  ArrowRight,
  RefreshCw,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { Flashcard } from '../../types';
import { dataService } from '../../services/dataService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';

export const RevisionView: React.FC = () => {
  const [cards, setCards] = useState<Flashcard[]>(() => dataService.getFlashcards());
  const [cloudCardCount, setCloudCardCount] = useState(0);
  const [activeSession, setActiveSession] = useState(false);

  // Merge Supabase flashcards on mount (non-blocking)
  useEffect(() => {
    dataService.getFlashcardsFromSupabase().then((cloudCards) => {
      if (cloudCards.length > 0) {
        setCloudCardCount(cloudCards.length);
        setCards((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const newCards = cloudCards.filter((c) => !existingIds.has(c.id));
          return newCards.length > 0 ? [...newCards, ...prev] : prev;
        });
      }
    }).catch(() => {});
  }, []);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  const dueCards = cards.filter((c) => c.isDue);
  const overdueCards = cards.filter((c) => c.isOverdue);
  const upcomingCards = cards.filter((c) => !c.isDue);

  const handleStartSession = () => {
    setActiveSession(true);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setSessionCompleted(false);
  };

  const handleRateCard = (rating: 1 | 2 | 3 | 4) => {
    const activeDeck = dueCards.length > 0 ? dueCards : cards;
    const currentCard = activeDeck[currentCardIndex];

    if (currentCard) {
      const updated = dataService.reviewFlashcard(currentCard.id, rating);
      setCards(updated);
    }

    if (currentCardIndex + 1 < activeDeck.length) {
      setCurrentCardIndex((prev) => prev + 1);
      setIsFlipped(false);
    } else {
      setSessionCompleted(true);
    }
  };

  const activeDeck = dueCards.length > 0 ? dueCards : cards;
  const currentCard = activeDeck[currentCardIndex];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              SPACED REPETITION ENGINE (SM-2)
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">স্মৃতি সুরক্ষা</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            স্পেসড রিভিশন ও মেমোরি কনসোল
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            পরিসংখ্যানগতভাবে আপনার মস্তিষ্ক যে তথ্যগুলো আজ ভুলে যাওয়ার ঝুঁকিতে রয়েছে।
          </p>
        </div>

        {!activeSession && (
          <Button
            size="lg"
            variant="primary"
            onClick={handleStartSession}
            icon={<Zap className="w-4 h-4" />}
          >
            রিভিশন শুরু করুন ({dueCards.length}টি ডিউ)
          </Button>
        )}
      </div>

      {/* Active Revision Flashcard Experience */}
      {activeSession ? (
        <div className="space-y-6">
          {sessionCompleted ? (
            /* Session Completed Screen */
            <div className="bg-white rounded-3xl border border-surface-200 p-8 sm:p-12 text-center space-y-4 shadow-xl">
              <div className="w-14 h-14 bg-brand-100 rounded-full flex items-center justify-center mx-auto text-brand-700">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-extrabold text-dark-900">
                আজকের রিভিশন সেশন সফলভাবে সম্পন্ন!
              </h2>
              <p className="text-xs sm:text-sm text-dark-500 max-w-md mx-auto leading-relaxed">
                আপনার সুপারমেমো-২ মেমোরি ইন্টারভ্যাল আপডেট করা হয়েছে। ফ্ল্যাশকার্ডগুলো আপনার স্মৃতিশক্তির শক্তি অনুযায়ী পরবর্তী দিনগুলোতে রিশিডিউল করা হলো।
              </p>
              <div className="pt-4 flex justify-center gap-3">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setActiveSession(false);
                    setSessionCompleted(false);
                  }}
                >
                  রিভিশন হোমে ফিরুন
                </Button>
                <Button variant="primary" onClick={handleStartSession}>
                  পুনরায় সেশন করুন
                </Button>
              </div>
            </div>
          ) : (
            /* Interactive Flashcard */
            <div className="space-y-6">
              {/* Progress */}
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-dark-500">
                  কার্ড {currentCardIndex + 1} / {activeDeck.length}
                </span>
                <span className="text-brand-700 font-bold">
                  {Math.round(((currentCardIndex + 1) / activeDeck.length) * 100)}% সম্পন্ন
                </span>
              </div>
              <ProgressBar
                value={Math.round(((currentCardIndex + 1) / activeDeck.length) * 100)}
                size="sm"
                showPercentage={false}
              />

              {/* Card Canvas */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className={`min-h-[260px] sm:min-h-[300px] p-6 sm:p-10 rounded-3xl border cursor-pointer transition-all duration-300 flex flex-col justify-between select-none shadow-md ${
                  isFlipped
                    ? 'bg-dark-900 text-white border-dark-800'
                    : 'bg-white text-dark-900 border-surface-200 hover:border-brand-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Badge variant={isFlipped ? 'dark' : 'brand'} size="sm">
                    {currentCard?.keyTag || 'CONSTITUTION'}
                  </Badge>
                  <span className="text-xs font-mono opacity-60">
                    {isFlipped ? 'উত্তর ও ব্যাখ্যা' : 'কার্ডটি ফ্লিপ করতে ক্লিক করুন'}
                  </span>
                </div>

                {/* Question / Answer Text */}
                <div className="py-6 text-center">
                  <div className="text-base sm:text-xl font-bold leading-relaxed font-sans max-w-xl mx-auto">
                    {isFlipped ? currentCard?.backBn : currentCard?.frontBn}
                  </div>
                  {isFlipped && currentCard?.sourceReference && (
                    <p className="text-xs font-mono text-brand-400 mt-4 opacity-90">
                      উৎস: {currentCard.sourceReference}
                    </p>
                  )}
                </div>

                <div className="text-center text-xs font-mono opacity-50">
                  {isFlipped ? 'নিচের যেকোনো একটি রেটিং সিলেক্ট করুন' : 'ক্লিক করে উত্তর রিভিল করুন'}
                </div>
              </div>

              {/* SM-2 Rating Controls */}
              {isFlipped && (
                <div className="space-y-2 animate-fade-in">
                  <div className="text-xs font-mono font-bold text-dark-500 uppercase text-center mb-1">
                    স্মরণ করার সক্ষমতা রেটিং দিন (SM-2 RATING)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      onClick={() => handleRateCard(1)}
                      className="p-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-left transition-all"
                    >
                      <div className="font-mono font-bold text-xs">১. আবার (Again)</div>
                      <div className="text-[10px] text-rose-600 mt-0.5 font-sans">
                        একদম মনে নেই (+১ দিন)
                      </div>
                    </button>

                    <button
                      onClick={() => handleRateCard(2)}
                      className="p-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-left transition-all"
                    >
                      <div className="font-mono font-bold text-xs">২. কঠিন (Hard)</div>
                      <div className="text-[10px] text-amber-600 mt-0.5 font-sans">
                        কষ্টে মনে পড়েছে (+২ দিন)
                      </div>
                    </button>

                    <button
                      onClick={() => handleRateCard(3)}
                      className="p-3 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-900 text-left transition-all"
                    >
                      <div className="font-mono font-bold text-xs">৩. ভালো (Good)</div>
                      <div className="text-[10px] text-brand-700 mt-0.5 font-sans">
                        স্বাভাবিকভাবে মনে পড়েছে (+৪ দিন)
                      </div>
                    </button>

                    <button
                      onClick={() => handleRateCard(4)}
                      className="p-3 rounded-xl border border-dark-800 bg-dark-900 hover:bg-dark-800 text-white text-left transition-all shadow-sm"
                    >
                      <div className="font-mono font-bold text-xs text-brand-400">
                        ৪. সহজ (Easy)
                      </div>
                      <div className="text-[10px] text-dark-300 mt-0.5 font-sans">
                        তাৎক্ষণিক মনে পড়েছে (+৮ দিন)
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Revision Overview Zones */
        <div className="space-y-6">
          {/* 4 Stat Zones */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-subtle">
              <span className="text-[10px] font-mono font-bold text-dark-500 uppercase">
                DUE TODAY
              </span>
              <div className="text-2xl font-extrabold font-mono text-brand-700 mt-1">
                {dueCards.length}টি
              </div>
              <span className="text-[11px] text-dark-400">আজকের নির্ধারিত</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-subtle">
              <span className="text-[10px] font-mono font-bold text-rose-600 uppercase">
                OVERDUE
              </span>
              <div className="text-2xl font-extrabold font-mono text-rose-600 mt-1">
                {overdueCards.length}টি
              </div>
              <span className="text-[11px] text-dark-400">মেয়াদোত্তীর্ণ</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-subtle">
              <span className="text-[10px] font-mono font-bold text-dark-500 uppercase">
                UPCOMING
              </span>
              <div className="text-2xl font-extrabold font-mono text-dark-900 mt-1">
                {upcomingCards.length}টি
              </div>
              <span className="text-[11px] text-dark-400">আগামীকাল বা পরে</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-subtle">
              <span className="text-[10px] font-mono font-bold text-dark-500 uppercase">
                RETENTION RATE
              </span>
              <div className="text-2xl font-extrabold font-mono text-dark-900 mt-1">
                ৮৪%
              </div>
              <span className="text-[11px] text-dark-400">গড় মেমোরি স্তর</span>
            </div>
          </div>

          {/* Flashcard Catalog */}
          <div className="space-y-3">
            <h2 className="text-sm font-extrabold font-mono text-dark-900 uppercase tracking-wide">
              স্মৃতি কার্ড তালিকা (ACTIVE DECK)
            </h2>

            <div className="space-y-2.5">
              {cards.map((card) => (
                <div
                  key={card.id}
                  className="p-4 bg-white rounded-xl border border-surface-200 hover:border-brand-300 transition-all flex items-center justify-between gap-4 shadow-subtle"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="brand" size="xs">
                        {card.keyTag}
                      </Badge>
                      <span className="text-xs font-mono text-dark-500">
                        ইজ ফ্যাক্টর: {card.easeFactor} • রিপিটেশন: {card.repetitionCount}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-dark-900">
                      {card.frontBn}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    {card.isDue ? (
                      <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded">
                        DUE NOW
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-dark-400">
                        {card.intervalDays} দিন পর
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
