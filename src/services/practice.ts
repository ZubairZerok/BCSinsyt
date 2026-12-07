import type { Question, SubjectCode, TestMode } from '../types';
import { getState, update } from '../lib/store';
import { allQuestions, subjectName, topicOf, SUBJECT_SHORT } from './content';
import { buildExam, startExam, SECONDS_PER_QUESTION } from './exam';
import { subjectPerformance, weakestSubjects, wrongQuestionIds } from './stats';
import { bn } from '../lib/bn';

export type Preset =
  | { kind: 'quick' }
  | { kind: 'model'; count?: number }
  | { kind: 'diagnostic' }
  | { kind: 'subject'; subject: SubjectCode; count?: number }
  | { kind: 'topic'; topicId: string; count?: number }
  | { kind: 'weakness' }
  | { kind: 'retry'; resultId: string }
  | {
      kind: 'custom';
      subjects: SubjectCode[];
      count: number;
      secondsPerQuestion: number | null; // null = relaxed (no pressure, 3 min/question cap)
      negativeMark: number;
      instantFeedback: boolean;
      onlyUnseen?: boolean;
      /** Only the learner's own questions from the Studio. */
      onlyCustom?: boolean;
    };

export interface LaunchResult {
  ok: boolean;
  message?: string;
}

/** Parse ?start=… query params into a preset. */
export function presetFromParams(p: URLSearchParams): Preset | null {
  const start = p.get('start');
  const n = Number(p.get('n')) || undefined;
  switch (start) {
    case 'quick':
      return { kind: 'quick' };
    case 'model':
      return { kind: 'model', count: n };
    case 'diagnostic':
      return { kind: 'diagnostic' };
    case 'weakness':
      return { kind: 'weakness' };
    case 'subject': {
      const subject = p.get('subject') as SubjectCode | null;
      return subject ? { kind: 'subject', subject, count: n } : null;
    }
    case 'topic': {
      const topicId = p.get('topic');
      return topicId ? { kind: 'topic', topicId, count: n } : null;
    }
    case 'retry': {
      const resultId = p.get('result');
      return resultId ? { kind: 'retry', resultId } : null;
    }
    default:
      return null;
  }
}

