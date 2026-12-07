import React, { useState, useEffect } from 'react';
import {
  PenTool,
  Upload,
  CheckCircle2,
  FileText,
  Sparkles,
  Layers,
  Award,
  ChevronRight,
  BookOpen,
  Send,
} from 'lucide-react';
import { WrittenQuestion, WrittenSubmission } from '../../types';
import { dataService } from '../../services/dataService';
import { aiService } from '../../services/aiService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';

export const WrittenStudio: React.FC = () => {
  const [allWrittenQuestions, setAllWrittenQuestions] = useState<WrittenQuestion[]>(
    () => dataService.getWrittenQuestions()
  );
  const [selectedQuestion, setSelectedQuestion] = useState<WrittenQuestion>(
    dataService.getWrittenQuestions()[0]
  );
  const [answerMode, setAnswerMode] = useState<'model_answer' | 'write_submit'>('model_answer');
  const [candidateText, setCandidateText] = useState('');
  const [latestSubmission, setLatestSubmission] = useState<WrittenSubmission | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cloudWrittenCount, setCloudWrittenCount] = useState(0);

  // Merge Supabase written questions on mount (non-blocking)
  useEffect(() => {
    dataService.getWrittenQuestionsFromSupabase().then((cloudWqs) => {
      if (cloudWqs.length > 0) {
        setCloudWrittenCount(cloudWqs.length);
        setAllWrittenQuestions((prev) => {
          const existingIds = new Set(prev.map((q) => q.id));
          const newWqs = cloudWqs.filter((q) => !existingIds.has(q.id));
          return newWqs.length > 0 ? [...newWqs, ...prev] : prev;
        });
      }
    }).catch(() => {});
  }, []);

  const handleSubmitAnswer = async () => {
    if (!candidateText.trim()) return;
    setIsSubmitting(true);

    try {
      const evalResult = await aiService.evaluateWrittenAnswer({
        questionText: selectedQuestion.questionBn,
        marks: selectedQuestion.marks,
        submittedText: candidateText,
        requiredKeywords: selectedQuestion.requiredKeywords,
      });

      const sub: WrittenSubmission = {
        id: `wsub_${Date.now()}`,
        questionId: selectedQuestion.id,
        submittedText: candidateText,
        ocrExtractedText: candidateText,
        aiScoreEstimate: evalResult.score,
        aiFeedback: {
          strengths: evalResult.strengths,
          weaknesses: evalResult.weaknesses,
          structureRating: evalResult.structureRating,
          keywordMatches: evalResult.keywordMatches,
          missingEvidence: selectedQuestion.requiredKeywords.filter(
            (k) => !evalResult.keywordMatches.includes(k)
          ),
          actionableAdvice: evalResult.actionableAdvice,
        },
        status: 'ai_evaluated',
        submittedAt: new Date().toISOString(),
      };

      setLatestSubmission(sub);
      setAnswerMode('write_submit');
    } catch (e) {
      console.error('Submission evaluation error:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              BCS WRITTEN PREPARATION & EVALUATION STUDIO
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-dark-600 font-bold">মডেল উত্তর ও এআই রুব্রিক্স</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            লিখিত উত্তর লিখন ও মূল্যায়ন স্টুডিও
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            কাঠামোবদ্ধ উত্তর উপস্থাপন, কিওয়ার্ড শনাক্তকরণ এবং হ্যান্ডরাইটিং স্ক্রিপ্ট মূল্যায়ন।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={answerMode === 'model_answer' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setAnswerMode('model_answer')}
            icon={<BookOpen className="w-3.5 h-3.5" />}
          >
            মডেল উত্তর
          </Button>
          <Button
            variant={answerMode === 'write_submit' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setAnswerMode('write_submit')}
            icon={<PenTool className="w-3.5 h-3.5" />}
          >
            উত্তর লিখুন / জমা দিন
          </Button>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Question Selector */}
        <div className="space-y-3">
          <div className="text-xs font-mono font-bold text-dark-500 uppercase">
            লিখিত প্রশ্ন সম্ভার ({allWrittenQuestions.length})
          </div>
          <div className="space-y-2">
            {allWrittenQuestions.map((q) => (
              <button
                key={q.id}
                onClick={() => {
                  setSelectedQuestion(q);
                  setLatestSubmission(null);
                }}
                className={`w-full p-4 rounded-xl border text-left transition-all ${
                  selectedQuestion.id === q.id
                    ? 'border-brand-500 bg-brand-50/40 shadow-sm'
                    : 'border-surface-200 hover:border-surface-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Badge variant="dark" size="xs">
                    মান: {q.marks} নম্বর
                  </Badge>
                  <span className="text-[10px] font-mono text-dark-500 uppercase">
                    {q.bcsYear ? `${q.bcsYear}তম বিসিএস` : 'সিলেবাস ভিত্তিক'}
                  </span>
                </div>
                <p className="text-xs font-bold text-dark-900 line-clamp-2">
                  {q.questionBn}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Question Body, Model Answer & AI Evaluation */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Question Box */}
          <div className="p-6 bg-surface-50 rounded-2xl border border-surface-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-brand-800 uppercase">
                {selectedQuestion.subjectNameBn}
              </span>
              <span className="text-xs font-mono text-dark-600 font-bold">
                পূর্ণমান: {selectedQuestion.marks}
              </span>
            </div>
            <h2 className="text-base font-extrabold text-dark-900 leading-relaxed font-sans">
              {selectedQuestion.questionBn}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-surface-200/80">
              <span className="text-[11px] font-mono text-dark-500 uppercase mr-1">
                প্রয়োজনীয় কীওয়ার্ডস:
              </span>
              {selectedQuestion.requiredKeywords.map((kw) => (
                <span
                  key={kw}
                  className="text-[10px] font-mono bg-white border border-surface-200 text-dark-700 px-2 py-0.5 rounded"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>

          {/* Mode 1: Model Answer Repository */}
          {answerMode === 'model_answer' && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-subtle space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-dark-700 uppercase flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" /> আদর্শ কাঠামোবদ্ধ মডেল উত্তর (Model Answer)
                </span>
                <Badge variant="brand" size="xs">
                  VERIFIED BY BPSC TOPPERS
                </Badge>
              </div>

              <div className="text-xs sm:text-sm text-dark-800 leading-relaxed space-y-3 whitespace-pre-line font-sans p-4 bg-surface-50/50 rounded-xl border border-surface-200">
                {selectedQuestion.modelAnswerBn}
              </div>

              {selectedQuestion.recommendedDiagramName && (
                <div className="p-3 bg-brand-50/50 rounded-lg border border-brand-200 text-xs text-brand-900 flex items-center justify-between">
                  <span className="font-mono">
                    প্রস্তাবিত ডায়াগ্রাম: <strong>{selectedQuestion.recommendedDiagramName}</strong>
                  </span>
                  <Badge variant="dark" size="xs">
                    ডায়াগ্রাম লাইব্রেরি
                  </Badge>
                </div>
              )}
            </div>
          )}

          {/* Mode 2: Candidate Submission & AI Rubric Evaluation */}
          {answerMode === 'write_submit' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-subtle space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-dark-900 uppercase">
                    আপনার উত্তর টাইপ করুন অথবা টেস্ট ড্রাফট পেস্ট করুন
                  </label>
                  <span className="text-[11px] font-mono text-dark-400">
                    শব্দ সংখ্যা: {candidateText.trim() ? candidateText.trim().split(/\s+/).length : 0}
                  </span>
                </div>

                <textarea
                  rows={8}
                  value={candidateText}
                  onChange={(e) => setCandidateText(e.target.value)}
                  placeholder="এখানে ভূমিকা, মূল বিশ্লেষণ, প্রাসঙ্গিক উপাত্ত ও উপসংহারের ধারাবাহিকতায় আপনার লিখিত উত্তর উপস্থাপন করুন..."
                  className="w-full p-4 rounded-xl border border-surface-200 text-sm text-dark-900 font-sans focus:outline-none focus:border-brand-500 resize-none leading-relaxed"
                />

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <button
                    onClick={() =>
                      setCandidateText(
                        `ভূমিকা: সাম্প্রতিক বৈশ্বিক কারণে মূল্যস্ফীতি বৃদ্ধি পেয়েছে।\n১. সংকোচনমূলক মুদ্রানীতি: বাংলাদেশ ব্যাংক রেপো রেট বৃদ্ধি করে তারল্য সংকুচিতকরণ করেছে।\n২. ক্রলিং পেগ ব্যান্ড ব্যবস্থার মাধ্যমে বিনিময় হার সমন্বয় ও এলসি মার্জিন বৃদ্ধি করা হয়েছে।\nউপসংহার: সমন্বিত ফিসকাল ও মনিটরি নীতির মাধ্যমে মূল্য স্থিতিশীলতা অর্জন সম্ভব।`
                      )
                    }
                    className="text-xs font-mono text-brand-700 hover:underline"
                  >
                    ডেমো খসড়া অটো-ফিল করুন
                  </button>

                  <Button
                    size="md"
                    onClick={handleSubmitAnswer}
                    isLoading={isSubmitting}
                    disabled={!candidateText.trim()}
                    icon={<Send className="w-4 h-4" />}
                  >
                    {isSubmitting ? 'AI মূল্যায়ন চলছে...' : 'AI মূল্যায়নের জন্য জমা দিন'}
                  </Button>
                </div>
              </div>

              {/* AI Evaluation Report */}
              {latestSubmission && (
                <div className="bg-dark-900 text-white rounded-2xl border border-dark-800 p-6 shadow-xl space-y-5 animate-slide-up">
                  <div className="flex items-center justify-between pb-4 border-b border-dark-800">
                    <div>
                      <span className="text-xs font-mono text-brand-400 font-bold uppercase">
                        AI RUBRIC PRE-EVALUATION REPORT
                      </span>
                      <h3 className="text-base font-bold text-white mt-0.5">
                        লিখিত স্ক্রিপ্ট মূল্যায়ন ও স্কোর প্রাক্কলন
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-extrabold font-mono text-brand-400">
                        {latestSubmission.aiScoreEstimate} / {selectedQuestion.marks}
                      </span>
                      <p className="text-[10px] text-dark-400 font-mono">আনুমানিক স্কোর</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <ProgressBar
                      label="কাঠামো ও উপস্থাপনা (Structure Rating)"
                      value={latestSubmission.aiFeedback.structureRating}
                      variant="brand"
                    />

                    <div className="space-y-2 pt-2">
                      <div className="text-xs font-mono text-dark-300 font-bold uppercase">
                        উত্তরের শক্তিমত্তা (Strengths):
                      </div>
                      <ul className="space-y-1 text-xs text-brand-300">
                        {latestSubmission.aiFeedback.strengths.map((s, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="text-xs font-mono text-dark-300 font-bold uppercase">
                        উন্নতির সুযোগ ও পরামর্শ (Actionable Advice):
                      </div>
                      <p className="text-xs text-dark-300 leading-relaxed bg-dark-800/80 p-3 rounded-lg border border-dark-700">
                        {latestSubmission.aiFeedback.actionableAdvice}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
