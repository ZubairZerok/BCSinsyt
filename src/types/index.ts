// Domain types for BCSinsyt

export type SubjectCode =
  | 'BANGLA'
  | 'ENGLISH'
  | 'BD_AFFAIRS'
  | 'INTL_AFFAIRS'
  | 'MATH'
  | 'GEN_SCIENCE'
  | 'ICT'
  | 'MENTAL_ABILITY'
  | 'ETHICS'
  | 'GEOGRAPHY';

export type Stage = 'Preliminary' | 'Written' | 'Viva' | 'All-Rounder';
export type OptionKey = 'A' | 'B' | 'C' | 'D';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Subject {
  code: SubjectCode;
  nameBn: string;
  nameEn: string;
  /** Marks in the revised (50th BCS onward) preliminary syllabus. Sum = 200. */
  marks: number;
  /** Marks in the pre-50th syllabus. */
  legacyMarks: number;
  icon: string;
  subdivisions: { name: string; legacy: number; latest: number }[];
  strategyNote: string;
}

export interface TopicIntel {
  id: string; // `${tableId}:${sn}`
  subject: SubjectCode;
  table: string;
  subdivision: string;
  nameBn: string;
  nameEn: string;
  /** Questions per exam, oldest → newest: 35th…46th */
  byExam: number[];
  /** Total across the 10 general BCS exams */
  total: number;
  recentAvg: number;
  trend: 'SURGING' | 'RISING' | 'STEADY' | 'COOLING' | 'DECLINING' | 'DORMANT' | string;
  tier: 'S' | 'A' | 'B' | 'C';
  projected: number;
  consistency: number;
}

export interface QuestionOption {
  key: OptionKey;
  textBn: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  subjectCode: SubjectCode;
  topicId?: string;
  questionTextBn: string;
  options: QuestionOption[];
  correctOptionKey: OptionKey;
  explanationBn: string;
  difficulty: Difficulty;
  sourceReference: string;
  tags: string[];
  /** true when authored by the user in the Content Studio */
  custom?: boolean;
}

export type TestMode = 'quick' | 'subject' | 'weakness' | 'mixed' | 'sprint' | 'custom' | 'retry' | 'topic';

export type CognitiveErrorType =
  | 'optimal'
  | 'knowledge_gap'
  | 'rushed_guess'
  | 'concept_confusion'
  | 'low_confidence_switch'
  | 'calculation_error'
  | 'unanswered';

export interface AnswerRecord {
  questionId: string;
  selected: OptionKey | null;
  isCorrect: boolean;
  timeSpentSeconds: number;
  switched: boolean;
  firstChoice?: OptionKey;
  flagged?: boolean;
  diagnosis: CognitiveErrorType;
}

export interface TestResult {
  id: string;
  title: string;
  mode: TestMode;
  subjectCode?: SubjectCode;
  totalQuestions: number;
  correct: number;
  wrong: number;
  unanswered: number;
  negativeMark: number;
  netScore: number;
  accuracy: number; // % of attempted
  scorePct: number; // net / total
  totalTimeSeconds: number;
  durationSeconds: number;
  answers: AnswerRecord[];
  bySubject: Partial<Record<SubjectCode, { total: number; correct: number; wrong: number }>>;
  diagnosis: Record<CognitiveErrorType, number>;
  completedAt: string;
}

export interface ExamConfig {
  title: string;
  mode: TestMode;
  subjectCode?: SubjectCode;
  questionIds: string[];
  /** Option display order per question */
  optionOrder: Record<string, OptionKey[]>;
  durationSeconds: number;
  negativeMark: number;
  instantFeedback: boolean;
}

export interface ActiveExam extends ExamConfig {
  id: string;
  startedAt: number;
  endsAt: number;
  current: number;
  answers: Record<string, { selected: OptionKey | null; time: number; switched: boolean; firstChoice?: OptionKey; flagged?: boolean }>;
}

export interface Flashcard {
  id: string;
  subjectCode: SubjectCode;
  frontBn: string;
  backBn: string;
  noteBn?: string;
  tag: string;
  source: string;
  custom?: boolean;
}

export interface CardState {
  ease: number;
  interval: number; // days
  reps: number;
  lapses: number;
  due: string; // ISO
  last?: string; // ISO
  lastRating?: 1 | 2 | 3 | 4;
}

export interface LessonCheckpointQuiz {
  id: string;
  questionTextBn: string;
  options: { key: OptionKey; textBn: string; isCorrect: boolean }[];
  explanationBn: string;
}

