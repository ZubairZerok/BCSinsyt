import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { HomeRoute } from '../features/home/HomeRoute';
import { LearnLayout } from '../features/learn/LearnLayout';
import { LearnHome } from '../features/learn/LearnHome';
import { SubjectCurriculumView } from '../features/learn/SubjectCurriculumView';
import { LessonReaderView } from '../features/learn/LessonReaderView';
import { PracticeRoute } from '../features/practice/PracticeRoute';
import { RevisionView } from '../features/revision/RevisionView';
import { WrittenStudio } from '../features/written/WrittenStudio';
import { CurrentAffairsView } from '../features/current_affairs/CurrentAffairsView';
import { VivaStudio } from '../features/viva/VivaStudio';
import { QuizBattleArena } from '../features/battles/QuizBattleArena';
import { CircularEngineView } from '../features/circulars/CircularEngineView';
import { ProfilePerformanceView } from '../features/profile/ProfilePerformanceView';
import { AdminCMSView } from '../features/admin/AdminCMSView';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Core Home Route */}
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<HomeRoute />} />

        {/* Academic OS & Learn Hierarchy */}
        <Route path="/learn" element={<LearnLayout />}>
          <Route index element={<LearnHome />} />
          <Route path=":subjectCode" element={<SubjectCurriculumView />} />
          <Route path=":subjectCode/:unitSlug" element={<SubjectCurriculumView />} />
          <Route path=":subjectCode/:unitSlug/:subtopicSlug" element={<SubjectCurriculumView />} />
          <Route path=":subjectCode/:unitSlug/:subtopicSlug/:lessonSlug" element={<LessonReaderView />} />
          <Route path="lesson/:lessonSlug" element={<LessonReaderView />} />
        </Route>

        {/* Specialized Modules */}
        <Route path="/practice" element={<PracticeRoute />} />
        <Route path="/revision" element={<RevisionView />} />
        <Route path="/written" element={<WrittenStudio />} />
        <Route path="/current-affairs" element={<CurrentAffairsView />} />
        <Route path="/viva" element={<VivaStudio />} />
        <Route path="/battles" element={<QuizBattleArena />} />
        <Route path="/circulars" element={<CircularEngineView />} />
        <Route path="/profile" element={<ProfilePerformanceView />} />
        <Route path="/admin" element={<AdminCMSView />} />

        {/* 404 Wildcard Fallback */}
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
  );
};
