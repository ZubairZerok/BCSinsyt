import type { Evaluation, VivaAttempt, VivaQuestion, WrittenQuestion } from '../types';
import { bn, wordCount } from '../lib/bn';

/**
 * Answer evaluation.
 *
 * Default: a transparent, offline rubric (keywords, structure, length, evidence).
 * It is labelled as a rubric in the UI — never presented as AI.
 *
 * Optional: if VITE_GEMINI_API_KEY is set at build time, an AI evaluation is
 * attempted first and the rubric is used as a fallback. NOTE: any VITE_* key is
 * shipped to the browser — only use a key restricted to this site's referrer.
 */

const GEMINI_KEY = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() || '';
const GEMINI_MODEL = (import.meta.env.VITE_GEMINI_MODEL as string | undefined)?.trim() || 'gemini-2.5-flash';

export const AI_ENABLED = GEMINI_KEY.length > 0;

const BN_TO_EN: Record<string, string> = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[০-৯]/g, (d) => BN_TO_EN[d])
    .replace(/[\u200c\u200d]/g, '') // ZWNJ / ZWJ
    .replace(/[()[\]{}.,;:!?'"“”‘’\-–—/।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A keyword counts if it appears verbatim, or if most of its words appear. */
export function keywordHit(text: string, keyword: string): boolean {
  const t = norm(text);
  const k = norm(keyword);
  if (!k) return false;
  if (t.includes(k)) return true;
  const parts = k.split(' ').filter((p) => p.length > 1);
  if (parts.length <= 1) {
    // allow a Bengali inflection suffix: "রেমিট্যান্সের" matches "রেমিট্যান্স"
    return parts.length === 1 && parts[0].length >= 3 && t.includes(parts[0].slice(0, Math.max(3, parts[0].length - 1)));
  }
  const hit = parts.filter((p) => t.includes(p)).length;
  return hit / parts.length >= 0.67;
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

// ───────────── Written ─────────────

export function rubricWritten(q: WrittenQuestion, text: string): Evaluation {
  const words = wordCount(text);
  const matched = q.requiredKeywords.filter((k) => keywordHit(text, k));
  const missing = q.requiredKeywords.filter((k) => !matched.includes(k));
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const lines = text.split('\n').map((l) => l.trim());
  const headings = lines.filter((l) => /^(#{1,4}\s|\*\*.+\*\*$|[০-৯0-9]+[.)।]\s|[ক-ঘ][.)]\s)/.test(l)).length;
  const bullets = lines.filter((l) => /^([-•*]\s)/.test(l)).length;
  const hasIntro = /ভূমিকা|introduction|প্রারম্ভ|সূচনা/i.test(text) || (paragraphs.length >= 3 && wordCount(paragraphs[0]) >= 25);
  const hasConclusion = /উপসংহার|conclusion|পরিশেষে|সবশেষে|সার্বিকভাবে/i.test(text);
  const evidence = (text.match(/[০-৯0-9]{2,}|অনুচ্ছেদ|শতাংশ|%|সাল|আইন|প্রতিবেদন|জরিপ|সূচক/g) || []).length;

  const kwScore = q.requiredKeywords.length ? matched.length / q.requiredKeywords.length : 0;
  const structure = (hasIntro ? 0.3 : 0) + (hasConclusion ? 0.3 : 0) + clamp01((headings + bullets / 2) / 4) * 0.4;
  const ratio = q.wordTarget > 0 ? words / q.wordTarget : 0;
  const length = ratio >= 0.8 && ratio <= 1.4 ? 1 : ratio < 0.8 ? clamp01(ratio / 0.8) : clamp01(1 - (ratio - 1.4));
  const evidenceScore = clamp01(evidence / 6);

  const weights = { kw: 0.4, structure: 0.25, length: 0.2, evidence: 0.15 };
  const raw = kwScore * weights.kw + structure * weights.structure + length * weights.length + evidenceScore * weights.evidence;
  const score = Math.round(raw * q.marks * 2) / 2;

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (kwScore >= 0.67) strengths.push(`গুরুত্বপূর্ণ ধারণার ${bn(matched.length)}টি উল্লেখ করেছেন।`);
  else improvements.push(`মূল ধারণাগুলো যোগ করুন: ${missing.slice(0, 4).join(', ')}।`);
  if (hasIntro) strengths.push('ভূমিকা দিয়ে উত্তর শুরু করেছেন।');
  else improvements.push('প্রথম অনুচ্ছেদে প্রশ্নের প্রেক্ষাপট দিয়ে একটি সংক্ষিপ্ত ভূমিকা লিখুন।');
  if (hasConclusion) strengths.push('উপসংহার দিয়ে উত্তর শেষ করেছেন।');
  else improvements.push('শেষে মূল্যায়নধর্মী একটি উপসংহার যোগ করুন।');
  if (headings + bullets >= 3) strengths.push('উপশিরোনাম/পয়েন্টে সাজানো — পরীক্ষকের জন্য পড়া সহজ।');
  else improvements.push('উপশিরোনাম ও পয়েন্ট ব্যবহার করে উত্তর সাজান।');
  if (evidence >= 4) strengths.push('তথ্য, সাল বা আইনের উল্লেখে যুক্তি জোরালো হয়েছে।');
  else improvements.push('সাল, পরিসংখ্যান, অনুচ্ছেদ বা আইনের নাম দিয়ে যুক্তিকে প্রমাণভিত্তিক করুন।');
  if (ratio < 0.8) improvements.push(`উত্তর ছোট হয়েছে (${bn(words)} শব্দ) — প্রায় ${bn(q.wordTarget)} শব্দের লক্ষ্য রাখুন।`);
  if (ratio > 1.4) improvements.push(`উত্তর বেশ দীর্ঘ (${bn(words)} শব্দ) — নির্ধারিত সময়ে শেষ করতে সংক্ষিপ্ত করুন।`);
  if (q.diagramHint && !/চিত্র|ছক|ডায়াগ্রাম|ফ্লোচার্ট|মানচিত্র|diagram|chart|table/i.test(text)) improvements.push(`চিত্র/ছক যোগ করলে নম্বর বাড়বে: ${q.diagramHint}`);

  return {
    engine: 'rubric',
    score,
    outOf: q.marks,
    breakdown: [
      { label: 'মূল ধারণা', value: Math.round(kwScore * 100) },
      { label: 'কাঠামো', value: Math.round(structure * 100) },
      { label: 'দৈর্ঘ্য', value: Math.round(length * 100) },
      { label: 'তথ্য-প্রমাণ', value: Math.round(evidenceScore * 100) },
    ],
    strengths,
    improvements,
    matchedKeywords: matched,
    missingKeywords: missing,
  };
}

async function gemini<T>(prompt: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
    }),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty AI response');
  return JSON.parse(text) as T;
}

export async function evaluateWritten(q: WrittenQuestion, text: string, signal?: AbortSignal): Promise<Evaluation> {
  const rubric = rubricWritten(q, text);
  if (!AI_ENABLED) return rubric;
  try {
    const ai = await gemini<{ score: number; strengths: string[]; improvements: string[] }>(
      `You are a strict BCS (Bangladesh Civil Service) written exam examiner. Grade the candidate's answer.
Question (${q.marks} marks): ${q.questionBn}
Key points expected: ${q.requiredKeywords.join(', ')}
Candidate answer:
"""${text.slice(0, 8000)}"""
Return JSON: {"score": number between 0 and ${q.marks} (half marks allowed), "strengths": [2-3 short Bengali sentences], "improvements": [2-4 short, specific Bengali sentences]}.`,
      signal
    );
    const score = Math.max(0, Math.min(q.marks, Math.round(Number(ai.score) * 2) / 2));
    if (!Number.isFinite(score)) return rubric;
    return {
      ...rubric,
      engine: 'ai',
      score,
      strengths: Array.isArray(ai.strengths) && ai.strengths.length ? ai.strengths.slice(0, 4).map(String) : rubric.strengths,
      improvements: Array.isArray(ai.improvements) && ai.improvements.length ? ai.improvements.slice(0, 5).map(String) : rubric.improvements,
    };
  } catch {
    return rubric;
  }
}

// ───────────── Viva ─────────────

// \b is ASCII-only in JS, so use Unicode-aware boundaries for Bengali words.
const B = '(?<![\\p{L}\\p{M}])';
const E = '(?![\\p{L}\\p{M}])';
const FILLERS = new RegExp(`${B}(মানে|আসলে|ইয়ে|আরকি|উম+|um+|uh+|like|actually)${E}`, 'giu');
const HEDGES = new RegExp(`${B}(মনে হয়|হয়তো|জানি না|সম্ভবত|ঠিক মনে নেই|i think|maybe|i guess|not sure|i don't know)${E}`, 'giu');

export function rubricViva(q: VivaQuestion, answer: string, durationSec?: number): Omit<VivaAttempt, 'id' | 'questionId' | 'answer' | 'at'> {
  const words = wordCount(answer);
  const matched = q.keywords.filter((k) => keywordHit(answer, k));
  const sentences = answer.split(/[।.!?\n]+/).map((s) => s.trim()).filter(Boolean);
  const avgLen = sentences.length ? words / sentences.length : words;
  const fillers = (answer.match(FILLERS) || []).length;
  const hedges = (answer.match(HEDGES) || []).length;

  const content = Math.round(clamp01(matched.length / Math.max(3, Math.ceil(q.keywords.length * 0.67))) * 70 + clamp01(words / 80) * 30);
  const clarityLen = avgLen >= 6 && avgLen <= 22 ? 1 : avgLen < 6 ? avgLen / 6 : clamp01(1 - (avgLen - 22) / 25);
  const clarity = Math.round(clamp01(clarityLen - fillers * 0.06) * 100);
  const paceOk = durationSec ? (durationSec >= 20 && durationSec <= 150 ? 1 : 0.7) : 1;
  const confidence = Math.round(clamp01((words >= 40 ? 1 : words / 40) - hedges * 0.15) * paceOk * 100);

  const feedback: string[] = [];
  if (matched.length) feedback.push(`ভালো: ${matched.slice(0, 4).join(', ')} — এসব প্রাসঙ্গিক দিক এসেছে।`);
  const missing = q.keywords.filter((k) => !matched.includes(k));
  if (missing.length) feedback.push(`আরও জোরালো করতে যোগ করুন: ${missing.slice(0, 3).join(', ')}।`);
  if (words < 40) feedback.push('উত্তর খুব সংক্ষিপ্ত — অন্তত ৪–৬টি পূর্ণ বাক্যে বলুন।');
  if (avgLen > 25) feedback.push('বাক্যগুলো দীর্ঘ — ছোট, স্পষ্ট বাক্যে বলুন।');
  if (fillers > 1) feedback.push(`"মানে/আসলে" জাতীয় অপ্রয়োজনীয় শব্দ ${bn(fillers)} বার — থেমে ভেবে বলুন।`);
  if (hedges > 0) feedback.push('"মনে হয়/হয়তো" বেশি বললে আত্মবিশ্বাসের অভাব প্রকাশ পায় — দৃঢ়ভাবে বলুন, না জানলে সরাসরি স্বীকার করুন।');
  if (!feedback.length) feedback.push('গোছানো উত্তর। এখন আরও সাবলীলভাবে বলার অনুশীলন করুন।');

  const followUp = q.followUps.length ? q.followUps[Math.floor(Math.random() * q.followUps.length)] : 'আপনার উত্তরের পক্ষে একটি বাস্তব উদাহরণ দিন।';
  return { scores: { clarity, content, confidence }, feedback, followUp, engine: 'rubric' };
}

export async function evaluateViva(q: VivaQuestion, answer: string, durationSec?: number, signal?: AbortSignal) {
  const rubric = rubricViva(q, answer, durationSec);
  if (!AI_ENABLED) return rubric;
  try {
    const ai = await gemini<{ clarity: number; content: number; confidence: number; feedback: string[]; followUp: string }>(
      `You are a BCS viva board member. Evaluate the candidate's spoken answer (transcribed).
Question: ${q.questionBn}
Guidance: ${q.guidelinesBn}
Answer: """${answer.slice(0, 4000)}"""
Return JSON: {"clarity":0-100,"content":0-100,"confidence":0-100,"feedback":[2-4 short Bengali tips],"followUp":"one natural follow-up question in the answer's language"}.`,
      signal
    );
    const n = (x: unknown, d: number) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(100, Math.round(Number(x)))) : d);
    return {
      scores: { clarity: n(ai.clarity, rubric.scores.clarity), content: n(ai.content, rubric.scores.content), confidence: n(ai.confidence, rubric.scores.confidence) },
      feedback: Array.isArray(ai.feedback) && ai.feedback.length ? ai.feedback.slice(0, 5).map(String) : rubric.feedback,
      followUp: typeof ai.followUp === 'string' && ai.followUp ? ai.followUp : rubric.followUp,
      engine: 'ai' as const,
    };
  } catch {
    return rubric;
  }
}