export interface Lesson {
  id: string;
  slug: string;
  subjectCode: string;
  unitId: string;
  subtopicId: string;
  titleBn: string;
  titleEn: string;
  subtitleBn?: string;
  orderIndex: number;
  readTimeMinutes: number;
  importanceLevel: 'high_yield' | 'core' | 'supporting' | 'rare';
  pyqFrequencyScore: number;
  pyqCount: number;
  mcqCount: number;
  flashcardsCount: number;
  writtenQuestionsCount: number;
  contentMarkdown: string;
  bcsFocusPoints: { title: string; type: 'preliminary' | 'written' | 'viva' | 'high_yield'; points: string[] }[];
  mnemonics: { title: string; memoryTrickBn: string; explanationBn: string }[];
  keyFactTables: { title: string; headers: string[]; rows: string[][] }[];
  relatedPyqs: { bcsBatch: string; questionText: string; answerText: string; note?: string }[];
  checkpointQuiz: LessonCheckpointQuiz[];
  relatedConceptTags: string[];
  trendAlert?: { type: string; messageBn: string; evidenceBn: string } | null;
}

export interface LessonProgress {
  completed: boolean;
  completedAt?: string;
  timeSpentSeconds: number;
  quizBest?: number;
  quizTotal?: number;
  bookmarked: boolean;
  lastOpenedAt: string;
}

export interface LessonNote {
  content: string;
  updatedAt: string;
}

export interface WrittenQuestion {
  id: string;
  subjectCode: SubjectCode;
  questionBn: string;
  marks: number;
  wordTarget: number;
  modelAnswerBn: string;
  requiredKeywords: string[];
  diagramHint?: string;
}

export interface Evaluation {
  engine: 'ai' | 'rubric';
  score: number;
  outOf: number;
  breakdown: { label: string; value: number }[];
  strengths: string[];
  improvements: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
}

export interface WrittenSubmission {
  id: string;
  questionId: string;
  text: string;
  words: number;
  evaluation: Evaluation;
  submittedAt: string;
}

export interface VivaQuestion {
  id: string;
  category: 'personal' | 'cadre' | 'history' | 'current' | 'ethics' | 'bangladesh' | 'english';
  questionBn: string;
  guidelinesBn: string;
  keywords: string[];
  followUps: string[];
}

export interface VivaAttempt {
  id: string;
  questionId: string;
  answer: string;
  scores: { clarity: number; content: number; confidence: number };
  feedback: string[];
  followUp: string;
  engine: 'ai' | 'rubric';
  at: string;
}

export type NewsCategory = 'bangladesh' | 'international' | 'economy' | 'science_tech' | 'sports' | 'awards' | 'organizations';

export interface CurrentAffairItem {
  id: string;
  titleBn: string;
  category: NewsCategory;
  date: string; // YYYY-MM-DD
  summaryBn: string;
  facts: string[];
  source: string;
  custom?: boolean;
}

export interface TrackedCircular {
  id: string;
  organization: string;
  post: string;
  deadline: string; // YYYY-MM-DD
  link?: string;
  maxAge?: number;
  ageCutoffDate?: string;
  status: 'interested' | 'applied' | 'admit' | 'exam_done';
  notes?: string;
  createdAt: string;
}

export interface DayActivity {
  minutes: number;
  questions: number;
  correct: number;
  cards: number;
  lessons: number;
  written: number;
}

export interface Profile {
  name: string;
  targetBatch: number;
  targetCadre: string;
  stage: Stage;
  dailyGoalMinutes: number;
  examDate?: string; // YYYY-MM-DD
  dob?: string; // YYYY-MM-DD
  newCardsPerDay: number;
  onboarded: boolean;
  createdAt: string;
  xp: number;
  elo: number;
}

export interface QuestionStat {
  attempts: number;
  correct: number;
  lastCorrect: boolean;
  lastAt: string;
}

export interface BattleRecord {
  id: string;
  level: 'easy' | 'medium' | 'hard';
  you: number;
  bot: number;
  won: boolean;
  eloDelta: number;
  at: string;
}

export interface MissionItem {
  id: string;
  kind: 'revision' | 'practice' | 'learn' | 'written' | 'viva' | 'diagnostic';
  titleBn: string;
  detailBn: string;
  minutes: number;
  to: string;
  done: boolean;
  auto: boolean;
}
