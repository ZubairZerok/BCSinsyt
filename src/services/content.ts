import type { CurrentAffairItem, Flashcard, Lesson, Question, Subject, SubjectCode, TopicIntel } from '../types';
import { SUBJECTS, TOPICS, EXAM_LABELS } from '../data/topicIntel.generated';
import { QUESTION_BANK } from '../data/questionBank';
import { SEED_FLASHCARDS } from '../data/flashcards';
import { CURRENT_AFFAIRS } from '../data/currentAffairs';
import { CURRICULUM_DATA, type SubjectCurriculum } from '../data/curriculumData';

export { SUBJECTS, TOPICS, EXAM_LABELS };

export const TOTAL_MARKS = SUBJECTS.reduce((a, s) => a + s.marks, 0);

const SUBJECT_MAP = new Map<SubjectCode, Subject>(SUBJECTS.map((s) => [s.code, s]));
const TOPIC_MAP = new Map<string, TopicIntel>(TOPICS.map((t) => [t.id, t]));

/** Aliases used by the previous app / old saved data. */
const SUBJECT_ALIASES: Record<string, SubjectCode> = {
  SCIENCE: 'GEN_SCIENCE',
  BANGLA_LANG: 'BANGLA',
  ENGLISH_LANG: 'ENGLISH',
  GEO: 'GEOGRAPHY',
};

export function normalizeSubject(code: string | undefined | null): SubjectCode | undefined {
  if (!code) return undefined;
  const up = code.toUpperCase();
  if (SUBJECT_MAP.has(up as SubjectCode)) return up as SubjectCode;
  return SUBJECT_ALIASES[up];
}

export function subjectOf(code: string | undefined): Subject | undefined {
  const c = normalizeSubject(code);
  return c ? SUBJECT_MAP.get(c) : undefined;
}

export function subjectName(code: string | undefined): string {
  return subjectOf(code)?.nameBn ?? 'সাধারণ';
}

/** Short subject label for chips. */
export const SUBJECT_SHORT: Record<SubjectCode, string> = {
  BANGLA: 'বাংলা',
  ENGLISH: 'ইংরেজি',
  BD_AFFAIRS: 'বাংলাদেশ',
  INTL_AFFAIRS: 'আন্তর্জাতিক',
  MATH: 'গণিত',
  GEN_SCIENCE: 'বিজ্ঞান',
  ICT: 'আইসিটি',
  MENTAL_ABILITY: 'মানসিক দক্ষতা',
  ETHICS: 'নৈতিকতা',
  GEOGRAPHY: 'ভূগোল',
};

/** Subject accent hues (used sparingly for dots / small icons, never large fills). */
export const SUBJECT_HUE: Record<SubjectCode, string> = {
  BANGLA: '#65A30D',
  ENGLISH: '#0EA5E9',
  BD_AFFAIRS: '#16A34A',
  INTL_AFFAIRS: '#6366F1',
  MATH: '#F59E0B',
  GEN_SCIENCE: '#14B8A6',
  ICT: '#8B5CF6',
  MENTAL_ABILITY: '#EC4899',
  ETHICS: '#84CC16',
  GEOGRAPHY: '#059669',
};

export function topicOf(id: string | undefined): TopicIntel | undefined {
  return id ? TOPIC_MAP.get(id) : undefined;
}

export function topicsForSubject(code: SubjectCode): TopicIntel[] {
  return TOPICS.filter((t) => t.subject === code).sort((a, b) => b.projected - a.projected || b.total - a.total);
}

/** Top topics across the syllabus by projected marks in the next exam. */
export function topProjectedTopics(limit = 10): TopicIntel[] {
  return [...TOPICS].sort((a, b) => b.projected - a.projected || b.recentAvg - a.recentAvg).slice(0, limit);
}

export const TREND_LABEL: Record<string, { label: string; tone: 'lime' | 'green' | 'neutral' | 'amber' | 'rose' }> = {
  SURGING: { label: 'ঊর্ধ্বমুখী ↑↑', tone: 'lime' },
  RISING: { label: 'বাড়ছে ↑', tone: 'green' },
  STEADY: { label: 'স্থিতিশীল', tone: 'neutral' },
  COOLING: { label: 'কমছে ↓', tone: 'amber' },
  DECLINING: { label: 'নিম্নমুখী ↓↓', tone: 'rose' },
  DORMANT: { label: 'সুপ্ত', tone: 'neutral' },
};

// ───────────── Questions ─────────────

let cachedCustom: Question[] | null = null;
let cachedAll: Question[] = QUESTION_BANK;
let cachedMap = new Map<string, Question>(QUESTION_BANK.map((q) => [q.id, q]));

