import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, FilePlus2, Layers, ListPlus, Pencil, Play, Plus, Search, Trash2, Wand2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { update, useStore, uid } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, optionLabel } from '../../lib/bn';
import { EmptyState, PageHeader, Segmented } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmSheet, Sheet } from '../../components/ui/Sheet';
import { toast } from '../../components/ui/Toast';
import { SUBJECTS, SUBJECT_SHORT, topicsForSubject } from '../../services/content';
import { launch } from '../../services/practice';
import type { Difficulty, Flashcard, OptionKey, Question, SubjectCode } from '../../types';

const KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];
type Tab = 'questions' | 'cards' | 'bulk';

// ───────────── Bulk parser ─────────────

export interface ParsedBlock {
  ok: boolean;
  error?: string;
  question?: string;
  options?: string[];
  answer?: number;
  explanation?: string;
}

const OPTION_RE = /^\s*(?:\(?\s*([কখগঘ]|[A-Da-d]|[১-৪1-4])\s*[).:।\-]|\(\s*([কখগঘ]|[A-Da-d])\s*\))\s*(.+)$/;
const ANSWER_RE = /^\s*(?:উত্তর|সঠিক উত্তর|answer|ans)\s*[:：\-।]\s*(.+)$/i;
const EXPL_RE = /^\s*(?:ব্যাখ্যা|explanation|expl)\s*[:：\-।]\s*(.*)$/i;
const Q_RE = /^\s*(?:প্রশ্ন|question|q)?\s*(?:[০-৯0-9]+\s*[.)।:]\s*)?(?:প্রশ্ন|question|q)?\s*[:：]?\s*(.+)$/i;

function letterIndex(token: string): number {
  const t = token.trim().replace(/^[(\s]+|[)\s.।:]+$/g, '');
  const map: Record<string, number> = { ক: 0, খ: 1, গ: 2, ঘ: 3, a: 0, b: 1, c: 2, d: 3, '১': 0, '২': 1, '৩': 2, '৪': 3, '1': 0, '2': 1, '3': 2, '4': 3 };
  return map[t.toLowerCase()] ?? -1;
}

export function parseBulk(raw: string): ParsedBlock[] {
  const blocks = raw
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const qLines: string[] = [];
    const options: string[] = [];
    let answer = -1;
    let answerRaw = '';
    let explanation = '';
    let inExpl = false;
    for (const line of lines) {
      const ans = line.match(ANSWER_RE);
      if (ans) {
        answerRaw = ans[1].trim();
        const first = answerRaw.split(/[\s).।:]/)[0];
        answer = letterIndex(first);
        inExpl = false;
        continue;
      }
      const ex = line.match(EXPL_RE);
      if (ex) {
        explanation = ex[1].trim();
        inExpl = true;
        continue;
      }
      if (inExpl) {
        explanation += (explanation ? ' ' : '') + line;
        continue;
      }
      const op = options.length < 4 ? line.match(OPTION_RE) : null;
      if (op && qLines.length > 0) {
        options.push(op[3].trim());
        continue;
      }
      if (options.length === 0) {
        const m = qLines.length === 0 ? line.match(Q_RE) : null;
        qLines.push(m ? m[1].trim() : line);
      }
    }
    // Answer given as option text instead of a letter
    if (answer < 0 && answerRaw) {
      const idx = options.findIndex((o) => o.replace(/\s+/g, ' ') === answerRaw.replace(/\s+/g, ' '));
      if (idx >= 0) answer = idx;
    }
    const question = qLines.join(' ').trim();
    if (!question) return { ok: false, error: 'প্রশ্ন পাওয়া যায়নি' };
    if (options.length !== 4) return { ok: false, question, error: `৪টি বিকল্প দরকার, পাওয়া গেছে ${bn(options.length)}টি` };
    if (answer < 0 || answer > 3) return { ok: false, question, options, error: 'উত্তর চেনা যায়নি — “উত্তর: ক” লিখুন' };
    return { ok: true, question, options, answer, explanation };
  });
}

