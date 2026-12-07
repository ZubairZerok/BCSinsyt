import React, { lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Toaster, toast } from './components/ui/Toast';
import { Onboarding } from './features/onboarding/Onboarding';
import { HomePage } from './features/home/HomePage';
import { NotFound } from './features/NotFound';

const LearnHub = lazy(() => import('./features/learn/LearnHub'));
const SubjectPage = lazy(() => import('./features/learn/SubjectPage'));
const LessonReader = lazy(() => import('./features/learn/LessonReader'));
const InsightsPage = lazy(() => import('./features/insights/InsightsPage'));
const PracticeHub = lazy(() => import('./features/practice/PracticeHub'));
const ExamRunner = lazy(() => import('./features/practice/ExamRunner'));
const ResultPage = lazy(() => import('./features/practice/ResultPage'));
const RevisionPage = lazy(() => import('./features/revision/RevisionPage'));
const WrittenPage = lazy(() => import('./features/written/WrittenPage'));
const VivaPage = lazy(() => import('./features/viva/VivaPage'));
const BattlePage = lazy(() => import('./features/battles/BattlePage'));
const CurrentAffairsPage = lazy(() => import('./features/news/CurrentAffairsPage'));
const CircularsPage = lazy(() => import('./features/circulars/CircularsPage'));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage'));
const StudioPage = lazy(() => import('./features/studio/StudioPage'));

/** Old deep links (/learn/:subject/:unit/:subtopic/:lesson, /learn/lesson/:slug) → new lesson URL. */
function LegacyLessonRedirect() {
  const params = useParams();
  const slug = params.lessonSlug;
  const subject = params.subjectCode;
  if (slug && subject && subject !== 'lesson') return <Navigate to={`/learn/${subject}/${slug}`} replace />;
  if (slug) return <Navigate to={`/learn/x/${slug}`} replace />;
  return <Navigate to={subject ? `/learn/${subject}` : '/learn'} replace />;
}

function StorageWatcher() {
  useEffect(() => {
    const onErr = () => toast('ব্রাউজারে ডেটা সংরক্ষণ করা যাচ্ছে না (স্টোরেজ পূর্ণ বা প্রাইভেট মোড)। প্রোফাইল থেকে ব্যাকআপ নিন।', 'warn');
    window.addEventListener('bcsinsyt:storage-error', onErr);
    return () => window.removeEventListener('bcsinsyt:storage-error', onErr);
  }, []);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <StorageWatcher />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="home" element={<Navigate to="/" replace />} />

          <Route path="learn" element={<LearnHub />} />
          <Route path="learn/lesson/:lessonSlug" element={<LegacyLessonRedirect />} />
          <Route path="learn/:subjectCode" element={<SubjectPage />} />
          <Route path="learn/:subjectCode/:lessonSlug" element={<LessonReader />} />
          <Route path="learn/:subjectCode/:unitSlug/:subtopicSlug" element={<LegacyLessonRedirect />} />
          <Route path="learn/:subjectCode/:unitSlug/:subtopicSlug/:lessonSlug" element={<LegacyLessonRedirect />} />

          <Route path="insights" element={<InsightsPage />} />

          <Route path="practice" element={<PracticeHub />} />
          <Route path="practice/exam" element={<ExamRunner />} />
          <Route path="practice/result/:resultId" element={<ResultPage />} />

          <Route path="revision" element={<RevisionPage />} />
          <Route path="written" element={<WrittenPage />} />
          <Route path="viva" element={<VivaPage />} />
          <Route path="battles" element={<BattlePage />} />
          <Route path="battles/play" element={<BattlePage />} />
          <Route path="current-affairs" element={<CurrentAffairsPage />} />
          <Route path="circulars" element={<CircularsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="studio" element={<StudioPage />} />
          <Route path="admin" element={<Navigate to="/studio" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <Onboarding />
      <Toaster />
    </BrowserRouter>
  );
}
