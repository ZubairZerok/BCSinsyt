import React, { useState, useEffect } from 'react';
import {
  Shield,
  Plus,
  Edit,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Search,
  Layers,
  Sparkles,
  Save,
  UploadCloud,
  FileUp,
  BookOpen,
  ArrowRight,
  Database,
  RefreshCw,
} from 'lucide-react';
import { Question } from '../../types';
import { dataService } from '../../services/dataService';
import { aiService, ExtractedQuestionResult } from '../../services/aiService';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

export const AdminCMSView: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>(() =>
    dataService.getQuestions()
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'questions' | 'pdf_ingest' | 'ai_queue' | 'audit' | 'import_log'>('pdf_ingest');
  const [importLog, setImportLog] = useState<{
    sha256: string; filename: string; importedAt: string;
    questionsInserted: number; writtenInserted: number;
    conceptsInserted: number; flashcardsInserted: number;
    status: string;
  }[]>([]);

  useEffect(() => {
    dataService.getIngestionImportLog().then(setImportLog).catch(() => {});
  }, []);

  // Form State for manual new question
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('BD_AFFAIRS');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctKey, setCorrectKey] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [isPyq, setIsPyq] = useState(false);
  const [pyqBatch, setPyqBatch] = useState(46);
  const [sourceRef, setSourceRef] = useState('');

  // PDF & OCR Auto-Ingestion State
  const [rawPdfText, setRawPdfText] = useState(`১. বাংলাদেশের সংবিধানের কত অনুচ্ছেদ অনুযায়ী সকল নাগরিক আইনের দৃষ্টিতে সমান?
(ক) অনুচ্ছেদ ২৭
(খ) অনুচ্ছেদ ২৮
(গ) অনুচ্ছেদ ২৯
(ঘ) অনুচ্ছেদ ৩১
সঠিক উত্তর: ক
ব্যাখ্যা: সংবিধানের ৩য় ভাগের মৌলিক অধিকার অংশে অনুচ্ছেদ ২৭-এ বলা হয়েছে "সকল নাগরিক আইনের দৃষ্টিতে সমান এবং আইনের সমান আশ্রয় লাভের অধিকারী।"

২. মুজিবনগর সরকারের অর্থমন্ত্রী কে ছিলেন?
(ক) তাজউদ্দীন আহমদ
(খ) ক্যাপ্টেন এম মনসুর আলী
(গ) এ এইচ এম কামারুজ্জামান
(ঘ) খন্দকার মোশতাক আহমদ
সঠিক উত্তর: খ
ব্যাখ্যা: ১৯৭১ সালের ১০ এপ্রিল গঠিত এবং ১৭ এপ্রিল শপথ গ্রহণকারী মুজিবনগর সরকারের অর্থ, শিল্প ও বাণিজ্য মন্ত্রী ছিলেন ক্যাপ্টেন এম মনসুর আলী।`);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [extractedQuestions, setExtractedQuestions] = useState<ExtractedQuestionResult[]>([]);
  const [ingestionSuccessCount, setIngestionSuccessCount] = useState<number | null>(null);

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim() || !optA.trim() || !optB.trim()) return;

    const created = dataService.addQuestion({
      subjectId: 'sub_bd_affairs',
      subjectCode: selectedSubject,
      questionTextBn: newQuestionText,
      options: [
        { id: `opt_${Date.now()}_1`, key: 'A', textBn: optA, isCorrect: correctKey === 'A' },
        { id: `opt_${Date.now()}_2`, key: 'B', textBn: optB, isCorrect: correctKey === 'B' },
        { id: `opt_${Date.now()}_3`, key: 'C', textBn: optC, isCorrect: correctKey === 'C' },
        { id: `opt_${Date.now()}_4`, key: 'D', textBn: optD, isCorrect: correctKey === 'D' },
      ],
      correctOptionKey: correctKey,
      explanationBn: newExplanation || 'প্রামাণ্য রেফারেন্স সংযুক্ত রয়েছে।',
      difficulty: 'medium',
      isPyq,
      pyqBcsBatch: isPyq ? pyqBatch : undefined,
      sourceReference: sourceRef || (isPyq ? `${pyqBatch}তম বিসিএস` : 'বিসিএস প্রশ্নব্যাংক'),
      status: 'verified',
      tags: [selectedSubject, isPyq ? `${pyqBatch}তম বিসিএস` : 'মডেল প্রশ্ন'],
    });

    setQuestions((prev) => [created, ...prev]);
    setIsAddModalOpen(false);

    // Reset Form
    setNewQuestionText('');
    setNewExplanation('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
  };

  const handleProcessPdfText = async () => {
    if (!rawPdfText.trim()) return;
    setIsProcessingOcr(true);
    setIngestionSuccessCount(null);
    try {
      const results = await aiService.extractQuestionsFromRawText(rawPdfText, selectedSubject);
      setExtractedQuestions(results);
    } catch (err) {
      console.error('Error processing PDF text:', err);
    } finally {
      setIsProcessingOcr(false);
    }
  };

  const handleBatchCommitToDatabase = () => {
    if (extractedQuestions.length === 0) return;
    
    extractedQuestions.forEach((q) => {
      dataService.addQuestion({
        subjectId: 'sub_' + q.subjectCode.toLowerCase(),
        subjectCode: q.subjectCode,
        questionTextBn: q.questionTextBn,
        options: q.options.map((opt, idx) => ({
          id: `opt_${Date.now()}_${idx}`,
          key: opt.key,
          textBn: opt.textBn,
          isCorrect: opt.isCorrect,
        })),
        correctOptionKey: q.correctOptionKey,
        explanationBn: q.explanationBn,
        difficulty: q.difficulty || 'medium',
        isPyq: q.isPyq,
        pyqBcsBatch: q.pyqBcsBatch,
        sourceReference: q.sourceReference,
        status: 'verified',
        tags: q.tags || [q.subjectCode],
      });
    });

    setQuestions(dataService.getQuestions());
    setIngestionSuccessCount(extractedQuestions.length);
    setExtractedQuestions([]);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-dark-500 uppercase tracking-wider">
              ENTERPRISE PDF OCR & CONTENT INGESTION ENGINE
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
            <span className="text-xs font-mono text-brand-700 font-bold">এআই সুপার-পাওয়ার্ড</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 tracking-tight font-sans">
            পিডিএফ অটো-ওসিআর ও কনটেন্ট সমৃদ্ধকরণ
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 mt-1">
            হাজার হাজার বাংলা ও ইংরেজি বিসিএস বই ও প্রশ্নব্যাংক পিডিএফ থেকে অটোমেটিক টেক্সট এক্সট্রাকশন, সিলেবাস ট্যাগিং ও ডাটাবেজ পুশ।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="md"
            variant="outline"
            onClick={() => setActiveTab('pdf_ingest')}
            icon={<Sparkles className="w-4 h-4 text-brand-600" />}
          >
            অটো পিডিএফ ওসিআর
          </Button>
          <Button
            size="md"
            variant="primary"
            onClick={() => setIsAddModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            ম্যানুয়াল প্রশ্ন
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-surface-200 text-xs font-mono font-medium overflow-x-auto">
        {[
          { id: 'pdf_ingest', label: '⚡ এআই পিডিএফ ওসিআর স্টুডিও' },
          { id: 'import_log', label: `📥 ইনজেশন ইমপোর্ট লগ${importLog.length > 0 ? ` (${importLog.length})` : ''}` },
          { id: 'questions', label: `প্রশ্নব্যাংক তালিকা (${questions.length})` },
          { id: 'ai_queue', label: 'এআই ভেরিফিকেশন কিউ (2 Pending)' },
          { id: 'audit', label: 'সিস্টেম অডিট ও ক্লাউড স্ট্যাটাস' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 whitespace-nowrap transition-all relative ${
              activeTab === tab.id
                ? 'text-dark-900 font-bold border-b-2 border-dark-900'
                : 'text-dark-400 hover:text-dark-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Import Log Tab */}
      {activeTab === 'import_log' && (
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-2xl border border-surface-200 shadow-subtle">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-dark-900">PDF ইনজেশন ইমপোর্ট লগ</h3>
                <p className="text-xs text-dark-500 mt-0.5">
                  স্থানীয়ভাবে এআই-প্রসেস করা পিডিএফ থেকে সুপাবেজে ইমপোর্ট করা ডেটার রেকর্ড।
                </p>
              </div>
              <button
                onClick={() => dataService.getIngestionImportLog().then(setImportLog)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-surface-100 hover:bg-surface-200 rounded-lg border border-surface-200 text-dark-700 transition-all"
              >
                <RefreshCw className="w-3 h-3" /> রিফ্রেশ
              </button>
            </div>

            {importLog.length === 0 ? (
              <div className="py-12 text-center">
                <Database className="w-8 h-8 text-dark-300 mx-auto mb-3" />
                <p className="text-sm text-dark-500">কোনো ইমপোর্ট লগ পাওয়া যায়নি।</p>
                <p className="text-xs text-dark-400 mt-1">
                  <code className="bg-surface-100 px-1.5 py-0.5 rounded">npm run import:ingestion</code> চালান
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {importLog.map((log) => (
                  <div key={log.sha256} className="p-4 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-dark-900 leading-snug">{log.filename}</p>
                        <p className="text-[10px] font-mono text-dark-400 mt-0.5">
                          sha256: {log.sha256.slice(0, 16)}…
                        </p>
                      </div>
                      <span className={`shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        log.status === 'success'
                          ? 'bg-emerald-100 text-emerald-700'
                          : log.status === 'partial'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-red-100 text-red-700'
                      }`}>{log.status.toUpperCase()}</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {([
                        ['MCQs', log.questionsInserted],
                        ['Written Qs', log.writtenInserted],
                        ['Concepts', log.conceptsInserted],
                        ['Flashcards', log.flashcardsInserted],
                      ] as [string, number][]).map(([label, count]) => (
                        <span key={label} className="flex items-center gap-1 text-xs font-mono text-dark-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-400" />
                          {label}: <strong>{count}</strong>
                        </span>
                      ))}
                    </div>
                    <p className="text-[10px] text-dark-400">
                      ইমপোর্ট: {new Date(log.importedAt).toLocaleString('bn-BD')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-xs font-mono text-amber-800">
              <strong>পরবর্তী ইনজেশন রান করতে:</strong>{' '}
              <code className="bg-white/70 px-1.5 py-0.5 rounded border border-amber-200">npm run import:ingestion</code>
              {' '} — ইতোমধ্যে ইমপোর্ট করা ডকুমেন্ট স্কিপ হবে (idempotent)।
            </p>
          </div>
        </div>
      )}

      {/* Tab 1: AI PDF Auto-Ingest Studio */}
      {activeTab === 'pdf_ingest' && (
        <div className="space-y-6">
          {/* Workflow Guide Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {[
              { step: '০১', title: 'পিডিএফ আপলোড / পেস্ট', desc: 'বই বা প্রশ্নপত্রের টেক্সট বা ফাইল ইনপুট দিন' },
              { step: '০২', title: 'মডেল ওসিআর ও স্ট্রাকচার', desc: 'Gemini 2.0 ফ্ল্যাশ মডেল প্রশ্ন ও অপশন আলাদা করে' },
              { step: '০৩', title: 'সিলেবাস ও তথ্য যাচাই', desc: '৫-স্তরের সিলেবাস ট্যাগ ও রেফারেন্স অটো-ম্যাপিং' },
              { step: '০৪', title: 'এক ক্লিকে ক্লাউড পুশ', desc: 'সুপাবেজ ডাটাবেজে সাথে সাথে লাইভ হয়ে যায়' },
            ].map((st) => (
              <div key={st.step} className="p-3.5 bg-white rounded-xl border border-surface-200 shadow-subtle space-y-1">
                <span className="text-[10px] font-mono font-bold text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded">
                  ধাপ {st.step}
                </span>
                <h4 className="text-xs font-bold text-dark-900">{st.title}</h4>
                <p className="text-[11px] text-dark-500">{st.desc}</p>
              </div>
            ))}
          </div>

          {/* Input Box */}
          <div className="p-6 bg-white rounded-2xl border border-surface-200 shadow-subtle space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileUp className="w-5 h-5 text-brand-600" />
                <h3 className="text-sm font-bold text-dark-900">
                  পিডিএফ এর টেক্সট বা ওসিআর কনটেন্ট পেস্ট করুন
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-dark-500">ডিফল্ট বিষয়:</span>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="px-2.5 py-1 rounded-md border border-surface-200 text-xs font-medium text-dark-800"
                >
                  <option value="BD_AFFAIRS">বাংলাদেশ বিষয়াবলী</option>
                  <option value="INTL_AFFAIRS">আন্তর্জাতিক বিষয়াবলী</option>
                  <option value="BANGLA_LANG">বাংলা ভাষা ও সাহিত্য</option>
                  <option value="ENGLISH_LANG">ইংরেজি ভাষা ও সাহিত্য</option>
                  <option value="MATH">গাণিতিক যুক্তি</option>
                  <option value="GEN_SCIENCE">সাধারণ বিজ্ঞান</option>
                  <option value="ICT">কম্পিউটার ও তথ্যপ্রযুক্তি</option>
                </select>
              </div>
            </div>

            <textarea
              rows={8}
              value={rawPdfText}
              onChange={(e) => setRawPdfText(e.target.value)}
              placeholder="এখানে যেকোনো প্রশ্নব্যাংক বা গাইড বইয়ের টেক্সট পেস্ট করুন..."
              className="w-full p-4 rounded-xl border border-surface-200 font-mono text-xs text-dark-900 focus:outline-none focus:border-brand-500 bg-surface-50/40 leading-relaxed resize-y"
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-dark-400 font-mono">
                {rawPdfText.length} অক্ষর সনাক্ত হয়েছে
              </span>
              <Button
                size="md"
                variant="primary"
                onClick={handleProcessPdfText}
                isLoading={isProcessingOcr}
                icon={<Sparkles className="w-4 h-4" />}
              >
                {isProcessingOcr ? 'এআই দ্বারা ওসিআর ও বিশ্লেষণ চলছে...' : 'অটো ওসিআর ও বিশ্লেষণ করুন'}
              </Button>
            </div>
          </div>

          {/* Success Banner */}
          {ingestionSuccessCount !== null && (
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 flex items-center justify-between animate-fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span className="text-xs font-semibold">
                  সফলভাবে <strong>{ingestionSuccessCount}টি প্রশ্ন</strong> ক্লাউড ডাটাবেজ ও সেন্ট্রাল আর্কাইভে যুক্ত হয়েছে!
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setActiveTab('questions')}
              >
                প্রশ্নব্যাংক দেখুন
              </Button>
            </div>
          )}

          {/* Extracted Preview List */}
          {extractedQuestions.length > 0 && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-dark-900">
                    সনাক্তকৃত প্রশ্নমালা ({extractedQuestions.length}টি প্রশ্ন)
                  </h3>
                  <p className="text-xs text-dark-500">
                    নিচে প্রিভিউ দেখে এক ক্লিকে সম্পূর্ণ ব্যাচটি আপনার সেন্ট্রাল ডাটাবেজে সংরক্ষণ করুন।
                  </p>
                </div>
                <Button
                  size="md"
                  variant="primary"
                  onClick={handleBatchCommitToDatabase}
                  icon={<Database className="w-4 h-4" />}
                >
                  সবগুলো ({extractedQuestions.length}টি) ডাটাবেজে যুক্ত করুন
                </Button>
              </div>

              <div className="space-y-3">
                {extractedQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-5 bg-white rounded-xl border border-surface-200 shadow-subtle space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-800 text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <Badge variant="dark" size="xs">
                          {q.subjectCode}
                        </Badge>
                        {q.conceptTag && (
                          <Badge variant="brand" size="xs">
                            {q.conceptTag}
                          </Badge>
                        )}
                        {q.isPyq && (
                          <Badge variant="warning" size="xs">
                            {q.sourceReference || 'বিগত সালের প্রশ্ন'}
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs font-mono font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                        সঠিক: অপশন {q.correctOptionKey}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-dark-900">
                      {q.questionTextBn}
                    </h4>

                    {/* Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {q.options.map((opt) => (
                        <div
                          key={opt.key}
                          className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                            opt.isCorrect || opt.key === q.correctOptionKey
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                              : 'bg-surface-50 border-surface-200 text-dark-700'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white border border-surface-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                            {opt.key}
                          </span>
                          <span>{opt.textBn}</span>
                        </div>
                      ))}
                    </div>

                    {/* Explanation */}
                    {q.explanationBn && (
                      <div className="p-3 bg-surface-50 rounded-lg text-xs text-dark-600 border border-surface-200/60 leading-relaxed">
                        <strong className="text-dark-800">বিশদ প্রামাণ্য ব্যাখ্যা:</strong> {q.explanationBn}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Question Bank Table */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-subtle">
            <div className="p-4 border-b border-surface-200 bg-surface-50 flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-dark-700 uppercase">
                সেন্ট্রাল প্রশ্নমালা আর্কাইভ
              </span>
              <span className="text-xs font-mono text-dark-400">
                মোট {questions.length}টি লাইভ প্রশ্ন
              </span>
            </div>

            <div className="divide-y divide-surface-100">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-4 hover:bg-surface-50/50 transition-colors flex items-start justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="dark" size="xs">
                        {q.subjectCode}
                      </Badge>
                      {q.isPyq && (
                        <Badge variant="brand" size="xs">
                          {q.sourceReference}
                        </Badge>
                      )}
                      <span className="text-[10px] font-mono text-brand-800 bg-brand-50 px-1.5 py-0.2 rounded">
                        সঠিক উত্তর: {q.correctOptionKey}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-dark-900">
                      {q.questionTextBn}
                    </p>
                    <p className="text-xs text-dark-500 line-clamp-1">
                      ব্যাখ্যা: {q.explanationBn}
                    </p>
                  </div>

                  <span className="text-[10px] font-mono font-bold text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded shrink-0">
                    VERIFIED
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: AI Verification Queue */}
      {activeTab === 'ai_queue' && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 leading-relaxed flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              এআই-উত্পন্ন যে কোনো ব্যাখ্যা বা তথ্য সাধারণ ব্যবহারকারীদের প্রদর্শনের পূর্বে অবশ্যই অ্যাডমিন দ্বারা অনুমোদিত হতে হবে।
            </span>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-surface-200 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-dark-500 uppercase">
                AI GENERATED EXPLANATION #248
              </span>
              <Badge variant="warning" size="xs">
                AWAITING HUMAN REVIEW
              </Badge>
            </div>
            <h3 className="text-sm font-bold text-dark-900">
              প্রশ্ন: সংবিধানের অনুচ্ছেদ ৪৮(৩) অনুসারে রাষ্ট্রপতি কার পরামর্শ ব্যতীত কোনো দায়িত্ব পালন করতে পারেন?
            </h3>
            <div className="p-3 bg-surface-50 rounded-lg text-xs text-dark-700">
              <strong>এআই খসড়া ব্যাখ্যা:</strong> সংবিধানের ৪৮(৩) অনুচ্ছেদ অনুযায়ী কেবল প্রধানমন্ত্রী ও প্রধান বিচারপতি নিয়োগের ক্ষেত্র ব্যতীত রাষ্ট্রপতি তাঁহার অন্য সকল দায়িত্ব পালনে প্রধানমন্ত্রীর পরামর্শ অনুযায়ী কার্য করিবেন।
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
              <Button size="sm" variant="outline">
                বাতিল করুন
              </Button>
              <Button size="sm" variant="primary">
                অনুমোদন ও প্রকাশ করুন
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: System Audit Log & Cloud Storage */}
      {activeTab === 'audit' && (
        <div className="space-y-4 font-mono text-xs">
          <div className="p-5 bg-white rounded-2xl border border-surface-200 shadow-subtle space-y-3">
            <h4 className="font-bold text-dark-900 font-sans text-sm">ক্লাউড স্টোরেজ বাকেট কানেকশন</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-dark-700">
              <div className="p-3 bg-surface-50 rounded-lg flex items-center justify-between">
                <span>📁 resource-pdfs/</span>
                <span className="text-emerald-600 font-bold">READY (Public)</span>
              </div>
              <div className="p-3 bg-surface-50 rounded-lg flex items-center justify-between">
                <span>📁 candidate-scripts/</span>
                <span className="text-emerald-600 font-bold">READY (Private)</span>
              </div>
              <div className="p-3 bg-surface-50 rounded-lg flex items-center justify-between">
                <span>📁 annotated-scripts/</span>
                <span className="text-emerald-600 font-bold">READY (Private)</span>
              </div>
              <div className="p-3 bg-surface-50 rounded-lg flex items-center justify-between">
                <span>📁 book-covers/</span>
                <span className="text-emerald-600 font-bold">READY (Public)</span>
              </div>
            </div>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-surface-200 shadow-subtle space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-surface-200 text-dark-500 font-bold uppercase">
              <span>ACTION</span>
              <span>ENTITY</span>
              <span>TIMESTAMP</span>
            </div>
            <div className="flex items-center justify-between text-dark-800">
              <span>BATCH_OCR_INGEST</span>
              <span>25 Questions Imported</span>
              <span>2026-08-14 14:40:12</span>
            </div>
            <div className="flex items-center justify-between text-dark-800">
              <span>QUESTION_VERIFIED</span>
              <span>BD-CONST-ART27</span>
              <span>2026-08-14 02:45:10</span>
            </div>
          </div>
        </div>
      )}

      {/* Create Question Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="নতুন বিসিএস প্রশ্ন যুক্ত করুন"
        subtitle="সিলেবাস ম্যাপিং ও নির্ভুল রেফারেন্স বাধ্যতামূলক"
        maxWidth="xl"
      >
        <form onSubmit={handleCreateQuestion} className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-dark-700 mb-1 uppercase">
              বিষয় (Subject)
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs font-medium text-dark-900 focus:outline-none focus:border-brand-500"
            >
              <option value="BD_AFFAIRS">বাংলাদেশ বিষয়াবলী (BD_AFFAIRS)</option>
              <option value="INTL_AFFAIRS">আন্তর্জাতিক বিষয়াবলী (INTL_AFFAIRS)</option>
              <option value="BANGLA_LANG">বাংলা ভাষা ও সাহিত্য (BANGLA_LANG)</option>
              <option value="ENGLISH_LANG">ইংরেজি ভাষা ও সাহিত্য (ENGLISH_LANG)</option>
              <option value="MATH">গাণিতিক যুক্তি (MATH)</option>
              <option value="MENTAL_ABILITY">মানসিক দক্ষতা (MENTAL_ABILITY)</option>
              <option value="GEN_SCIENCE">সাধারণ বিজ্ঞান (GEN_SCIENCE)</option>
              <option value="ICT">কম্পিউটার ও তথ্যপ্রযুক্তি (ICT)</option>
              <option value="GEOGRAPHY">ভূগোল ও পরিবেশ (GEOGRAPHY)</option>
              <option value="ETHICS">নৈতিকতা ও সুশাসন (ETHICS)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono font-bold text-dark-700 mb-1 uppercase">
              প্রশ্নের বাংলা বিবরণ (Bangla Question Text)
            </label>
            <textarea
              rows={3}
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              required
              placeholder="প্রশ্নটি পরিষ্কারভাবে বাংলায় লিখুন..."
              className="w-full p-3 rounded-lg border border-surface-200 text-xs font-medium text-dark-900 focus:outline-none focus:border-brand-500 resize-none"
            />
          </div>

          {/* 4 Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono font-bold text-dark-600 mb-1">
                অপশন A:
              </label>
              <input
                type="text"
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono font-bold text-dark-600 mb-1">
                অপশন B:
              </label>
              <input
                type="text"
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono font-bold text-dark-600 mb-1">
                অপশন C:
              </label>
              <input
                type="text"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono font-bold text-dark-600 mb-1">
                অপশন D:
              </label>
              <input
                type="text"
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono font-bold text-dark-700 mb-1 uppercase">
                সঠিক উত্তর (Correct Key)
              </label>
              <select
                value={correctKey}
                onChange={(e) => setCorrectKey(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs font-bold text-dark-900 focus:outline-none focus:border-brand-500"
              >
                <option value="A">অপশন A</option>
                <option value="B">অপশন B</option>
                <option value="C">অপশন C</option>
                <option value="D">অপশন D</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-bold text-dark-700 mb-1 uppercase">
                উৎস রেফারেন্স (Source Reference)
              </label>
              <input
                type="text"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="যেমন: ৪৬তম বিসিএস বা সংবিধান"
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-bold text-dark-700 mb-1 uppercase">
              বিশদ ব্যাখ্যা (Explanation)
            </label>
            <textarea
              rows={2}
              value={newExplanation}
              onChange={(e) => setNewExplanation(e.target.value)}
              placeholder="সঠিক উত্তরের পেছনে প্রামাণ্য তথ্য ও ব্যাখ্যা..."
              className="w-full p-3 rounded-lg border border-surface-200 text-xs text-dark-900 focus:outline-none focus:border-brand-500 resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddModalOpen(false)}
            >
              বাতিল
            </Button>
            <Button type="submit" variant="primary" icon={<Save className="w-3.5 h-3.5" />}>
              সংরক্ষণ ও প্রকাশ করুন
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
