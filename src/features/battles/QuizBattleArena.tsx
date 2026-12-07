import React, { useState, useEffect } from 'react';
import {
  Swords,
  Trophy,
  Users,
  Clock,
  Zap,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { dataService } from '../../services/dataService';
import { Question } from '../../types';

export const QuizBattleArena: React.FC = () => {
  const [battleState, setBattleState] = useState<'idle' | 'matching' | 'in_battle' | 'ended'>('idle');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userScore, setUserScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(10);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const startMatch = () => {
    setBattleState('matching');
    setTimeout(() => {
      const qList = dataService.getQuestions({ limit: 5 });
      setQuestions(qList);
      setCurrentIndex(0);
      setUserScore(0);
      setOpponentScore(0);
      setTimerSeconds(10);
      setSelectedOption(null);
      setBattleState('in_battle');
    }, 1500);
  };

  useEffect(() => {
    let interval: any;
    if (battleState === 'in_battle') {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            handleNextQuestion();
            return 10;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [battleState, currentIndex, questions]);

  const handleNextQuestion = () => {
    // Simulated opponent answer
    if (Math.random() > 0.35) {
      setOpponentScore((prev) => prev + 20);
    }

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setTimerSeconds(10);
    } else {
      setBattleState('ended');
    }
  };

  const handleAnswer = (key: 'A' | 'B' | 'C' | 'D') => {
    if (selectedOption) return;
    setSelectedOption(key);

    const currentQ = questions[currentIndex];
    if (key === currentQ.correctOptionKey) {
      setUserScore((prev) => prev + 20 + timerSeconds * 2);
    }

    setTimeout(() => {
      handleNextQuestion();
    }, 800);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              REALTIME LIVE QUIZ BATTLE ARENA
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">১v১ প্রতিযোগিতা</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            লাইভ কুইজ ব্যাটেল এরিনা
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            অন্যান্য বিসিএস পরীক্ষার্থীর সাথে তাৎক্ষণিক ৫-প্রশ্নের স্প্রিন্ট এবং ELO রেটিং বৃদ্ধি।
          </p>
        </div>

        <Badge variant="dark" size="md">
          <Trophy className="w-3.5 h-3.5 mr-1 text-brand-400 inline" /> ELO ১৪৮৫
        </Badge>
      </div>

      {battleState === 'idle' && (
        <div className="bg-white rounded-3xl border border-surface-200 p-8 sm:p-12 text-center space-y-6 shadow-subtle">
          <div className="w-16 h-16 rounded-2xl bg-dark-900 text-brand-400 flex items-center justify-center mx-auto shadow-md">
            <Swords className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-xl font-extrabold text-dark-900">
              ১v১ রিয়েলটাইম বিসিএস ব্যাটেল
            </h2>
            <p className="text-xs sm:text-sm text-dark-500 leading-relaxed">
              প্রতিটি প্রশ্নের জন্য ১০ সেকেন্ড সময়। দ্রুত ও সঠিক উত্তরে অতিরিক্ত বোনাস স্কোর যোগ হবে।
            </p>
          </div>

          <div className="pt-2">
            <Button
              size="lg"
              onClick={startMatch}
              icon={<Zap className="w-4 h-4" />}
            >
              প্রতিদ্বন্দ্বী খুঁজুন (Find Match)
            </Button>
          </div>
        </div>
      )}

      {battleState === 'matching' && (
        <div className="bg-white rounded-3xl border border-surface-200 p-12 text-center space-y-4 shadow-subtle animate-pulse">
          <div className="w-12 h-12 border-3 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="text-base font-bold text-dark-900">
            উপযুক্ত ELO রেটিংয়ের প্রতিদ্বন্দ্বী সার্চ করা হচ্ছে...
          </h2>
          <p className="text-xs text-dark-500 font-mono">
            সার্ভার ক্লাস্টার: ঢাকা সেন্ট্রাল নোড
          </p>
        </div>
      )}

      {battleState === 'in_battle' && questions.length > 0 && (
        <div className="space-y-6 animate-slide-up">
          {/* Battle Header & Live Scores */}
          <div className="grid grid-cols-3 items-center bg-dark-900 text-white p-5 rounded-2xl border border-dark-800 shadow-md">
            <div className="text-left">
              <span className="text-[10px] font-mono text-dark-400 uppercase">আপনি</span>
              <div className="text-xl font-extrabold font-mono text-brand-400">
                {userScore} PTS
              </div>
            </div>

            <div className="text-center">
              <div className="inline-flex items-center gap-1 px-3 py-1 bg-dark-800 rounded-full text-xs font-mono font-bold text-amber-400 border border-dark-700">
                <Clock className="w-3.5 h-3.5" /> {timerSeconds}s
              </div>
              <p className="text-[10px] font-mono text-dark-400 mt-1">
                প্রশ্ন {currentIndex + 1} / {questions.length}
              </p>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-mono text-dark-400 uppercase">
                প্রতিদ্বন্দ্বী (নাফিস, DU)
              </span>
              <div className="text-xl font-extrabold font-mono text-rose-400">
                {opponentScore} PTS
              </div>
            </div>
          </div>

          {/* Question Box */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6 sm:p-8 space-y-6 shadow-subtle">
            <h3 className="text-base sm:text-lg font-bold text-dark-900 leading-relaxed font-sans">
              {questions[currentIndex]?.questionTextBn}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {questions[currentIndex]?.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleAnswer(opt.key)}
                  className={`p-4 rounded-xl border text-left font-medium text-xs sm:text-sm transition-all flex items-center gap-3 ${
                    selectedOption === opt.key
                      ? opt.isCorrect
                        ? 'border-brand-500 bg-brand-50 text-dark-900 font-bold'
                        : 'border-rose-400 bg-rose-50 text-rose-900 font-bold'
                      : 'border-surface-200 hover:border-brand-300 bg-surface-50/40 text-dark-800'
                  }`}
                >
                  <span className="w-6 h-6 rounded bg-surface-200 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                    {opt.key}
                  </span>
                  <span>{opt.textBn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {battleState === 'ended' && (
        <div className="bg-white rounded-3xl border border-surface-200 p-8 sm:p-12 text-center space-y-6 shadow-xl animate-slide-up">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
              userScore >= opponentScore
                ? 'bg-brand-100 text-brand-700'
                : 'bg-rose-100 text-rose-700'
            }`}
          >
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-dark-900">
              {userScore >= opponentScore ? 'অভিনন্দন! আপনি জয়ী হয়েছেন!' : 'ম্যাচ সমাপ্ত!'}
            </h2>
            <p className="text-xs sm:text-sm text-dark-500 font-mono mt-1">
              আপনার স্কোর: {userScore} • প্রতিদ্বন্দ্বীর স্কোর: {opponentScore}
            </p>
          </div>

          <div className="p-4 bg-surface-50 rounded-2xl border border-surface-200 max-w-sm mx-auto flex items-center justify-between text-xs font-mono">
            <span className="text-dark-600">ELO রেটিং পরিবর্তন:</span>
            <span className="font-bold text-brand-700">
              {userScore >= opponentScore ? '+১৮ ELO (১৪৮৫ → ১৫০৩)' : '-৮ ELO'}
            </span>
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <Button variant="secondary" onClick={() => setBattleState('idle')}>
              এরিনায় ফিরুন
            </Button>
            <Button variant="primary" onClick={startMatch}>
              আবার খেলুন
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