export function launch(preset: Preset): LaunchResult {
  const s = getState();
  const pool = allQuestions(s.customQuestions);
  const seen = new Set(Object.keys(s.qstats));
  const unseen = new Set(pool.filter((q) => !seen.has(q.id)).map((q) => q.id));
  const base = { negativeMark: 0.5, instantFeedback: s.settings.instantFeedback, shuffleOptions: s.settings.shuffleOptions };

  let mode: TestMode = 'mixed';
  let title = '';
  let qs: Question[] = pool;
  let count = 10;
  let weighted = false;
  let prefer: Set<string> | undefined = unseen;
  let secondsPerQuestion = SECONDS_PER_QUESTION;
  let subjectCode: SubjectCode | undefined;
  let message: string | undefined;
  let negativeMark = base.negativeMark;
  let instantFeedback = base.instantFeedback;
  let durationSeconds: number | undefined;

  switch (preset.kind) {
    case 'quick':
      mode = 'quick';
      title = 'দ্রুত কুইজ';
      count = 10;
      break;
    case 'model':
      mode = 'mixed';
      count = Math.min(preset.count ?? 50, pool.length);
      title = `মিনি মডেল টেস্ট (${bn(count)})`;
      weighted = true;
      instantFeedback = false;
      break;
    case 'diagnostic':
      mode = 'mixed';
      title = 'ডায়াগনস্টিক টেস্ট';
      count = 20;
      weighted = true;
      instantFeedback = false;
      break;
    case 'subject': {
      mode = 'subject';
      subjectCode = preset.subject;
      qs = pool.filter((q) => q.subjectCode === preset.subject);
      count = Math.min(preset.count ?? 10, qs.length);
      title = `${SUBJECT_SHORT[preset.subject] ?? subjectName(preset.subject)}: অনুশীলন`;
      break;
    }
    case 'topic': {
      mode = 'topic';
      const topic = topicOf(preset.topicId);
      const exact = pool.filter((q) => q.topicId === preset.topicId);
      if (exact.length > 0) {
        qs = exact;
        title = topic ? `টপিক: ${topic.nameBn}` : 'টপিক অনুশীলন';
      } else if (topic) {
        qs = pool.filter((q) => q.subjectCode === topic.subject);
        title = `${SUBJECT_SHORT[topic.subject]}: অনুশীলন`;
        message = 'এই টপিকে এখনো প্রশ্ন নেই — একই বিষয়ের প্রশ্ন দেওয়া হলো।';
      } else {
        return { ok: false, message: 'টপিকটি পাওয়া যায়নি।' };
      }
      subjectCode = topic?.subject;
      count = Math.min(preset.count ?? 10, qs.length);
      break;
    }
    case 'weakness': {
      mode = 'weakness';
      const wrong = wrongQuestionIds(s.qstats);
      const weak = weakestSubjects(subjectPerformance(s.qstats, s.customQuestions), 3).map((p) => p.code);
      if (wrong.length === 0 && weak.length === 0) {
        return { ok: false, message: 'দুর্বলতা বের করতে আগে কয়েকটি কুইজ দিন। আপাতত একটি দ্রুত কুইজ দিন।' };
      }
      const wrongSet = new Set(wrong);
      qs = pool.filter((q) => wrongSet.has(q.id) || weak.includes(q.subjectCode));
      prefer = new Set([...wrong, ...pool.filter((q) => weak.includes(q.subjectCode) && unseen.has(q.id)).map((q) => q.id)]);
      count = Math.min(15, qs.length);
      title = 'দুর্বলতা দূরীকরণ';
      break;
    }
    case 'retry': {
      mode = 'retry';
      const r = s.results.find((x) => x.id === preset.resultId);
      if (!r) return { ok: false, message: 'ফলাফলটি পাওয়া যায়নি।' };
      const ids = new Set(r.answers.filter((a) => !a.isCorrect).map((a) => a.questionId));
      qs = pool.filter((q) => ids.has(q.id));
      if (qs.length === 0) return { ok: false, message: 'এই পরীক্ষায় কোনো ভুল বা বাদ দেওয়া প্রশ্ন নেই। দারুণ!' };
      count = qs.length;
      prefer = undefined;
      title = `পুনরায়: ${r.title}`;
      break;
    }
    case 'custom': {
      mode = 'custom';
      qs = preset.subjects.length ? pool.filter((q) => preset.subjects.includes(q.subjectCode)) : pool;
      if (preset.onlyUnseen) qs = qs.filter((q) => unseen.has(q.id));
      if (preset.onlyCustom) qs = qs.filter((q) => q.custom);
      count = Math.min(preset.count, qs.length);
      subjectCode = preset.subjects.length === 1 ? preset.subjects[0] : undefined;
      title = preset.onlyCustom ? 'আমার প্রশ্ন' : preset.subjects.length === 1 ? `${SUBJECT_SHORT[preset.subjects[0]]}: কাস্টম টেস্ট` : 'কাস্টম টেস্ট';
      negativeMark = preset.negativeMark;
      instantFeedback = preset.instantFeedback;
      if (preset.secondsPerQuestion === null) durationSeconds = Math.max(600, count * 180);
      else secondsPerQuestion = preset.secondsPerQuestion;
      weighted = preset.subjects.length !== 1 && !preset.onlyCustom;
      break;
    }
  }

  if (qs.length === 0 || count <= 0) {
    return { ok: false, message: 'এই নির্বাচনে কোনো প্রশ্ন পাওয়া যায়নি। অন্য বিষয় বা সেটিং বেছে নিন।' };
  }

  const cfg = buildExam({
    mode,
    title,
    pool: qs,
    count,
    subjectCode,
    prefer,
    weighted,
    secondsPerQuestion,
    durationSeconds,
    negativeMark,
    instantFeedback,
    shuffleOptions: base.shuffleOptions,
  });
  if (!cfg) return { ok: false, message: 'পরীক্ষা তৈরি করা যায়নি।' };
  update(() => ({ activeExam: startExam(cfg) }));
  return { ok: true, message };
}

export function discardActiveExam() {
  update(() => ({ activeExam: null }));
}
