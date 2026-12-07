import React, { useState } from 'react';
import { Target, Clock, Award, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { UserProfile, Stage } from '../../types';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: (profileUpdates: Partial<UserProfile>) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onComplete,
}) => {
  const [step, setStep] = useState(1);
  const [targetBatch, setTargetBatch] = useState(47);
  const [targetCadre, setTargetCadre] = useState('বিসিএস (প্রশাসন) ও পুলিশ');
  const [prepStage, setPrepStage] = useState<Stage>('Preliminary');
  const [studyHours, setStudyHours] = useState(4.0);

  if (!isOpen) return null;

  const handleFinish = () => {
    onComplete({
      targetBcsBatch: targetBatch,
      targetCadre,
      prepStage,
      dailyStudyGoalHours: studyHours,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-surface-200 shadow-2xl p-6 sm:p-8 animate-slide-up">
        {/* Step Indicator */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-brand-500 text-dark-900 font-mono text-xs font-bold flex items-center justify-center">
              {step}
            </span>
            <span className="text-xs font-mono font-semibold text-dark-500 uppercase tracking-wider">
              ধাপ {step} / ৩: বিসিএস পারফরম্যান্স প্রোফাইল
            </span>
          </div>
          <span className="text-xs font-mono text-brand-700 bg-brand-50 px-2 py-0.5 rounded font-bold">
            BCSinsyt OS
          </span>
        </div>

        {/* Step 1: Target BCS Batch & Cadre */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-dark-900">
                আপনার লক্ষ্য ও টার্গেট বিসিএস নির্ধারণ করুন
              </h2>
              <p className="text-xs text-dark-500 mt-1">
                সঠিক সিলেবাস ম্যাপিং ও টাইমলাইনের জন্য আপনার টার্গেট সিলেক্ট করুন।
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono font-semibold text-dark-700 mb-1.5 uppercase">
                টার্গেট বিসিএস ব্যাচ
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[47, 48, 49].map((b) => (
                  <button
                    key={b}
                    onClick={() => setTargetBatch(b)}
                    className={`py-3 rounded-xl border text-sm font-mono font-bold transition-all ${
                      targetBatch === b
                        ? 'border-brand-500 bg-brand-50/60 text-dark-900 shadow-sm'
                        : 'border-surface-200 hover:border-surface-300 text-dark-600'
                    }`}
                  >
                    {b}তম বিসিএস
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-semibold text-dark-700 mb-1.5 uppercase">
                পছন্দের ১ম ক্যাডার
              </label>
              <input
                type="text"
                value={targetCadre}
                onChange={(e) => setTargetCadre(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-surface-200 text-sm font-medium text-dark-900 focus:outline-none focus:border-brand-500"
                placeholder="যেমন: বিসিএস (প্রশাসন), পুলিশ, পররাষ্ট্র..."
              />
            </div>

            <Button
              className="w-full mt-4"
              size="lg"
              onClick={() => setStep(2)}
              icon={<ArrowRight className="w-4 h-4" />}
              iconPosition="right"
            >
              পরবর্তী ধাপ
            </Button>
          </div>
        )}

        {/* Step 2: Prep Stage & Daily Hours */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-dark-900">
                প্রস্তুতির ধাপ ও দৈনিক অধ্যয়নের সময়
              </h2>
              <p className="text-xs text-dark-500 mt-1">
                আপনার দৈনিক রুটিনের ভিত্তিতে এলএমএস মিশন ক্যালকুলেট করবে।
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono font-semibold text-dark-700 mb-1.5 uppercase">
                প্রধান প্রস্তুতির ধাপ
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Preliminary', 'Written', 'Viva', 'All-Rounder'] as Stage[]).map(
                  (st) => (
                    <button
                      key={st}
                      onClick={() => setPrepStage(st)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        prepStage === st
                          ? 'border-brand-500 bg-brand-50/60 text-dark-900 shadow-sm'
                          : 'border-surface-200 hover:border-surface-300 text-dark-600'
                      }`}
                    >
                      <div className="font-bold text-xs">{st}</div>
                      <div className="text-[10px] text-dark-400 mt-0.5">
                        {st === 'Preliminary' && '২০০ নম্বরের এমসিকিউ স্পেশাল'}
                        {st === 'Written' && 'লিখিত প্রশ্ন ও মডেল উত্তর'}
                        {st === 'Viva' && 'মক ভাইভা ও সিচুয়েশনাল ড্রিল'}
                        {st === 'All-Rounder' && 'প্রিলি + রিটেন সমন্বিত'}
                      </div>
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-mono font-semibold text-dark-700 uppercase">
                  দৈনিক অধ্যয়নের টার্গেট
                </label>
                <span className="font-mono text-sm font-bold text-brand-700">
                  {studyHours} ঘণ্টা / দিন
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="10"
                step="0.5"
                value={studyHours}
                onChange={(e) => setStudyHours(parseFloat(e.target.value))}
                className="w-full accent-brand-500"
              />
            </div>

            <div className="flex gap-2 mt-4">
              <Button variant="secondary" onClick={() => setStep(1)}>
                পূর্ববর্তী
              </Button>
              <Button
                className="flex-1"
                size="lg"
                onClick={() => setStep(3)}
                icon={<ArrowRight className="w-4 h-4" />}
                iconPosition="right"
              >
                পরবর্তী ধাপ
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Diagnostic Assessment Confirmation */}
        {step === 3 && (
          <div className="space-y-4 text-center">
            <div className="w-12 h-12 bg-brand-100 rounded-full flex items-center justify-center mx-auto text-brand-700">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-dark-900">
                পারফরম্যান্স প্রোফাইল প্রস্তুত!
              </h2>
              <p className="text-xs text-dark-500 mt-1 max-w-sm mx-auto">
                আপনার প্রস্তুতির প্রথম ডায়াগনস্টিক বেঞ্চমার্ক সেট করতে হোম কমান্ড সেন্টারে স্বাগতম।
              </p>
            </div>

            <div className="bg-surface-50 p-4 rounded-xl border border-surface-200 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-dark-500 font-mono">টার্গেট:</span>
                <span className="font-bold text-dark-900">{targetBatch}তম বিসিএস</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-500 font-mono">ক্যাডার:</span>
                <span className="font-bold text-dark-900">{targetCadre}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-500 font-mono">টার্গেট সময়:</span>
                <span className="font-bold text-dark-900">{studyHours} ঘণ্টা/দিন</span>
              </div>
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={handleFinish}
              icon={<Target className="w-4 h-4" />}
            >
              কমান্ড সেন্টারে প্রবেশ করুন
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
