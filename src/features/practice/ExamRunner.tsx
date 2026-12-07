import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertCircle,
  X,
  CheckCircle2,
} from 'lucide-react';
import { Question, TestMode, TestResult } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { dataService } from '../../services/dataService';

interface ExamRunnerProps {
  testTitle: string;
  testMode: TestMode;
  questions: Question[];
  durationMinutes?: number;
  onFinish: (result: TestResult) => void;
  onCancel: () => void;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  testTitle,
  testMode,
  questions,
  durationMinutes = 15,
  onFinish,
  onCancel,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(durationMinutes * 60);
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);

  // Telemetry state per question
  const [userSelections, setUserSelections] = useState<
    Record<
      string,
      {
        selectedOptionKey: 'A' | 'B' | 'C' | 'D' | null;
        timeSpentSeconds: number;
        switchedOption: boolean;
        initialOptionKey?: 'A' | 'B' | 'C' | 'D';
      }
    >
  >(() => {
    const init: any = {};
    questions.forEach((q) => {
      init[q.id] = {
        selectedOptionKey: null,
        timeSpentSeconds: 0,
        switchedOption: false,
      };
    });
    return init;
  });

  const questionStartTimeRef = useRef<number>(Date.now());

  // Timer Countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Update time spent when switching questions
  const updateCurrentQuestionTime = () => {
    const now = Date.now();
    const elapsedSeconds = Math.round((now - questionStartTimeRef.current) / 1000);
    const currentQ = questions[currentIndex];
    if (currentQ) {
      setUserSelections((prev) => ({
        ...prev,
        [currentQ.id]: {
          ...prev[currentQ.id],
          timeSpentSeconds: (prev[currentQ.id]?.timeSpentSeconds || 0) + elapsedSeconds,
        },
      }));
    }
    questionStartTimeRef.current = Date.now();
  };

  const handleSelectQuestion = (index: number) => {
    updateCurrentQuestionTime();
    setCurrentIndex(index);
  };

  const handleOptionClick = (key: 'A' | 'B' | 'C' | 'D') => {
    const currentQ = questions[currentIndex];
    const prevEntry = userSelections[currentQ.id];

    let switched = false;
    let initialKey = prevEntry?.initialOptionKey;

    if (prevEntry?.selectedOptionKey && prevEntry.selectedOptionKey !== key) {
      switched = true;
      if (!initialKey) initialKey = prevEntry.selectedOptionKey;
    }

    setUserSelections((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        selectedOptionKey: key,
        switchedOption: switched,
        initialOptionKey: initialKey || key,
      },
    }));
  };

  const toggleMarkForReview = () => {
    setMarkedForReview((prev) => ({
      ...prev,
      [currentIndex]: !prev[currentIndex],
    }));
  };

  const handleSubmit = () => {
    updateCurrentQuestionTime();

    const answersPayload = questions.map((q) => {
      const entry = userSelections[q.id] || {
        selectedOptionKey: null,
        timeSpentSeconds: 0,
        switchedOption: false,
      };
      return {
        questionId: q.id,
        selectedOptionKey: entry.selectedOptionKey,
        timeSpentSeconds: Math.max(1, entry.timeSpentSeconds),
        switchedOption: entry.switchedOption,
        initialOptionKey: entry.initialOptionKey,
      };
    });

    const result = dataService.submitTestAttempt({
      testTitle,
      testMode,
      answers: answersPayload,
    });

    onFinish(result);
  };

  const currentQ = questions[currentIndex];
  const currentSelection = currentQ ? userSelections[currentQ.id]?.selectedOptionKey : null;

  const answeredCount = Object.values(userSelections).filter(
    (s) => s.selectedOptionKey !== null
  ).length;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col font-sans select-none">
      {/* Top Exam Header */}
      <header className="h-16 px-4 sm:px-8 border-b border-surface-200 bg-white/95 flex items-center justify-between shadow-subtle shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase text-dark-400">
              EXAM RUNNER
            </span>
            <Badge variant="dark" size="xs">
              {testMode.toUpperCase()}
            </Badge>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-dark-900 truncate max-w-xs sm:max-w-md">
            {testTitle}
          </h2>
        </div>

        {/* Center: Live Countdown Timer */}
        <div
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono font-bold text-sm border ${
            timeLeftSeconds < 120
              ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse'
              : 'bg-surface-100 text-dark-900 border-surface-200'
          }`}
        >
          <Clock className="w-4 h-4 text-dark-500" />
          <span>{formatTime(timeLeftSeconds)}</span>
        </div>

        {/* Right: Submit Button */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="text-dark-500 hover:text-rose-600"
          >
            বাতিল করুন
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowConfirmSubmit(true)}
            icon={<Send className="w-3.5 h-3.5" />}
          >
            পরীক্ষা সমাপ্ত করুন
          </Button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left: Question Area */}
        <div className="flex-1 p-6 sm:p-10 overflow-y-auto max-w-4xl mx-auto w-full flex flex-col justify-between">
          <div className="space-y-6">
            {/* Meta Tags */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-dark-900 text-white font-mono text-sm font-bold flex items-center justify-center">
                  {currentIndex + 1}
                </span>
                <span className="text-xs font-mono text-dark-400">
                  / {questions.length} প্রশ্ন
                </span>
                {currentQ.sourceReference && (
                  <Badge variant="brand" size="xs">
                    {currentQ.sourceReference}
                  </Badge>
                )}
              </div>

              <button
                onClick={toggleMarkForReview}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                  markedForReview[currentIndex]
                    ? 'bg-purple-50 text-purple-800 border-purple-300'
                    : 'bg-surface-50 text-dark-500 border-surface-200 hover:bg-surface-100'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>
                  {markedForReview[currentIndex] ? 'রিভিউ মার্কড' : 'মার্ক ফর রিভিউ'}
                </span>
              </button>
            </div>

            {/* Question Text */}
            <div className="text-base sm:text-lg font-bold text-dark-900 leading-relaxed font-sans">
              {currentQ.questionTextBn}
            </div>

            {/* Options */}
            <div className="space-y-3 pt-2">
              {currentQ.options.map((opt) => {
                const isSelected = currentSelection === opt.key;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleOptionClick(opt.key)}
                    className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between group ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/60 shadow-sm'
                        : 'border-surface-200 hover:border-surface-300 bg-white hover:bg-surface-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-dark-900 text-brand-400'
                            : 'bg-surface-100 text-dark-700 group-hover:bg-surface-200'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          isSelected ? 'text-dark-900 font-bold' : 'text-dark-800'
                        }`}
                      >
                        {opt.textBn}
                      </span>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'border-brand-500 bg-brand-500 text-dark-900'
                          : 'border-surface-300'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-4 h-4 fill-brand-500 text-dark-900" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="pt-8 border-t border-surface-200 flex items-center justify-between mt-8">
            <Button
              variant="secondary"
              size="md"
              disabled={currentIndex === 0}
              onClick={() => handleSelectQuestion(currentIndex - 1)}
              icon={<ChevronLeft className="w-4 h-4" />}
            >
              পূর্ববর্তী
            </Button>

            <span className="text-xs font-mono text-dark-400">
              উত্তর সম্পন্ন: <strong>{answeredCount}</strong> / {questions.length}
            </span>

            {currentIndex === questions.length - 1 ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowConfirmSubmit(true)}
                icon={<Send className="w-4 h-4" />}
                iconPosition="right"
              >
                জমা দিন
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                onClick={() => handleSelectQuestion(currentIndex + 1)}
                icon={<ChevronRight className="w-4 h-4" />}
                iconPosition="right"
              >
                পরবর্তী
              </Button>
            )}
          </div>
        </div>

        {/* Right: Question Palette Drawer */}
        <aside className="w-full md:w-72 bg-surface-50 border-t md:border-t-0 md:border-l border-surface-200 p-4 sm:p-6 flex flex-col justify-between shrink-0">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-mono font-bold uppercase text-dark-700">
                QUESTION PALETTE
              </h3>
              <span className="text-xs font-mono text-dark-500">
                {answeredCount}/{questions.length} Answered
              </span>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-56 md:max-h-[calc(100vh-280px)] overflow-y-auto p-1">
              {questions.map((q, idx) => {
                const isCurrent = currentIndex === idx;
                const isAnswered = userSelections[q.id]?.selectedOptionKey !== null;
                const isMarked = markedForReview[idx];

                let bgClass = 'bg-white border-surface-200 text-dark-700';
                if (isAnswered) bgClass = 'bg-brand-500 border-brand-600 text-dark-900 font-bold';
                if (isMarked) bgClass = 'bg-purple-100 border-purple-400 text-purple-900 font-bold';
                if (isCurrent) bgClass += ' ring-2 ring-dark-900';

                return (
                  <button
                    key={q.id}
                    onClick={() => handleSelectQuestion(idx)}
                    className={`h-9 rounded-lg border font-mono text-xs font-semibold flex items-center justify-center transition-all ${bgClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div className="pt-4 border-t border-surface-200/80 text-[11px] font-mono space-y-1.5 text-dark-500">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-brand-500 border border-brand-600" />
              <span>উত্তর সম্পন্ন ({answeredCount})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-purple-100 border border-purple-400" />
              <span>মার্ক ফর রিভিউ ({Object.values(markedForReview).filter(Boolean).length})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-white border border-surface-200" />
              <span>অননুশীলিত ({questions.length - answeredCount})</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirmation Modal */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-surface-200 p-6 max-w-md w-full shadow-2xl space-y-4 animate-slide-up">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-700">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-dark-900">
                  পরীক্ষা সমাপ্ত করতে চান?
                </h3>
                <p className="text-xs text-dark-500">
                  জমা দেওয়ার পর তাৎক্ষণিক ডায়াগনস্টিক রিপোর্ট ও বিশ্লেষণ প্রদর্শিত হবে।
                </p>
              </div>
            </div>

            <div className="bg-surface-50 p-3 rounded-xl border border-surface-200 text-xs font-mono space-y-1.5">
              <div className="flex justify-between">
                <span>মোট প্রশ্ন:</span>
                <span className="font-bold">{questions.length}</span>
              </div>
              <div className="flex justify-between">
                <span>উত্তর করেছেন:</span>
                <span className="font-bold text-brand-700">{answeredCount}</span>
              </div>
              <div className="flex justify-between">
                <span>অনুত্তর:</span>
                <span className="font-bold text-dark-500">
                  {questions.length - answeredCount}
                </span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowConfirmSubmit(false)}
              >
                পরীক্ষায় ফিরুন
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleSubmit}>
                নিশ্চিত জমা দিন
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
