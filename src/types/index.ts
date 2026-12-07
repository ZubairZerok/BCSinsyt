// Domain & UI Types for BCSinsyt

export type Stage = 'Preliminary' | 'Written' | 'Viva' | 'All-Rounder';
export type UserRole = 'candidate' | 'mentor' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  targetBcsBatch: number; // e.g. 47
  targetCadre: string; // 'Administration', 'Police', 'Foreign Affairs', etc.
  prepStage: Stage;
  dailyStudyGoalHours: number;
  streakCount: number;
  lastActiveDate: string;
  xp: number;
  eloRating: number;
  readinessScore: number; // 0 - 100
  role: UserRole;
  university: string;
  district: string;
}

export interface Subject {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  totalMarks: number;
  iconName: string;
  orderIndex: number;
  completionPercentage: number;
  masteryPercentage: number;
  accuracyPercentage: number;
  revisionDebtCards: number;
  weakestTopicBn: string;
  unitsCount: number;
  conceptsCount: number;
}

export interface Unit {
  id: string;
  subjectId: string;
  titleEn: string;
  titleBn: string;
  orderIndex: number;
  subtopics: Subtopic[];
}

export interface Subtopic {
  id: string;
  unitId: string;
  titleEn: string;
  titleBn: string;
  weightPercentage: number;
  concepts: Concept[];
}

export interface Concept {
  id: string;
  subtopicId: string;
  tagCode: string; // e.g. "BD-CONST-ART27"
  titleEn: string;
  titleBn: string;
  summaryExplanationBn: string;
  deepDiveExplanationBn: string;
  keyFacts: string[];
  constitutionalArticles?: string[];
  masteryPercentage: number;
  isCompleted: boolean;
  pyqCount: number;
  flashcardsCount: number;
  writtenQuestionsCount: number;
  relatedCurrentAffairs?: string[];
}

export type ImportanceLevel = 'high_yield' | 'core' | 'supporting' | 'rare';

export interface KeyFactTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface MnemonicItem {
  title: string;
  memoryTrickBn: string;
  explanationBn: string;
}

export interface BcsFocusPoint {
  title: string;
  type: 'preliminary' | 'written' | 'viva' | 'high_yield';
  points: string[];
}

export interface LessonCheckpointQuiz {
  id: string;
  questionTextBn: string;
  options: { key: 'A' | 'B' | 'C' | 'D'; textBn: string; isCorrect: boolean }[];
  explanationBn: string;
}

export interface TrendAlert {
  type: 'pattern_shift' | 'high_frequency' | 'recent_update';
  messageBn: string;
  evidenceBn: string;
}

export interface Lesson {
  id: string;
  slug: string;
  subtopicId: string;
  unitId: string;
  subjectCode: string;
  titleBn: string;
  titleEn: string;
  subtitleBn?: string;
  orderIndex: number;
  readTimeMinutes: number;
  importanceLevel: ImportanceLevel;
  pyqFrequencyScore: number; // e.g. 8 (appeared 8 times in past 10 exams)
  pyqCount: number;
  mcqCount: number;
  flashcardsCount: number;
  writtenQuestionsCount: number;
  
  // Interactive Textbook Content
  contentMarkdown: string;
  bcsFocusPoints: BcsFocusPoint[];
  mnemonics: MnemonicItem[];
  keyFactTables: KeyFactTable[];
  relatedPyqs: { bcsBatch: string; questionText: string; answerText: string; note?: string }[];
  checkpointQuiz: LessonCheckpointQuiz[];
  relatedConceptTags: string[];
  trendAlert?: TrendAlert | null;

  // Student Telemetry / State
  isCompleted?: boolean;
  completedAt?: string;
  isBookmarked?: boolean;
  masteryScore?: number;
  lastStudiedAt?: string;
  revisionDebt?: boolean;
}

export interface SyllabusIntelligence {
  subjectCode: string;
  subjectNameBn: string;
  totalPyqAnalysed: number;
  highYieldTopics: {
    titleBn: string;
    unitTitleBn: string;
    pyqCount: number;
    frequencyDescriptionBn: string;
    importanceLevel: ImportanceLevel;
    lessonSlug: string;
    routePath: string;
  }[];
  weakestAreas: {
    topicBn: string;
    studentAccuracy: number;
    errorCount: number;
    recommendedActionBn: string;
    routePath: string;
  }[];
  overdueRevisions: {
    titleBn: string;
    daysOverdue: number;
    cardCount: number;
    routePath: string;
  }[];
  trendInsights: {
    topicBn: string;
    insightBn: string;
    trendType: 'pattern_shift' | 'high_frequency' | 'recent_update';
    evidenceBn: string;
  }[];
  studyRecommendations: {
    titleBn: string;
    subjectNameBn: string;
    priority: 'high' | 'medium';
    rationaleBn: string;
    routePath: string;
    readTimeMinutes: number;
  }[];
}

