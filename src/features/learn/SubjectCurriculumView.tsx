import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ArrowLeft,
  Flame,
  Target,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  FileText,
  Clock,
  Layers,
  Search,
  Loader2,
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { SubjectCurriculum } from '../../data/curriculumData';
import { SyllabusIntelligence } from '../../types';
import { SyllabusTree } from './components/SyllabusTree';
import { SyllabusIntelligenceCard } from './components/SyllabusIntelligenceCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';

export const SubjectCurriculumView: React.FC = () => {
  const { subjectCode } = useParams<{ subjectCode: string }>();
  const navigate = useNavigate();
  const code = (subjectCode || 'BANGLA').toUpperCase();

  const [curriculum, setCurriculum] = useState<SubjectCurriculum | null>(null);
  const [intelligence, setIntelligence] = useState<SyllabusIntelligence | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      dataService.getCurriculumFromSupabase(code),
      dataService.getSyllabusIntelligenceFromSupabase(code),
    ]).then(([curr, intel]) => {
      if (isMounted) {
        setCurriculum(curr);
        setIntelligence(intel);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => { isMounted = false; };
  }, [code]);

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-4">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin mx-auto" />
        <p className="text-xs font-mono text-dark-500">সিলেবাস ও পাঠ্যক্রম লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!curriculum) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center space-y-4">
        <BookOpen className="w-12 h-12 text-dark-300 mx-auto mb-2" />
        <h2 className="text-lg font-bold text-dark-900 font-sans">
          এই বিষয়ের সিলেবাস ডাটাবেজে এখনো সংযুক্ত হয়নি
        </h2>
        <p className="text-xs text-dark-500 font-mono">
          নতুন পিডিএফ বা পাঠ ইনজেস্ট করলে স্বয়ংক্রিয়ভাবে এখানে দৃশ্যমান হবে।
        </p>
        <Button variant="outline" size="sm" onClick={() => navigate('/learn')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          সকল বিষয়ে ফিরে যান
        </Button>
      </div>
    );
  }

  // Calculate subject overall progress
  const allLessons = (curriculum.units || []).flatMap((u) =>
    (u.subtopics || []).flatMap((st) => st.lessons || [])
  );
  const totalLessons = allLessons.length;
  const completedLessons = allLessons.filter((l) => l.isCompleted).length;
  const completionPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const totalPyqs = allLessons.reduce((acc, l) => acc + (l.pyqCount || 0), 0);

  const handleSelectLesson = (lesson: any) => {
    // Find the unit and subtopic for clean URL structure
    let foundUnitSlug = 'general';
    let foundTopicSlug = 'main';

    for (const u of (curriculum.units || [])) {
      for (const st of (u.subtopics || [])) {
        if ((st.lessons || []).some((l) => l.id === lesson.id || l.slug === lesson.slug)) {
          foundUnitSlug = u.slug;
          foundTopicSlug = st.slug;
          break;
        }
      }
    }

    navigate(`/learn/${code}/${foundUnitSlug}/${foundTopicSlug}/${lesson.slug}`);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-8 animate-fade-in">
      {/* Top Breadcrumb & Return */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/learn')}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-dark-500 hover:text-dark-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>সকল বিষয় (All Subjects)</span>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono bg-dark-900 text-white px-2 py-0.5 rounded font-bold">
            {curriculum.totalMarks} MARKS
          </span>
          <span className="text-[10px] font-mono text-dark-400 uppercase">
            {curriculum.subjectCode}
          </span>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-surface-200 shadow-subtle flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-brand-700 font-bold uppercase">
              পূর্ণাঙ্গ পাঠ্যক্রম ও সূচিপত্র
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-dark-900 font-sans tracking-tight">
            {curriculum.nameBn}
          </h1>
          <p className="text-xs sm:text-sm text-dark-500 font-sans max-w-xl">
            {curriculum.descriptionBn}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-mono text-dark-500">
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-brand-600" />
              {curriculum.units.length}টি অধ্যায়
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-brand-600" />
              {totalLessons}টি বিশদ পাঠ
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 text-amber-600 font-bold">
              <HelpCircle className="w-3.5 h-3.5" />
              {totalPyqs}টি বিগত বিসিএস প্রশ্ন
            </span>
          </div>
        </div>

        {/* Progress Snapshot */}
        <div className="p-4 bg-surface-50 rounded-2xl border border-surface-200 space-y-2 min-w-[220px]">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-dark-500">সিলেবাস সমাপ্তি:</span>
            <span className="font-bold text-dark-900">{completionPercentage}%</span>
          </div>
          <ProgressBar value={completionPercentage} variant="brand" size="md" showPercentage={false} />
          <p className="text-[10px] font-mono text-dark-400 text-right">
            {completedLessons} / {totalLessons} পাঠ সম্পন্ন
          </p>
        </div>
      </div>

      {/* Intelligence Engine for this Subject */}
      {intelligence && <SyllabusIntelligenceCard intelligence={intelligence} />}

      {/* Main Hierarchical Table of Contents (TOC) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-dark-900 font-sans">
              সিলেবাস অধ্যায় ও পাঠ্যসূচি (TOC)
            </h2>
            <p className="text-xs text-dark-500 font-mono">
              অধ্যায় বিস্তার করুন এবং নির্দিষ্ট পাঠে ক্লিক করে ডিজিটাল পাঠ্যবই খুলুন।
            </p>
          </div>
        </div>

        <SyllabusTree units={curriculum.units} onSelectLesson={handleSelectLesson} />
      </div>
    </div>
  );
};
