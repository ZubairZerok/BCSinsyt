import { CognitiveErrorType } from '../types';

export interface AnswerTelemetry {
  questionId: string;
  selectedOptionKey: 'A' | 'B' | 'C' | 'D' | null;
  correctOptionKey: 'A' | 'B' | 'C' | 'D';
  timeSpentSeconds: number;
  switchedOption: boolean;
  initialOptionKey?: 'A' | 'B' | 'C' | 'D';
  subjectCode?: string;
  conceptMasteryScore?: number;
}

export function diagnoseAnswerBehavior(telemetry: AnswerTelemetry): CognitiveErrorType {
  const {
    selectedOptionKey,
    correctOptionKey,
    timeSpentSeconds,
    switchedOption,
    initialOptionKey,
    subjectCode,
    conceptMasteryScore = 50,
  } = telemetry;

  const isCorrect = selectedOptionKey === correctOptionKey;

  if (isCorrect) {
    return 'optimal';
  }

  // If unanswered
  if (!selectedOptionKey) {
    return 'knowledge_gap';
  }

  // If switched from correct option to wrong option -> Concept Confusion
  if (switchedOption && initialOptionKey === correctOptionKey) {
    return 'concept_confusion';
  }

  // If switched from wrong to another wrong
  if (switchedOption && initialOptionKey && initialOptionKey !== correctOptionKey) {
    return 'low_confidence_switch';
  }

  // If answered under 8 seconds and wrong -> Rushed Guess
  if (timeSpentSeconds < 8) {
    return 'rushed_guess';
  }

  // If mathematical / mental ability and took reasonable/high time -> Calculation error
  if (
    (subjectCode === 'MATH' || subjectCode === 'MENTAL_ABILITY') &&
    timeSpentSeconds >= 15
  ) {
    return 'calculation_error';
  }

  // If candidate had high previous mastery (>75%) but failed in normal time -> Misread Question
  if (conceptMasteryScore > 75 && timeSpentSeconds >= 10 && timeSpentSeconds <= 30) {
    return 'misread_question';
  }

  // Default deep failure
  return 'knowledge_gap';
}

export const COGNITIVE_DIAGNOSIS_METADATA: Record<
  CognitiveErrorType,
  { labelBn: string; labelEn: string; colorClass: string; adviceBn: string }
> = {
  optimal: {
    labelBn: 'সঠিক ও নিখুঁত',
    labelEn: 'Optimal',
    colorClass: 'text-brand-600 bg-brand-50 border-brand-200',
    adviceBn: 'চমৎকার! সময় ও ধারণার নিখুঁত ভারসাম্য বজায় ছিল।',
  },
  knowledge_gap: {
    labelBn: 'জ্ঞানের ঘাটতি (Knowledge Gap)',
    labelEn: 'Knowledge Gap',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
    adviceBn: 'এই টপিকের মৌলিক তত্ত্ব ও তথ্য পুনরায় অধ্যয়ন করুন।',
  },
  rushed_guess: {
    labelBn: 'অযথা তাড়াহুড়ো (Rushed Guess)',
    labelEn: 'Rushed Guess',
    colorClass: 'text-rose-700 bg-rose-50 border-rose-200',
    adviceBn: '৮ সেকেন্ডের কম সময়ে আন্দাজে দাগানো থেকে বিরত থাকুন। নেগেটিভ মার্কিং কমান।',
  },
  concept_confusion: {
    labelBn: 'ধারণাগত দ্বিধা (Concept Confusion)',
    labelEn: 'Concept Confusion',
    colorClass: 'text-purple-700 bg-purple-50 border-purple-200',
    adviceBn: 'সঠিক উত্তর প্রথমে নির্বাচন করলেও কনফিউশনের কারণে ভুল অপশনে চলে গেছেন। রিভিশন ফ্ল্যাশকার্ড ড্রিল করুন।',
  },
  low_confidence_switch: {
    labelBn: 'দ্বিধাদ্বন্দ্ব সুইচ (Low Confidence Switch)',
    labelEn: 'Low Confidence Switch',
    colorClass: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    adviceBn: 'অপশন সুইচের প্রবণতা নিয়ন্ত্রণ করুন। নিশ্চিত না হলে অপশন ত্যাগ করাই উত্তম।',
  },
  calculation_error: {
    labelBn: 'গণনা ও ফর্মুলা ত্রুটি (Calculation Error)',
    labelEn: 'Calculation Error',
    colorClass: 'text-blue-700 bg-blue-50 border-blue-200',
    adviceBn: 'শর্টকাট মেথড ও দ্রুত হিসাব করার ধাপগুলো সতর্কতার সাথে রিচেক করুন।',
  },
  misread_question: {
    labelBn: 'প্রশ্ন অসাবধানতায় পড়া (Misread Question)',
    labelEn: 'Misread Question',
    colorClass: 'text-orange-700 bg-orange-50 border-orange-200',
    adviceBn: 'প্রশ্নের "নয়", "ব্যতীত", "সর্বাধিক" ইত্যাদি নেগেটিভ কিওয়ার্ড লক্ষ্য করুন।',
  },
};