export interface UserLessonNote {
  id: string;
  lessonId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserLessonProgress {
  lessonId: string;
  isCompleted: boolean;
  completedAt?: string;
  timeSpentSeconds: number;
  quizScore?: number;
  quizTotal?: number;
  isBookmarked: boolean;
  lastStudiedAt: string;
}

export interface QuestionOption {
  id: string;
  key: 'A' | 'B' | 'C' | 'D';
  textBn: string;
  textEn?: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  conceptId?: string;
  subjectId: string;
  subjectCode: string;
  questionTextBn: string;
  questionTextEn?: string;
  options: QuestionOption[];
  correctOptionKey: 'A' | 'B' | 'C' | 'D';
  explanationBn: string;
  difficulty: 'easy' | 'medium' | 'hard';
  isPyq: boolean;
  pyqBcsBatch?: number; // e.g. 45th BCS
  pyqExamType?: string;
  isDynamicFact?: boolean;
  sourceReference: string;
  status: 'verified' | 'draft' | 'flagged';
  tags: string[];
}

export type TestMode =
  | 'quick'
  | 'topic'
  | 'weakness'
  | 'pyq'
  | 'mixed'
  | 'timed'
  | 'full_mock'
  | 'live_battle';

export type CognitiveErrorType =
  | 'knowledge_gap'
  | 'rushed_guess'
  | 'concept_confusion'
  | 'low_confidence_switch'
  | 'calculation_error'
  | 'misread_question'
  | 'optimal';

export interface UserAnswerRecord {
  questionId: string;
  selectedOptionKey: 'A' | 'B' | 'C' | 'D' | null;
  isCorrect: boolean;
  timeSpentSeconds: number;
  switchedOption: boolean;
  initialOptionKey?: 'A' | 'B' | 'C' | 'D';
  cognitiveDiagnosis: CognitiveErrorType;
}

export interface TestResult {
  id: string;
  testTitle: string;
  testMode: TestMode;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  rawScore: number;
  negativePenalty: number;
  netScore: number;
  accuracyPercentage: number;
  totalTimeSeconds: number;
  avgTimePerQuestion: number;
  percentile: number;
  predictedRank: number;
  answers: UserAnswerRecord[];
  cognitiveBreakdown: Record<CognitiveErrorType, number>;
  weakestConcepts: { conceptTag: string; titleBn: string; subjectBn: string; accuracy: number }[];
  completedAt: string;
}

export interface Flashcard {
  id: string;
  conceptId: string;
  conceptTitleBn: string;
  subjectCode: string;
  frontBn: string;
  backBn: string;
  keyTag: 'Article' | 'Date' | 'Treaty' | 'Term' | 'Author' | 'Fact';
  sourceReference: string;
  easeFactor: number; // default 2.5
  intervalDays: number;
  repetitionCount: number;
  nextReviewDate: string;
  lastRating?: 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy
  isDue: boolean;
  isOverdue: boolean;
}

export type NewsCategory =
  | 'bangladesh'
  | 'international'
  | 'economy'
  | 'science_tech'
  | 'organizations'
  | 'appointments'
  | 'awards';

export interface CurrentAffairItem {
  id: string;
  titleBn: string;
  titleEn?: string;
  category: NewsCategory;
  sourceName: string;
  sourceTier: 1 | 2 | 3;
  publishedDate: string;
  summaryBn: string;
  facts: string[];
  examRelevanceScore: number; // 0-100
  relatedConceptTag?: string;
  isVerified: boolean;
}

export interface WrittenQuestion {
  id: string;
  subjectId: string;
  subjectNameBn: string;
  conceptTag?: string;
  questionBn: string;
  marks: number;
  expectedStructure: {
    hasIntro: boolean;
    hasCoreAnalysis: boolean;
    hasDataPoints: boolean;
    hasConclusion: boolean;
  };
  modelAnswerBn: string;
  requiredKeywords: string[];
  recommendedDiagramName?: string;
  bcsYear?: number;
}

export interface WrittenSubmission {
  id: string;
  questionId: string;
  submittedText: string;
  scriptImageUrl?: string;
  ocrExtractedText?: string;
  aiScoreEstimate: number;
  aiFeedback: {
    strengths: string[];
    weaknesses: string[];
    structureRating: number;
    keywordMatches: string[];
    missingEvidence: string[];
    actionableAdvice: string;
  };
  mentorScore?: number;
  mentorFeedback?: string;
  status: 'submitted' | 'ai_evaluated' | 'mentor_reviewed';
  submittedAt: string;
}

export interface VivaQuestion {
  id: string;
  category: 'personal' | 'cadre' | 'bangladesh_history' | 'current_affairs' | 'ethics_situational' | 'subject_specialized';
  questionBn: string;
  guidelinesBn: string;
  keywords: string[];
}

export interface Circular {
  id: string;
  organizationName: string;
  postTitle: string;
  grade: number;
  salaryScale: string;
  minAge: number;
  maxAge: number;
  quotaMaxAge: number;
  requiredDegrees: string[];
  applicationDeadline: string;
  examDateTentative?: string;
  officialPdfUrl: string;
  applicationUrl: string;
  isActive: boolean;
  isEligible: boolean;
  eligibilityReason?: string;
}

export interface DailyMissionItem {
  id: string;
  titleBn: string;
  durationMinutes: number;
  type: 'revision' | 'weakness_drill' | 'topic_study' | 'written_answer';
  targetSlug: string;
  isCompleted: boolean;
}