function makeQuestion(p: { question: string; options: string[]; answer: number; explanation: string; subject: SubjectCode; topicId?: string; difficulty?: Difficulty }, id = uid('cq')): Question {
  return {
    id,
    subjectCode: p.subject,
    topicId: p.topicId || undefined,
    questionTextBn: p.question.trim(),
    options: KEYS.map((k, i) => ({ key: k, textBn: p.options[i].trim(), isCorrect: i === p.answer })),
    correctOptionKey: KEYS[p.answer],
    explanationBn: p.explanation.trim() || 'ব্যাখ্যা যোগ করা হয়নি।',
    difficulty: p.difficulty ?? 'medium',
    sourceReference: 'নিজের প্রশ্ন',
    tags: [],
    custom: true,
  };
}

const SAMPLE = `প্রশ্ন: বাংলাদেশের জাতীয় ফুল কোনটি?
ক) গোলাপ
খ) শাপলা
গ) রজনীগন্ধা
ঘ) জবা
উত্তর: খ
ব্যাখ্যা: সাদা শাপলা বাংলাদেশের জাতীয় ফুল।

Which planet is known as the Red Planet?
A) Venus
B) Jupiter
C) Mars
D) Saturn
Answer: C`;

export default function StudioPage() {
  const [tab, setTab] = useState<Tab>('questions');
  const customQuestions = useStore((s) => s.customQuestions);
  const customCards = useStore((s) => s.customCards);

  return (
    <div>
      <PageHeader
        eyebrow={<><Wand2 className="h-3.5 w-3.5" /> স্টুডিও</>}
        title="নিজের প্রশ্ন ও কার্ড"
        description="বই, গাইড বা নোট থেকে নিজের MCQ ও ফ্ল্যাশকার্ড যোগ করুন — সেগুলো কুইজ, রিভিশন ও সার্চে সাধারণ প্রশ্নের মতোই আসবে।"
      />
      <Segmented
        value={tab}
        onChange={setTab}
        className="mb-5 w-full sm:w-auto"
        ariaLabel="স্টুডিও বিভাগ"
        options={[
          { value: 'questions', label: `প্রশ্ন (${bn(customQuestions.length)})` },
          { value: 'cards', label: `ফ্ল্যাশকার্ড (${bn(customCards.length)})` },
          { value: 'bulk', label: 'বাল্ক ইমপোর্ট' },
        ]}
      />
      {tab === 'questions' && <QuestionsTab />}
      {tab === 'cards' && <CardsTab />}
      {tab === 'bulk' && <BulkTab onDone={() => setTab('questions')} />}
    </div>
  );
}

// ───────────── Questions ─────────────

