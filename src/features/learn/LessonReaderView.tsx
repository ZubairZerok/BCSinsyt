import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  FileText,
  RotateCcw,
  Sparkles,
  Type,
  Sun,
  Moon,
  Coffee,
  Check,
  ChevronRight,
  TrendingUp,
  HelpCircle,
  Share2,
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { Lesson, Flashcard } from '../../types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { SyllabusTree } from './components/SyllabusTree';
import { LessonNotesDrawer } from './components/LessonNotesDrawer';
import { clsx } from 'clsx';
import confetti from 'canvas-confetti';

export const LessonReaderView: React.FC = () => {
  const { subjectCode = 'BANGLA', lessonSlug = '' } = useParams();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [curriculum, setCurriculum] = useState(() => dataService.getCurriculum(subjectCode));
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);

  // Reading mode state
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('large');
  const [themeMode, setThemeMode] = useState<'default' | 'sepia' | 'dark'>('default');

  // Interactive Quiz state
  const [userQuizAnswers, setUserQuizAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  // Interactive Flashcard Carousel in Lesson
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Track start time for reading duration telemetry
  const [studyStartTime] = useState<number>(Date.now());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    Promise.all([
      dataService.getCurriculumFromSupabase(subjectCode),
      dataService.getLessonFromSupabase(subjectCode, lessonSlug),
      dataService.getFlashcardsFromSupabase(),
    ]).then(([curr, l, allCards]) => {
      if (!isMounted) return;
      setCurriculum(curr);
      if (l) {
        setLesson(l);
        setIsBookmarked(!!l.isBookmarked);
        setIsCompleted(!!l.isCompleted);

        // Load related flashcards
        const relatedCards = (allCards || []).filter((c) =>
          l.relatedConceptTags.some((tag) => c.conceptTitleBn.includes(tag) || tag.includes(c.conceptId) || c.conceptId === l.id)
        );
        setFlashcards(relatedCards.length > 0 ? relatedCards : (allCards || []).slice(0, 4));
      }
      setIsLoading(false);
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    // Reset quiz
    setUserQuizAnswers({});
    setQuizSubmitted(false);
    setIsCardFlipped(false);
    setActiveCardIndex(0);

    return () => { isMounted = false; };
  }, [subjectCode, lessonSlug]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-dark-500">ডিজিটাল পাঠ্যবই লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <BookOpen className="w-12 h-12 text-dark-300 mx-auto" />
        <h2 className="text-lg font-bold text-dark-900">পাঠটি ডাটাবেজে পাওয়া যায়নি</h2>
        <p className="text-xs text-dark-500">সিলেবাস সূচিপত্রে ফিরে যান।</p>
        <Button variant="primary" onClick={() => navigate(`/learn/${subjectCode}`)}>
          সিলেবাসে ফিরুন
        </Button>
      </div>
    );
  }

  const handleToggleBookmark = () => {
    const nextState = dataService.toggleLessonBookmark(lesson.id);
    setIsBookmarked(nextState);
  };

  const handleMarkComplete = () => {
    const elapsedSeconds = Math.round((Date.now() - studyStartTime) / 1000);
    dataService.saveLessonCompletion(lesson.id, Math.max(elapsedSeconds, 60));
    setIsCompleted(true);

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#059669', '#10B981', '#F59E0B'],
    });
  };

  const handleSelectQuizOption = (questionId: string, optionKey: 'A' | 'B' | 'C' | 'D') => {
    if (quizSubmitted) return;
    setUserQuizAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
  };

  const handleSubmitQuiz = () => {
    if (!lesson.checkpointQuiz || lesson.checkpointQuiz.length === 0) return;
    let score = 0;
    lesson.checkpointQuiz.forEach((q) => {
      const correctOpt = q.options.find((o) => o.isCorrect)?.key;
      if (userQuizAnswers[q.id] === correctOpt) {
        score++;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    dataService.submitLessonQuiz(lesson.id, score, lesson.checkpointQuiz.length);

    if (score === lesson.checkpointQuiz.length) {
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
    }
  };

  // Find next lesson
  const allLessons = curriculum?.units ? curriculum.units.flatMap((u) => u.subtopics.flatMap((st) => st.lessons)) : [];
  const currentIdx = allLessons.findIndex((l) => l.id === lesson.id || l.slug === lesson.slug);
  const nextLesson = currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;

  // Theme styles
  const themeClasses = {
    default: 'bg-white text-dark-900',
    sepia: 'bg-[#FBF0D9] text-[#433422] border-[#E8D7B8]',
    dark: 'bg-[#18181B] text-[#F4F4F5] border-[#27272A]',
  }[themeMode];

  const fontClasses = {
    normal: 'text-sm leading-relaxed',
    large: 'text-base leading-loose',
    xlarge: 'text-lg leading-loose',
  }[fontSize];

  const effectiveSubjectCode = lesson.subjectCode || subjectCode || 'BANGLA';
  const subjectDisplayName = curriculum?.nameBn || effectiveSubjectCode;

  return (
    <div className={clsx('min-h-screen transition-colors duration-200', themeMode === 'sepia' && 'bg-[#F4ECE1]', themeMode === 'dark' && 'bg-[#09090B]')}>
      {/* Top Reading Navigation Bar */}
      <header className="sticky top-0 z-20 backdrop-blur-md bg-white/90 border-b border-surface-200 px-4 py-3 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          {/* Left: Breadcrumbs */}
          <div className="flex items-center gap-2 text-xs font-mono text-dark-500 truncate min-w-0">
            <Link to="/learn" className="hover:text-dark-900 transition-colors shrink-0">
              সিলেবাস
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-dark-300" />
            <Link to={`/learn/${effectiveSubjectCode}`} className="hover:text-dark-900 transition-colors font-bold text-dark-800 shrink-0">
              {subjectDisplayName}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-dark-300" />
            <span className="truncate text-dark-400 max-w-[200px] sm:max-w-xs">
              {lesson.titleBn}
            </span>
          </div>

          {/* Right: Controls (Font, Theme, Notes, Bookmark) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Font scale toggle */}
            <div className="hidden sm:flex items-center bg-surface-100 rounded-lg p-0.5 border border-surface-200 text-xs font-mono">
              <button
                onClick={() => setFontSize('normal')}
                className={clsx('px-2 py-0.5 rounded font-bold transition-all', fontSize === 'normal' ? 'bg-white shadow-2xs text-dark-900' : 'text-dark-500')}
              >
                A
              </button>
              <button
                onClick={() => setFontSize('large')}
                className={clsx('px-2 py-0.5 rounded font-bold transition-all', fontSize === 'large' ? 'bg-white shadow-2xs text-dark-900' : 'text-dark-500')}
              >
                A+
              </button>
              <button
                onClick={() => setFontSize('xlarge')}
                className={clsx('px-2 py-0.5 rounded font-bold transition-all', fontSize === 'xlarge' ? 'bg-white shadow-2xs text-dark-900' : 'text-dark-500')}
              >
                A++
              </button>
            </div>

            {/* Reading Theme Toggle */}
            <div className="flex items-center bg-surface-100 rounded-lg p-0.5 border border-surface-200">
              <button
                onClick={() => setThemeMode('default')}
                title="সাধারণ থিম"
                className={clsx('p-1 rounded transition-all', themeMode === 'default' ? 'bg-white text-dark-900 shadow-2xs' : 'text-dark-400')}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setThemeMode('sepia')}
                title="সেপিয়া রিডার"
                className={clsx('p-1 rounded transition-all', themeMode === 'sepia' ? 'bg-[#FBF0D9] text-[#78350F] shadow-2xs' : 'text-dark-400')}
              >
                <Coffee className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setThemeMode('dark')}
                title="ডার্ক মোড"
                className={clsx('p-1 rounded transition-all', themeMode === 'dark' ? 'bg-dark-900 text-brand-400 shadow-2xs' : 'text-dark-400')}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Notes Button */}
            <button
              onClick={() => setIsNotesOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono bg-surface-100 hover:bg-surface-200 text-dark-700 rounded-lg border border-surface-200 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-brand-600" />
              <span className="hidden sm:inline">নোট</span>
            </button>

            {/* Bookmark Toggle */}
            <button
              onClick={handleToggleBookmark}
              className={clsx(
                'p-1.5 rounded-lg border transition-all',
                isBookmarked
                  ? 'bg-brand-50 border-brand-300 text-brand-700'
                  : 'bg-surface-100 border-surface-200 text-dark-400 hover:text-dark-800'
              )}
              title="বুকমার্ক করুন"
            >
              <Bookmark className={clsx('w-3.5 h-3.5', isBookmarked && 'fill-brand-600')} />
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Layout */}
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Interactive Digital Textbook Reader (8 cols) */}
        <main className="lg:col-span-8 space-y-8">
          {/* Lesson Hero Card */}
          <div className={clsx('p-6 sm:p-8 rounded-3xl border shadow-card space-y-4', themeClasses)}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold bg-dark-900 text-brand-400 px-2 py-0.5 rounded uppercase">
                  {lesson.subjectCode}
                </span>
                {lesson.importanceLevel === 'high_yield' && (
                  <span className="flex items-center gap-1 text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded">
                    <Flame className="w-3 h-3 text-amber-600 fill-amber-500" />
                    <span>HIGH-YIELD TOPIC</span>
                  </span>
                )}
                {lesson.pyqCount > 0 && (
                  <span className="text-[10px] font-mono text-dark-500 bg-surface-100 border border-surface-200 px-2 py-0.5 rounded">
                    🎯 {lesson.pyqCount}টি বিসিএস প্রশ্ন
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-dark-400">
                <Clock className="w-3.5 h-3.5" />
                <span>পড়ার সময়: {lesson.readTimeMinutes} মিনিট</span>
              </div>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-sans text-dark-900 leading-tight">
                {lesson.titleBn}
              </h1>
              {lesson.subtitleBn && (
                <p className="text-sm sm:text-base text-dark-500 font-sans mt-1.5 font-medium">
                  {lesson.subtitleBn}
                </p>
              )}
            </div>

            {/* Trend Alert Banner if available */}
            {lesson.trendAlert && (
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                  <span>পরীক্ষার প্রশ্ন ট্রেন্ড আপডেট:</span>
                </div>
                <p className="text-amber-800 dark:text-amber-200 text-[11px] leading-relaxed">
                  {lesson.trendAlert.messageBn} <span className="opacity-80">({lesson.trendAlert.evidenceBn})</span>
                </p>
              </div>
            )}
          </div>

          {/* Long-form Article Content */}
          <article className={clsx('p-6 sm:p-10 rounded-3xl border shadow-card space-y-6', themeClasses, fontClasses)}>
            <div className="prose prose-slate max-w-none space-y-6 font-sans">
              {lesson.contentMarkdown.split('\n\n').map((paragraph, idx) => {
                if (paragraph.startsWith('### ')) {
                  return (
                    <h3 key={idx} className="text-lg sm:text-xl font-bold text-dark-900 pt-4 border-b border-surface-200/80 pb-2">
                      {paragraph.replace('### ', '')}
                    </h3>
                  );
                }
                if (paragraph.startsWith('#### ')) {
                  return (
                    <h4 key={idx} className="text-base font-bold text-dark-800 pt-2">
                      {paragraph.replace('#### ', '')}
                    </h4>
                  );
                }
                if (paragraph.startsWith('> ')) {
                  return (
                    <blockquote key={idx} className="p-4 bg-brand-50/60 border-l-4 border-brand-500 rounded-r-xl italic text-dark-800 my-4 text-sm font-sans">
                      {paragraph.replace('> ', '')}
                    </blockquote>
                  );
                }
                if (paragraph.startsWith('- ')) {
                  return (
                    <ul key={idx} className="space-y-1.5 list-disc pl-5 text-sm sm:text-base">
                      {paragraph.split('\n').map((line, liIdx) => (
                        <li key={liIdx} className="text-dark-700 leading-relaxed">
                          {line.replace('- ', '')}
                        </li>
                      ))}
                    </ul>
                  );
                }
                return (
                  <p key={idx} className="text-dark-800 text-sm sm:text-base leading-relaxed">
                    {paragraph}
                  </p>
                );
              })}
            </div>

            {/* Key Fact Tables */}
            {lesson.keyFactTables && lesson.keyFactTables.length > 0 && (
              <div className="space-y-4 pt-6">
                {lesson.keyFactTables.map((tbl, tIdx) => (
                  <div key={tIdx} className="bg-surface-50 p-4 sm:p-5 rounded-2xl border border-surface-200 space-y-3">
                    <h4 className="text-xs font-bold text-dark-900 uppercase font-mono tracking-wider flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                      <span>{tbl.title}</span>
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse font-sans">
                        <thead>
                          <tr className="bg-surface-200/70 border-b border-surface-300 text-dark-800 font-bold font-mono">
                            {tbl.headers.map((h, hIdx) => (
                              <th key={hIdx} className="p-2.5">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-surface-200">
                          {tbl.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-white/60 transition-colors">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="p-2.5 text-dark-700 leading-normal">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* BCS Focus Points Callouts */}
            {lesson.bcsFocusPoints && lesson.bcsFocusPoints.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                {lesson.bcsFocusPoints.map((focus, fIdx) => (
                  <div
                    key={fIdx}
                    className={clsx(
                      'p-4 rounded-2xl border space-y-2',
                      focus.type === 'preliminary'
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : 'bg-indigo-50/60 border-indigo-200 text-indigo-950'
                    )}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold font-mono uppercase">
                      <span className={clsx('w-2 h-2 rounded-full', focus.type === 'preliminary' ? 'bg-emerald-500' : 'bg-indigo-500')} />
                      <span>{focus.title}</span>
                    </div>
                    <ul className="space-y-1.5 text-xs">
                      {focus.points.map((pt, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2 leading-relaxed">
                          <span className="text-dark-400 mt-1">•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Mnemonics / Memory Tricks */}
            {lesson.mnemonics && lesson.mnemonics.length > 0 && (
              <div className="space-y-3 pt-4">
                {lesson.mnemonics.map((mnem, mIdx) => (
                  <div key={mIdx} className="p-4 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-purple-900 font-mono">
                      <span className="px-1.5 py-0.5 bg-purple-200/80 rounded text-[10px]">স্মৃতি সহায়ক ছন্দ</span>
                      <span>{mnem.title}</span>
                    </div>
                    <p className="text-sm font-bold text-purple-950 font-sans tracking-wide">
                      💡 "{mnem.memoryTrickBn}"
                    </p>
                    <p className="text-xs text-purple-800 font-sans">
                      {mnem.explanationBn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </article>

          {/* In-Lesson Spaced Revision Flashcards Carousel */}
          {flashcards.length > 0 && (
            <div className="p-6 bg-white rounded-3xl border border-surface-200 shadow-subtle space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-surface-100">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-brand-600" />
                  <h3 className="text-sm font-bold text-dark-900 font-sans">
                    ইন-লেসন মেমোরি রিভিশন ফ্ল্যাশকার্ড ({activeCardIndex + 1}/{flashcards.length})
                  </h3>
                </div>
                <Badge variant="brand" size="sm">
                  SMART REVISION
                </Badge>
              </div>

              {/* Flashcard Interactive View */}
              <div
                onClick={() => setIsCardFlipped(!isCardFlipped)}
                className="min-h-[160px] p-6 bg-surface-50 hover:bg-surface-100/80 rounded-2xl border border-surface-200 cursor-pointer flex flex-col justify-between transition-all select-none group text-center"
              >
                <div className="text-[10px] font-mono uppercase text-dark-400 font-bold">
                  {isCardFlipped ? 'উত্তর (Back side)' : 'প্রশ্ন / সংকেত (Front side - ক্লিক করে উল্টান)'}
                </div>

                <div className="py-4">
                  <p className="text-base sm:text-lg font-bold text-dark-900 font-sans">
                    {isCardFlipped ? flashcards[activeCardIndex].backBn : flashcards[activeCardIndex].frontBn}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-brand-700">
                  <span>ক্লিক করে উত্তর দেখুন</span>
                </div>
              </div>

              {/* Navigation Controls */}
              <div className="flex items-center justify-between pt-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={activeCardIndex === 0}
                  onClick={() => {
                    setActiveCardIndex((p) => p - 1);
                    setIsCardFlipped(false);
                  }}
                >
                  আগের কার্ড
                </Button>
                <span className="text-xs font-mono text-dark-400">
                  কার্ড {activeCardIndex + 1} / {flashcards.length}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={activeCardIndex === flashcards.length - 1}
                  onClick={() => {
                    setActiveCardIndex((p) => p + 1);
                    setIsCardFlipped(false);
                  }}
                >
                  পরের কার্ড
                </Button>
              </div>
            </div>
          )}

          {/* Past BCS Exam Questions (PYQ References) */}
          {lesson.relatedPyqs && lesson.relatedPyqs.length > 0 && (
            <div className="p-6 bg-white rounded-3xl border border-surface-200 shadow-subtle space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-surface-100">
                <HelpCircle className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-dark-900 font-sans">
                  বিগত বিসিএস প্রিলিমিনারি প্রশ্নাবলি (PYQ Archive)
                </h3>
              </div>

              <div className="space-y-3">
                {lesson.relatedPyqs.map((pyq, pIdx) => (
                  <div key={pIdx} className="p-4 bg-surface-50 rounded-2xl border border-surface-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold bg-dark-900 text-white px-2 py-0.5 rounded">
                        {pyq.bcsBatch}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-dark-900">
                      {pyq.questionText}
                    </p>
                    <div className="text-xs text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                      <strong>সঠিক উত্তর:</strong> {pyq.answerText}
                    </div>
                    {pyq.note && (
                      <p className="text-[11px] text-dark-500 font-sans">
                        💡 {pyq.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Checkpoint In-Lesson Quiz */}
          {lesson.checkpointQuiz && lesson.checkpointQuiz.length > 0 && (
            <div className="p-6 bg-white rounded-3xl border border-surface-200 shadow-subtle space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-surface-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-dark-900 font-sans">
                    পাঠ যাচাই কুইজ (Checkpoint Drill)
                  </h3>
                </div>
                {quizSubmitted && (
                  <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    স্কোর: {quizScore}/{lesson.checkpointQuiz.length}
                  </span>
                )}
              </div>

              <div className="space-y-6">
                {lesson.checkpointQuiz.map((q, qIdx) => {
                  const selectedKey = userQuizAnswers[q.id];
                  const correctKey = q.options.find((o) => o.isCorrect)?.key;

                  return (
                    <div key={q.id} className="space-y-3 p-4 bg-surface-50 rounded-2xl border border-surface-200">
                      <p className="text-xs font-bold text-dark-900">
                        {qIdx + 1}. {q.questionTextBn}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt) => {
                          const isSelected = selectedKey === opt.key;
                          const isCorrectOption = opt.isCorrect;

                          let btnClasses = 'border-surface-200 bg-white text-dark-800 hover:bg-surface-100';
                          if (quizSubmitted) {
                            if (isCorrectOption) {
                              btnClasses = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                            } else if (isSelected && !isCorrectOption) {
                              btnClasses = 'border-rose-400 bg-rose-50 text-rose-900';
                            }
                          } else if (isSelected) {
                            btnClasses = 'border-dark-900 bg-dark-900 text-white font-bold';
                          }

                          return (
                            <button
                              key={opt.key}
                              disabled={quizSubmitted}
                              onClick={() => handleSelectQuizOption(q.id, opt.key)}
                              className={clsx(
                                'p-3 rounded-xl border text-left text-xs transition-all flex items-center gap-2.5',
                                btnClasses
                              )}
                            >
                              <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center font-mono font-bold text-[10px] shrink-0">
                                {opt.key}
                              </span>
                              <span className="leading-snug">{opt.textBn}</span>
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <div className="p-3 bg-brand-50 rounded-xl border border-brand-200 text-xs text-brand-950 space-y-1 animate-fade-in">
                          <p className="font-bold text-[11px]">বিশদ ব্যাখ্যা:</p>
                          <p className="text-dark-700">{q.explanationBn}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!quizSubmitted ? (
                <Button
                  size="md"
                  variant="primary"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(userQuizAnswers).length < lesson.checkpointQuiz.length}
                  className="w-full"
                >
                  উত্তর জমা দিন ও মূল্যায়ন দেখুন
                </Button>
              ) : (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs text-emerald-900">
                  <span>✓ আপনার কুইজ ফলাফল সফলভাবে ডাটাবেজে সংরক্ষিত হয়েছে।</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setUserQuizAnswers({});
                      setQuizSubmitted(false);
                    }}
                  >
                    পুনরায় চেষ্টা করুন
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Bottom Completion & Navigation Bar */}
          <div className="p-6 bg-white rounded-3xl border border-surface-200 shadow-card flex flex-col sm:flex-row items-center justify-between gap-4">
            <Button
              size="lg"
              variant={isCompleted ? 'secondary' : 'primary'}
              onClick={handleMarkComplete}
              icon={isCompleted ? <Check className="w-4 h-4 text-emerald-600" /> : <CheckCircle2 className="w-4 h-4" />}
            >
              {isCompleted ? 'পড়া সম্পন্ন হয়েছে ✓' : 'পাঠ সমাপ্ত মার্ক করুন'}
            </Button>

            <div className="flex items-center gap-2">
              {prevLesson && (
                <Button
                  size="md"
                  variant="outline"
                  onClick={() => navigate(`/learn/${subjectCode}/${prevLesson.unitId}/${prevLesson.subtopicId}/${prevLesson.slug}`)}
                  icon={<ArrowLeft className="w-4 h-4" />}
                >
                  পূর্ববর্তী পাঠ
                </Button>
              )}
              {nextLesson && (
                <Button
                  size="md"
                  variant="primary"
                  onClick={() => navigate(`/learn/${subjectCode}/${nextLesson.unitId}/${nextLesson.subtopicId}/${nextLesson.slug}`)}
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  পরবর্তী পাঠ
                </Button>
              )}
            </div>
          </div>
        </main>

        {/* Right Column: Sticky Table of Contents (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="sticky top-20 space-y-6">
            <SyllabusTree
              curriculum={curriculum || undefined}
              activeLessonSlug={lesson.slug}
            />

            {/* Quick Practice Drill Card */}
            <div className="p-5 bg-surface-50 rounded-2xl border border-surface-200 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-dark-900">
                <Sparkles className="w-4 h-4 text-brand-600" />
                <span>টপিক ড্রিল পরীক্ষা</span>
              </div>
              <p className="text-dark-500 text-[11px]">
                এই পাঠ ও সম্পর্কিত কনসেপ্টের উপর ১০টি প্রশ্নের স্পিড ড্রিল দিন।
              </p>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => navigate('/practice')}
              >
                অনুশীলন টেস্ট শুরু করুন
              </Button>
            </div>
          </div>
        </aside>
      </div>

      {/* Study Notes Drawer */}
      <LessonNotesDrawer
        lessonId={lesson.id}
        lessonTitleBn={lesson.titleBn}
        isOpen={isNotesOpen}
        onClose={() => setIsNotesOpen(false)}
      />
    </div>
  );
};