/** Bank + learner-authored questions, memoised on the custom array identity. */
export function allQuestions(custom: Question[]): Question[] {
  if (custom !== cachedCustom) {
    cachedCustom = custom;
    cachedAll = custom.length ? [...QUESTION_BANK, ...custom] : QUESTION_BANK;
    cachedMap = new Map(cachedAll.map((q) => [q.id, q]));
  }
  return cachedAll;
}

export function questionMap(custom: Question[]): Map<string, Question> {
  allQuestions(custom);
  return cachedMap;
}

export function questionsForTopic(topicId: string, custom: Question[]): Question[] {
  return allQuestions(custom).filter((q) => q.topicId === topicId);
}

// ───────────── Flashcards & news ─────────────

let cachedCustomCards: Flashcard[] | null = null;
let cachedCards: Flashcard[] = SEED_FLASHCARDS;
export function allFlashcards(custom: Flashcard[]): Flashcard[] {
  if (custom !== cachedCustomCards) {
    cachedCustomCards = custom;
    cachedCards = custom.length ? [...custom, ...SEED_FLASHCARDS] : SEED_FLASHCARDS;
  }
  return cachedCards;
}

let cachedCustomNews: CurrentAffairItem[] | null = null;
let cachedNews: CurrentAffairItem[] = CURRENT_AFFAIRS;
export function allNews(custom: CurrentAffairItem[]): CurrentAffairItem[] {
  if (custom !== cachedCustomNews) {
    cachedCustomNews = custom;
    cachedNews = [...custom, ...CURRENT_AFFAIRS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }
  return cachedNews;
}

// ───────────── Lessons ─────────────

export interface LessonEntry {
  lesson: Lesson;
  subjectCode: SubjectCode;
  unitSlug: string;
  unitTitleBn: string;
  subtopicSlug: string;
  subtopicTitleBn: string;
  path: string;
  topicId?: string;
}

/** Map curriculum lessons onto the past-paper topic matrix. */
const LESSON_TOPIC: Record<string, string> = {
  'charyapada-discovery-analysis': 'bangla_literature:02a',
  'srikrishnakirtana-and-dark-age': 'bangla_literature:03',
  'articles-26-to-47-rights': 'bangladesh_affairs:21',
};

export const CURRICULUM: Record<string, SubjectCurriculum> = CURRICULUM_DATA;

export const LESSONS: LessonEntry[] = Object.values(CURRICULUM_DATA).flatMap((sub) => {
  const subjectCode = normalizeSubject(sub.subjectCode) ?? 'BANGLA';
  return sub.units.flatMap((u) =>
    u.subtopics.flatMap((st) =>
      st.lessons.map((lesson) => ({
        lesson,
        subjectCode,
        unitSlug: u.slug,
        unitTitleBn: u.titleBn,
        subtopicSlug: st.slug,
        subtopicTitleBn: st.titleBn,
        path: `/learn/${subjectCode}/${lesson.slug}`,
        topicId: LESSON_TOPIC[lesson.slug],
      }))
    )
  );
});

const LESSON_BY_SLUG = new Map(LESSONS.map((l) => [l.lesson.slug, l]));
export function lessonBySlug(slug: string | undefined): LessonEntry | undefined {
  return slug ? LESSON_BY_SLUG.get(slug) : undefined;
}

export function lessonsForSubject(code: SubjectCode): LessonEntry[] {
  return LESSONS.filter((l) => l.subjectCode === code);
}

export function curriculumFor(code: SubjectCode): SubjectCurriculum | undefined {
  return Object.values(CURRICULUM_DATA).find((c) => normalizeSubject(c.subjectCode) === code);
}

/** Questions-per-exam sum for a topic table across the 10 general exams. */
export function examTotals(): number[] {
  return EXAM_LABELS.map((_, i) => TOPICS.reduce((a, t) => a + (t.byExam[i] || 0), 0));
}

/** Bengali versions of the per-subject strategy notes from the analysis dataset. */
const STRATEGY_BN: Record<SubjectCode, string> = {
  BANGLA:
    'সংশোধিত সিলেবাসে কমেছে ৫ নম্বর, পুরোটাই আধুনিক যুগের সাহিত্য থেকে (২০→১৫)। ব্যাকরণ আগের মতোই ১৫ — অর্থাৎ বাংলার অর্ধেক নম্বর এখন ব্যাকরণে। বেশি আসা ব্যাকরণের টপিক এবং প্রধান ১৫ জন সাহিত্যিককে অগ্রাধিকার দিন; একবার আসা অপরিচিত লেখকের পেছনে সময় নষ্ট করবেন না।',
  ENGLISH:
    'Language অংশ ২০→১৫ হয়েছে, Literature ১৫-তেই আছে (৫০/৫০)। তবে সাধারণ বিসিএসে Language থেকে গড়ে প্রায় ২১-২২টি প্রশ্ন এসেছে। Correction, Vocabulary, Preposition, Phrase ও Sentence Transformation এবং প্রধান ১২ জন লেখক, Literary Terms ও Quotation-এ জোর দিন।',
  BD_AFFAIRS:
    '৩০ থেকে কমে ২৫ নম্বর। বিগত প্রশ্নে সংবিধান (অনুচ্ছেদ ২৭–৪৪, সংশোধনী), ভাষা আন্দোলন থেকে মুক্তিযুদ্ধ (১৯৫২–১৯৭১), প্রাচীন থেকে সমকালীন ইতিহাস, কৃষি এবং আদমশুমারি/জনমিতি মিলে ৫৫%-এর বেশি প্রশ্ন এসেছে।',
  INTL_AFFAIRS:
    '২০ থেকে বেড়ে ২৫ নম্বর — এখন বাংলাদেশ বিষয়াবলির সমান! পাঁচটি ৫-নম্বরের স্তম্ভে সাজানো। ভূরাজনীতি, জাতিসংঘ ও বিশেষায়িত সংস্থা, চুক্তি ও সম্মেলন এবং জলবায়ু কূটনীতি সবচেয়ে বেশি নম্বর দেয়।',
  MATH:
    '১৫ থেকে ২০ — ৩৩% বৃদ্ধি! মানসিক দক্ষতার ১৫ মিলিয়ে পরিমাণগত যুক্তি এখন ৩৫ নম্বর (মোটের ১৭.৫%)। সাম্প্রতিক প্রশ্নে পাটিগণিত ও বীজগণিত প্রাধান্য পেয়েছে; সূচক ও লগারিদম ১০টি সাধারণ বিসিএসের প্রতিটিতেই এসেছে।',
  GEN_SCIENCE:
    '১৫ নম্বরে স্থিতিশীল (ভৌত ৫ + জীব ৫ + আধুনিক বিজ্ঞান ৫)। আধুনিক পদার্থবিজ্ঞান/এক্স-রে/তেজস্ক্রিয়তা, খাদ্য-পুষ্টি-ভিটামিন, ভাইরাস-ব্যাকটেরিয়া, স্থির ও চল বিদ্যুৎ এবং শক্তির উৎস সাম্প্রতিক পরীক্ষায় বেশি এসেছে।',
  ICT:
    '১৫ নম্বরে স্থিতিশীল। ৪১তম–৪৬তম বিসিএসে সাইবার নিরাপত্তা, ক্লাউড কম্পিউটিং, কম্পিউটার নেটওয়ার্ক, সংখ্যা পদ্ধতি, সিপিইউ/আর্কিটেকচার ও যোগাযোগ মাধ্যমের দিকে স্পষ্ট ঝোঁক।',
  MENTAL_ABILITY:
    '১৫ নম্বরে স্থিতিশীল এবং সময়ের তুলনায় সবচেয়ে লাভজনক অংশ। "বিবিধ গাণিতিক সমস্যা" থেকেই গড়ে প্রতি পরীক্ষায় ৩.৬টি প্রশ্ন (৪১, ৪৫ ও ৪৬তমে ৫টি করে)। এরপর কোডিং-ডিকোডিং, দিক নির্ণয়, চিত্র মেলানো ও সিরিজ।',
  ETHICS:
    'সবচেয়ে বড় শতাংশ বৃদ্ধি (১০→১৫, +৫০%)। সংজ্ঞা, সাধারণ ধারণা এবং উপাদান/স্তম্ভ — এই তিন অংশ থেকেই ঐতিহাসিকভাবে প্রায় ৭০% নম্বর। বিভ্রান্তিকর বিকল্প থেকে সাবধান — নিশ্চিত হলে তবেই উত্তর দিন।',
  GEOGRAPHY:
    'সবচেয়ে ছোট বিষয় (১০ নম্বর = ৫%), কিন্তু অত্যন্ত সংক্ষিপ্ত: মাত্র ৫টি মূল টপিক থেকেই ৯৩% প্রশ্ন এসেছে। জলবায়ু পরিবর্তন/আবহাওয়া ও প্রাকৃতিক দুর্যোগ থেকে প্রশ্ন সাম্প্রতিক সময়ে বাড়ছে।',
};

export function strategyBn(code: SubjectCode): string {
  return STRATEGY_BN[code] ?? subjectOf(code)?.strategyNote ?? '';
}
