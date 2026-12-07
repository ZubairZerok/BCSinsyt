import React, { useState } from 'react';
import {
  Mic2,
  Send,
  Sparkles,
  CheckCircle2,
  Award,
  AlertCircle,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { VivaQuestion } from '../../types';
import { dataService } from '../../services/dataService';
import { aiService } from '../../services/aiService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';

export const VivaStudio: React.FC = () => {
  const vivaQuestions = dataService.getVivaQuestions();
  const [selectedQuestion, setSelectedQuestion] = useState<VivaQuestion>(
    vivaQuestions[0]
  );
  const [candidateSpeech, setCandidateSpeech] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<{
    clarityScore: number;
    factualScore: number;
    confidenceScore: number;
    feedbackBn: string;
    followUpQuestionBn: string;
  } | null>(null);

  const handleEvaluate = async () => {
    if (!candidateSpeech.trim()) return;
    setIsEvaluating(true);

    try {
      const res = await aiService.evaluateVivaResponse({
        questionText: selectedQuestion.questionBn,
        candidateResponse: candidateSpeech,
      });
      setEvaluation(res);
    } catch (e) {
      console.error('Viva evaluation error:', e);
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              AI MOCK VIVA SIMULATOR
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">মৌখিক পরীক্ষা স্টুডিও</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            বিসিএস ভাইভা প্রস্তুতি ও সিচুয়েশনাল সিমুলেটর
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            ক্যাডার চয়েস, মুক্তিযুদ্ধ, ইতিহাস, নীতিবোধ ও জটিল প্রশাসনিক পরিস্থিতির তাৎক্ষণিক মূল্যায়ন।
          </p>
        </div>

        <Badge variant="brand" size="md">
          <Mic2 className="w-3.5 h-3.5 mr-1 inline" /> কনভারসেশনাল এআই
        </Badge>
      </div>

      {/* Question Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {vivaQuestions.map((q: VivaQuestion, idx: number) => (
          <button
            key={q.id}
            onClick={() => {
              setSelectedQuestion(q);
              setCandidateSpeech('');
              setEvaluation(null);
            }}
            className={`px-3 py-2 rounded-xl border text-xs font-medium shrink-0 transition-all ${
              selectedQuestion?.id === q.id
                ? 'bg-dark-900 text-white font-bold border-dark-900 shadow-sm'
                : 'bg-white text-dark-700 border-surface-200 hover:border-surface-300'
            }`}
          >
            প্রশ্ন 0{idx + 1}: {(q.category || 'general').toUpperCase()}
          </button>
        ))}
      </div>

      {/* Active Viva Chamber */}
      <div className="bg-white rounded-3xl border border-surface-200 p-6 sm:p-8 shadow-subtle space-y-6">
        {/* Viva Board Interviewer Bubble */}
        <div className="flex items-start gap-4 p-5 bg-surface-50 rounded-2xl border border-surface-200">
          <div className="w-10 h-10 rounded-full bg-dark-900 text-brand-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
            BPSC
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-dark-500 uppercase">
                ভাইভা বোর্ড চেয়ারম্যান / বিশেষজ্ঞ সদস্য:
              </span>
            </div>
            <p className="text-sm sm:text-base font-bold text-dark-900 leading-relaxed font-sans">
              "{selectedQuestion.questionBn}"
            </p>
            <div className="pt-2 text-xs text-dark-500 font-mono">
              গাইডলাইন: {selectedQuestion.guidelinesBn}
            </div>
          </div>
        </div>

        {/* Candidate Response Field */}
        <div className="space-y-3">
          <label className="block text-xs font-mono font-bold text-dark-700 uppercase">
            আপনার মৌখিক উত্তরের খসড়া বা স্পিচ ট্রান্সক্রিপ্ট:
          </label>
          <textarea
            rows={5}
            value={candidateSpeech}
            onChange={(e) => setCandidateSpeech(e.target.value)}
            placeholder="বোর্ডের প্রশ্নের উত্তরে সুস্পষ্ট, সংক্ষিপ্ত ও পেশাদারিত্বের সাথে আপনার অভিমত ব্যক্ত করুন..."
            className="w-full p-4 rounded-xl border border-surface-200 text-sm text-dark-900 font-sans focus:outline-none focus:border-brand-500 resize-none leading-relaxed"
          />

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() =>
                setCandidateSpeech(
                  'ধন্যবাদ স্যার। আমার প্রথম পছন্দ বিসিএস প্রশাসন ক্যাডার। মাঠ পর্যায়ে একজন সহকারী কমিশনার হিসেবে আমার মূল ৩টি লক্ষ্য হবে: ১. ভূমি সেবায় স্বচ্ছতা ও ই-নামজারি দ্রুত নিষ্পত্তি; ২. আইনশৃঙ্খলা রক্ষা ও ভ্রাম্যমাণ আদালতের মাধ্যমে জনস্বার্থ সংরক্ষণ; এবং ৩. তৃণমূল পর্যায়ে সরকারি উন্নয়ন প্রকল্পসমূহের বাস্তবায়ন সমন্বয়।'
                )
              }
              className="text-xs font-mono text-brand-700 hover:underline"
            >
              নমুনা উত্তর অটো-ফিল করুন
            </button>

            <Button
              size="md"
              onClick={handleEvaluate}
              isLoading={isEvaluating}
              disabled={!candidateSpeech.trim()}
              icon={<Send className="w-4 h-4" />}
            >
              {isEvaluating ? 'AI বিশ্লেষণ চলছে...' : 'উত্তর মূল্যায়ন করুন'}
            </Button>
          </div>
        </div>

        {/* Evaluation Report */}
        {evaluation && (
          <div className="p-6 bg-dark-900 text-white rounded-2xl border border-dark-800 space-y-5 animate-slide-up">
            <div className="flex items-center justify-between pb-4 border-b border-dark-800">
              <span className="text-xs font-mono text-brand-400 font-bold uppercase">
                AI VIVA PERFORMANCE DIAGNOSIS
              </span>
              <Badge variant="brand" size="xs">
                পেশাদার উপস্থাপনা
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono">
              <div className="bg-dark-800 p-3 rounded-xl text-center border border-dark-700">
                <span className="text-[10px] text-dark-400">স্পষ্টতা (Clarity)</span>
                <div className="text-xl font-bold text-white mt-1">
                  {evaluation.clarityScore}%
                </div>
              </div>
              <div className="bg-dark-800 p-3 rounded-xl text-center border border-dark-700">
                <span className="text-[10px] text-dark-400">তথ্যগত নির্ভুলতা</span>
                <div className="text-xl font-bold text-brand-400 mt-1">
                  {evaluation.factualScore}%
                </div>
              </div>
              <div className="bg-dark-800 p-3 rounded-xl text-center border border-dark-700">
                <span className="text-[10px] text-dark-400">আত্মবিশ্বাস (Confidence)</span>
                <div className="text-xl font-bold text-sky-400 mt-1">
                  {evaluation.confidenceScore}%
                </div>
              </div>
            </div>

            <div className="p-4 bg-dark-800/60 rounded-xl border border-dark-700 text-xs text-dark-300 leading-relaxed">
              <strong className="text-brand-400 font-mono">পর্যবেক্ষণ:</strong>{' '}
              {evaluation.feedbackBn}
            </div>

            {/* Follow-up question */}
            <div className="p-4 bg-brand-950/80 rounded-xl border border-brand-800/80 space-y-1">
              <span className="text-[10px] font-mono text-brand-400 font-bold uppercase">
                বোর্ড থেকে ফলো-আপ প্রশ্ন (Follow-up):
              </span>
              <p className="text-xs sm:text-sm font-bold text-brand-200">
                "{evaluation.followUpQuestionBn}"
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