function QuestionsTab() {
  const navigate = useNavigate();
  const questions = useStore((s) => s.customQuestions);
  const [editing, setEditing] = useState<Question | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Question | null>(null);
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? questions.filter((x) => x.questionTextBn.toLowerCase().includes(q) || x.options.some((o) => o.textBn.toLowerCase().includes(q))) : questions;
  }, [questions, query]);

  const practiceMine = () => {
    const r = launch({ kind: 'custom', subjects: [], count: Math.min(20, questions.length), secondsPerQuestion: 36, negativeMark: 0.5, instantFeedback: true, onlyCustom: true });
    if (r.ok) navigate('/practice/exam');
    else toast(r.message ?? 'কুইজ শুরু করা যায়নি', 'warn');
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        {questions.length > 3 && (
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} className="field pl-10" placeholder="নিজের প্রশ্নে খুঁজুন" aria-label="প্রশ্ন খুঁজুন" />
          </label>
        )}
        <div className="flex gap-2">
          {questions.length > 0 && (
            <Button variant="dark" icon={<Play className="h-4 w-4" />} onClick={practiceMine} className="flex-1 sm:flex-none">
              এগুলো দিয়ে কুইজ
            </Button>
          )}
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')} className="flex-1 sm:flex-none">
            নতুন প্রশ্ন
          </Button>
        </div>
      </div>

      {questions.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FilePlus2 />}
            title="এখনো নিজের কোনো প্রশ্ন নেই"
            description="একটি একটি করে যোগ করুন, অথবা “বাল্ক ইমপোর্ট” থেকে একসাথে অনেক প্রশ্ন পেস্ট করুন।"
            action={
              <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
                প্রথম প্রশ্ন যোগ করুন
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {list.map((q) => (
            <Card key={q.id} pad="sm">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <Badge tone="lime">{SUBJECT_SHORT[q.subjectCode]}</Badge>
                  </div>
                  <p className="text-[14.5px] font-semibold leading-snug">{q.questionTextBn}</p>
                  <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {q.options.map((o, i) => (
                      <div key={o.key} className={cn('flex items-center gap-2 rounded-lg px-2 py-1 text-[13px]', o.isCorrect ? 'bg-brand-100 font-semibold text-brand-900' : 'text-ink-600')}>
                        <span className="text-ink-400">{optionLabel(i)}.</span>
                        <span className="min-w-0 flex-1 truncate">{o.textBn}</span>
                        {o.isCorrect && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={3} />}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button onClick={() => setEditing(q)} className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-900/5" aria-label="সম্পাদনা">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => setToDelete(q)} className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-500 hover:bg-rose-50 hover:text-rose-600" aria-label="মুছুন">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
          {list.length === 0 && <p className="py-6 text-center text-[13.5px] text-ink-500">কিছু পাওয়া যায়নি</p>}
        </div>
      )}

      <QuestionSheet editing={editing} onClose={() => setEditing(null)} />
      <ConfirmSheet
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete?.id;
          if (!id) return;
          update((s) => {
            const qstats = { ...s.qstats };
            delete qstats[id];
            return { customQuestions: s.customQuestions.filter((q) => q.id !== id), qstats };
          });
          toast('প্রশ্নটি মুছে ফেলা হয়েছে');
        }}
        title="প্রশ্নটি মুছবেন?"
        description={toDelete?.questionTextBn}
        confirmLabel="মুছুন"
        danger
      />
    </div>
  );
}

function QuestionSheet({ editing, onClose }: { editing: Question | 'new' | null; onClose: () => void }) {
  const initial = editing && editing !== 'new' ? editing : null;
  const empty = { subject: 'BD_AFFAIRS' as SubjectCode, topicId: '', question: '', options: ['', '', '', ''], answer: 0, explanation: '', difficulty: 'medium' as Difficulty };
  const [form, setForm] = useState(empty);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = editing === null ? null : editing === 'new' ? 'new' : editing.id;
  if (key !== lastKey) {
    setLastKey(key);
    if (initial) {
      setForm({
        subject: initial.subjectCode,
        topicId: initial.topicId ?? '',
        question: initial.questionTextBn,
        options: KEYS.map((k) => initial.options.find((o) => o.key === k)?.textBn ?? ''),
        answer: Math.max(0, KEYS.indexOf(initial.correctOptionKey)),
        explanation: initial.explanationBn === 'ব্যাখ্যা যোগ করা হয়নি।' ? '' : initial.explanationBn,
        difficulty: initial.difficulty,
      });
    } else if (key) {
      setForm((f) => ({ ...empty, subject: f.subject }));
    }
  }
  const topics = useMemo(() => topicsForSubject(form.subject), [form.subject]);
  const filled = form.options.map((o) => o.trim());
  const dupes = new Set(filled.filter((o, i) => o && filled.indexOf(o) !== i));
  const valid = form.question.trim().length >= 5 && filled.every(Boolean) && dupes.size === 0;

  const save = () => {
    if (!valid) return;
    const q = makeQuestion({ ...form, topicId: form.topicId || undefined }, initial?.id);
    if (initial) {
      update((s) => ({ customQuestions: s.customQuestions.map((x) => (x.id === initial.id ? q : x)) }));
      toast('প্রশ্ন হালনাগাদ হয়েছে');
      onClose();
    } else {
      update((s) => ({ customQuestions: [q, ...s.customQuestions] }));
      toast('প্রশ্ন যোগ হয়েছে');
      // keep the sheet open for fast entry of the next one
      setForm((f) => ({ ...empty, subject: f.subject, topicId: f.topicId, difficulty: f.difficulty }));
    }
  };

  return (
    <Sheet
      open={editing !== null}
      onClose={onClose}
      title={initial ? 'প্রশ্ন সম্পাদনা' : 'নতুন প্রশ্ন'}
      description={initial ? undefined : 'সংরক্ষণের পর পরের প্রশ্নের জন্য ফর্ম খালি হয়ে যাবে।'}
      size="lg"
      footer={
        <div className="flex gap-2">
          {!initial && (
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              শেষ করুন
            </Button>
          )}
          <Button className="flex-1" onClick={save} disabled={!valid}>
            {initial ? 'সংরক্ষণ করুন' : 'যোগ করুন'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">বিষয়</span>
            <select value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value as SubjectCode, topicId: '' }))} className="field">
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.nameBn}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">কঠিনতা</span>
            <select value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as Difficulty }))} className="field">
              <option value="easy">সহজ</option>
              <option value="medium">মাঝারি</option>
              <option value="hard">কঠিন</option>
            </select>
          </label>
        </div>
        {topics.length > 0 && (
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">টপিক (ঐচ্ছিক)</span>
            <select value={form.topicId} onChange={(e) => setForm((f) => ({ ...f, topicId: e.target.value }))} className="field">
              <option value="">— নির্দিষ্ট নয় —</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nameBn}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">প্রশ্ন</span>
          <textarea value={form.question} onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))} className="field min-h-[72px] resize-y" placeholder="প্রশ্নটি লিখুন" />
        </label>
        <fieldset>
          <legend className="mb-1 text-[13px] font-semibold">বিকল্প — সঠিকটির পাশের বৃত্তে চাপুন</legend>
          <div className="space-y-2">
            {form.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, answer: i }))}
                  className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[14px] font-bold transition', form.answer === i ? 'bg-brand-500 text-white' : 'bg-ink-900/[0.05] text-ink-500 hover:bg-brand-100')}
                  aria-label={`${optionLabel(i)} সঠিক উত্তর`}
                  aria-pressed={form.answer === i}
                >
                  {form.answer === i ? <Check className="h-4 w-4" strokeWidth={3} /> : optionLabel(i)}
                </button>
                <input
                  value={o}
                  onChange={(e) => setForm((f) => ({ ...f, options: f.options.map((x, j) => (j === i ? e.target.value : x)) }))}
                  className={cn('field', dupes.has(o.trim()) && 'ring-2 ring-rose-300')}
                  placeholder={`বিকল্প ${optionLabel(i)}`}
                />
              </div>
            ))}
          </div>
          {dupes.size > 0 && <p className="mt-1 text-[12px] text-rose-600">দুটি বিকল্প একই রকম হতে পারবে না</p>}
        </fieldset>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">ব্যাখ্যা (ঐচ্ছিক)</span>
          <textarea value={form.explanation} onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))} className="field min-h-[64px] resize-y" placeholder="কেন এটি সঠিক?" />
        </label>
      </div>
    </Sheet>
  );
}

