import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PracticeHome } from './PracticeHome';
import { ExamRunner } from './ExamRunner';
import { DiagnosisView } from '../diagnosis/DiagnosisView';
import { dataService } from '../../services/dataService';
import { Question, TestMode, TestResult } from '../../types';
import { ActiveTab } from '../../components/layout/Navbar';

export const PracticeRoute: React.FC = () => {
  const navigate = useNavigate();

  const [activeExamConfig, setActiveExamConfig] = useState<{
    title: string;
    mode: TestMode;
    questions: Question[];
    durationMinutes: number;
  } | null>(null);

  const [activeDiagnosisResult, setActiveDiagnosisResult] = useState<TestResult | null>(null);

  const handleLaunchTest = (config: {
    title: string;
    mode: TestMode;
    questions: Question[];
    durationMinutes: number;
  }) => {
    setActiveDiagnosisResult(null);
    setActiveExamConfig(config);
  };

  const handleFinishExam = (result: TestResult) => {
    setActiveExamConfig(null);
    setActiveDiagnosisResult(result);
  };

  const handleNavigateFromDiagnosis = (tab: ActiveTab) => {
    const routeMap: Record<ActiveTab, string> = {
      home: '/home',
      learn: '/learn',
      practice: '/practice',
      revision: '/revision',
      written: '/written',
      current_affairs: '/current-affairs',
      viva: '/viva',
      battles: '/battles',
      circulars: '/circulars',
      profile: '/profile',
      admin: '/admin',
    };
    setActiveDiagnosisResult(null);
    navigate(routeMap[tab] || '/practice');
  };

  if (activeExamConfig) {
    return (
      <ExamRunner
        testTitle={activeExamConfig.title}
        testMode={activeExamConfig.mode}
        questions={activeExamConfig.questions}
        durationMinutes={activeExamConfig.durationMinutes}
        onFinish={handleFinishExam}
        onCancel={() => setActiveExamConfig(null)}
      />
    );
  }

  if (activeDiagnosisResult) {
    return (
      <DiagnosisView
        result={activeDiagnosisResult}
        onRetest={() => {
          const questions = dataService.getQuestions({ limit: activeDiagnosisResult.totalQuestions });
          handleLaunchTest({
            title: activeDiagnosisResult.testTitle,
            mode: activeDiagnosisResult.testMode,
            questions,
            durationMinutes: Math.round(activeDiagnosisResult.totalTimeSeconds / 60) || 15,
          });
        }}
        onNavigate={handleNavigateFromDiagnosis}
      />
    );
  }

  return <PracticeHome onLaunchTest={handleLaunchTest} />;
};