// ───────────── Flashcards ─────────────

function CardsTab() {
  const cards = useStore((s) => s.customCards);
  const [subject, setSubject] = useState<SubjectCode>('BD_AFFAIRS');
  const [raw, setRaw] = useState('');
  const [toDelete, setToDelete] = useState<Flashcard | null>(null);
  const parsed = useMemo(
    () =>
      raw
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const sep = l.includes('|') ? '|' : l.includes('\t') ? '\t' : l.includes(' — ') ? ' — ' : null;
          if (!sep) return { ok: false as const, line: l };
          const i = l.indexOf(sep);
          const front = l.slice(0, i).trim();
          const back = l.slice(i + sep.length).trim();
          return front && back ? { ok: true as const, front, back } : { ok: false as const, line: l };
        }),
    [raw]
  );
  const good = parsed.filter((p) => p.ok) as { ok: true; front: string; back: string }[];
  const bad = parsed.length - good.length;

  const add = () => {
    if (!good.length) return;
    const existing = new Set(cards.map((c) => c.frontBn.trim()));
    const fresh: Flashcard[] = good
      .filter((g) => !existing.has(g.front))
      .map((g) => ({ id: uid('fc'), subjectCode: subject, frontBn: g.front, backBn: g.back, tag: 'নিজের কার্ড', source: 'স্টুডিও', custom: true }));
    update((s) => ({ customCards: [...fresh, ...s.customCards] }));
    toast(`${bn(fresh.length)}টি কার্ড যোগ হয়েছে${fresh.length < good.length ? ` (${bn(good.length - fresh.length)}টি আগেই ছিল)` : ''}`);
    setRaw('');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section>
        <SectionTitle title="দ্রুত কার্ড তৈরি" hint="প্রতি লাইনে একটি কার্ড: সামনে | পেছনে" />
        <Card>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">বিষয়</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value as SubjectCode)} className="field">
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.nameBn}
                </option>
              ))}
            </select>
          </label>
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            className="field mt-3 min-h-[180px] resize-y font-mono text-[13.5px]"
            placeholder={'চর্যাপদ আবিষ্কার করেন কে? | হরপ্রসাদ শাস্ত্রী (১৯০৭)\nজাতিসংঘের সদর দপ্তর | নিউইয়র্ক'}
            aria-label="কার্ডের তালিকা"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[12.5px] text-ink-500">
              {parsed.length ? (
                <>
                  {bn(good.length)}টি প্রস্তুত{bad ? <span className="text-rose-600"> • {bn(bad)}টি লাইনে “|” নেই</span> : null}
                </>
              ) : (
                'বিভাজক হিসেবে | বা ট্যাব ব্যবহার করুন'
              )}
            </span>
            <Button icon={<ListPlus className="h-4 w-4" />} onClick={add} disabled={!good.length}>
              যোগ করুন
            </Button>
          </div>
        </Card>
      </section>
      <section>
        <SectionTitle title="আমার কার্ড" hint={cards.length ? `${bn(cards.length)}টি — রিভিশনে স্বয়ংক্রিয়ভাবে আসবে` : undefined} />
        {cards.length === 0 ? (
          <Card>
            <EmptyState icon={<Layers />} title="নিজের কার্ড নেই" description="বাঁ পাশে লিখে যোগ করুন, অথবা কুইজের ফলাফল থেকে ভুল প্রশ্নগুলো কার্ডে পাঠান।" />
          </Card>
        ) : (
          <Card pad="none" className="max-h-[520px] divide-y divide-ink-900/[0.06] overflow-y-auto">
            {cards.map((c) => (
              <div key={c.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold">{c.frontBn}</div>
                  <div className="mt-0.5 text-[13px] text-ink-500">{c.backBn}</div>
                </div>
                <Badge tone="neutral" className="hidden sm:inline-flex">
                  {SUBJECT_SHORT[c.subjectCode]}
                </Badge>
                <button onClick={() => setToDelete(c)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-400 hover:bg-rose-50 hover:text-rose-600" aria-label="কার্ড মুছুন">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </Card>
        )}
      </section>
      <ConfirmSheet
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete?.id;
          if (!id) return;
          update((s) => {
            const st = { ...s.cards };
            delete st[id];
            return { customCards: s.customCards.filter((c) => c.id !== id), cards: st };
          });
        }}
        title="কার্ডটি মুছবেন?"
        description={toDelete?.frontBn}
        confirmLabel="মুছুন"
        danger
      />
    </div>
  );
}

// ───────────── Bulk import ─────────────

function BulkTab({ onDone }: { onDone: () => void }) {
  const [raw, setRaw] = useState('');
  const [subject, setSubject] = useState<SubjectCode>('BD_AFFAIRS');
  const [helpOpen, setHelpOpen] = useState(false);
  const blocks = useMemo(() => parseBulk(raw), [raw]);
  const good = blocks.filter((b) => b.ok);

  const importAll = () => {
    if (!good.length) return;
    const qs = good.map((b) => makeQuestion({ question: b.question!, options: b.options!, answer: b.answer!, explanation: b.explanation ?? '', subject }));
    update((s) => ({ customQuestions: [...qs, ...s.customQuestions] }));
    toast(`${bn(qs.length)}টি প্রশ্ন যোগ হয়েছে`);
    setRaw('');
    onDone();
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section>
        <SectionTitle
          title="প্রশ্ন পেস্ট করুন"
          hint="প্রতিটি প্রশ্নের মাঝে একটি ফাঁকা লাইন"
          action={
            <Button size="sm" variant="ghost" onClick={() => setHelpOpen(true)}>
              ফরম্যাট দেখুন
            </Button>
          }
        />
        <Card>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">সব প্রশ্নের বিষয়</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value as SubjectCode)} className="field">
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.nameBn}
                </option>
              ))}
            </select>
          </label>
          <textarea value={raw} onChange={(e) => setRaw(e.target.value)} className="field mt-3 min-h-[260px] resize-y font-mono text-[13px] leading-relaxed" placeholder={SAMPLE} aria-label="প্রশ্নের টেক্সট" />
          <div className="mt-3 flex items-center justify-between gap-2">
            <Button size="sm" variant="ghost" onClick={() => setRaw(SAMPLE)}>
              নমুনা বসান
            </Button>
            <Button icon={<ListPlus className="h-4 w-4" />} onClick={importAll} disabled={!good.length}>
              {good.length ? `${bn(good.length)}টি প্রশ্ন যোগ করুন` : 'যোগ করুন'}
            </Button>
          </div>
        </Card>
      </section>
      <section>
        <SectionTitle title="প্রিভিউ" hint={blocks.length ? `${bn(good.length)}টি ঠিক আছে${blocks.length - good.length ? `, ${bn(blocks.length - good.length)}টিতে সমস্যা` : ''}` : 'পেস্ট করলে এখানে দেখা যাবে'} />
        <div className="space-y-2.5">
          {blocks.map((b, i) => (
            <Card key={i} pad="sm" className={cn(!b.ok && 'ring-1 ring-inset ring-rose-200')}>
              <div className="flex items-start gap-2">
                <span className={cn('num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold', b.ok ? 'bg-brand-100 text-brand-900' : 'bg-rose-100 text-rose-700')}>{bn(i + 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold leading-snug">{b.question ?? '—'}</p>
                  {b.options && (
                    <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {b.options.map((o, j) => (
                        <div key={j} className={cn('rounded-lg px-2 py-0.5 text-[12.5px]', b.answer === j ? 'bg-brand-100 font-semibold text-brand-900' : 'text-ink-600')}>
                          {optionLabel(j)}. {o}
                        </div>
                      ))}
                    </div>
                  )}
                  {b.ok && b.explanation && <p className="mt-1.5 text-[12.5px] text-ink-500">ব্যাখ্যা: {b.explanation}</p>}
                  {!b.ok && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-rose-600">
                      <AlertTriangle className="h-3.5 w-3.5" /> {b.error}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
      <Sheet open={helpOpen} onClose={() => setHelpOpen(false)} title="বাল্ক ইমপোর্টের ফরম্যাট" size="lg">
        <ul className="mb-3 space-y-1.5 text-[13.5px] leading-relaxed text-ink-700">
          <li>• প্রথম লাইনে প্রশ্ন (শুরুতে “প্রশ্ন:” বা নম্বর থাকলেও চলবে)</li>
          <li>• এরপর চারটি বিকল্প: ক) খ) গ) ঘ) অথবা A) B) C) D) / (a) (b)…</li>
          <li>• “উত্তর: খ” বা “Answer: C” — অক্ষর অথবা বিকল্পের হুবহু লেখা</li>
          <li>• “ব্যাখ্যা:” ঐচ্ছিক</li>
          <li>• প্রতিটি প্রশ্নের মাঝে একটি ফাঁকা লাইন</li>
        </ul>
        <pre className="overflow-x-auto rounded-2xl bg-ink-900 p-4 text-[12.5px] leading-relaxed text-brand-100">{SAMPLE}</pre>
      </Sheet>
    </div>
  );
}
