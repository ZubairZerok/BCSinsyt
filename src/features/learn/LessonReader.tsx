import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lightbulb,
  ListChecks,
  NotebookPen,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { getState, logActivity, update, useStore, updateSettings } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, bnNum, relativeDay, wordCount } from '../../lib/bn';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { ExamSpark, TIER_LABEL, TIER_TONE } from '../../components/ui/Spark';
import { toast } from '../../components/ui/Toast';
import { NotFound } from '../NotFound';
import { LESSONS, lessonBySlug, questionsForTopic, subjectName, topicOf, TREND_LABEL } from '../../services/content';
import { Markdown } from './Markdown';
import type { LessonProgress, OptionKey } from '../../types';

const SIZE_CLS = { sm: 'text-[15px] leading-[1.8]', md: 'text-[16.5px] leading-[1.85]', lg: 'text-[18.5px] leading-[1.9]' };
const MAX_SESSION_SECONDS = 60 * 60;

function emptyProgress(): LessonProgress {
  return { completed: false, timeSpentSeconds: 0, bookmarked: false, lastOpenedAt: new Date().toISOString() };
}

export default function LessonReader() {
  const { subjectCode, lessonSlug } = useParams();
  const entry = lessonBySlug(lessonSlug);
  const navigate = useNavigate();
  const settings = useStore((s) => s.settings);
  const progress = useStore((s) => (entry ? s.lessons[entry.lesson.id] : undefined));
  const note = useStore((s) => (entry ? s.notes[entry.lesson.id] : undefined));
  const customQuestions = useStore((s) => s.customQuestions);
  const [notesOpen, setNotesOpen] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const openedAt = useRef(Date.now());

  const lessonId = entry?.lesson.id;

  // Mark opened + track reading time for this visit.
  useEffect(() => {
    if (!lessonId) return;
    openedAt.current = Date.now();
    update((s) => ({ lessons: { ...s.lessons, [lessonId]: { ...(s.lessons[lessonId] ?? emptyProgress()), lastOpenedAt: new Date().toISOString() } } }));
    return () => {
      const spent = Math.min(MAX_SESSION_SECONDS, Math.round((Date.now() - openedAt.current) / 1000));
      if (spent < 5) return;
      update((s) => {
        const p = s.lessons[lessonId] ?? emptyProgress();
        return { lessons: { ...s.lessons, [lessonId]: { ...p, timeSpentSeconds: p.timeSpentSeconds + spent } } };
      });
    };
  }, [lessonId]);

  // Reading progress bar
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setReadProgress(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 100);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lessonId]);

  if (!entry) return <NotFound />;
  if (subjectCode !== entry.subjectCode) return <Navigate to={entry.path} replace />;

  const { lesson } = entry;
  const topic = topicOf(entry.topicId);
  const topicQs = entry.topicId ? questionsForTopic(entry.topicId, customQuestions).length : 0;
  const idx = LESSONS.findIndex((l) => l.lesson.id === lesson.id);
  const prev = idx > 0 ? LESSONS[idx - 1] : undefined;
  const next = idx < LESSONS.length - 1 ? LESSONS[idx + 1] : undefined;
  const theme = settings.readerTheme;

  const toggleBookmark = () => {
    update((s) => {
      const p = s.lessons[lesson.id] ?? emptyProgress();
      return { lessons: { ...s.lessons, [lesson.id]: { ...p, bookmarked: !p.bookmarked } } };
    });
    toast(progress?.bookmarked ? 'বুকমার্ক সরানো হয়েছে' : 'বুকমার্ক করা হয়েছে', 'info');
  };

  const markComplete = () => {
    const wasDone = getState().lessons[lesson.id]?.completed;
    update((s) => {
      const p = s.lessons[lesson.id] ?? emptyProgress();
      return { lessons: { ...s.lessons, [lesson.id]: { ...p, completed: !p.completed, completedAt: !p.completed ? new Date().toISOString() : undefined } } };
    });
    if (!wasDone) {
      logActivity({ lessons: 1 }, 20);
      toast('পাঠ সম্পন্ন! +২০ XP');
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* reading progress */}
      <div className="fixed inset-x-0 top-0 z-50 h-[3px] lg:left-[264px]" aria-hidden>
        <div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 transition-[width] duration-150" style={{ width: `${readProgress}%` }} />
      </div>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Link to={`/learn/${entry.subjectCode}`} className="inline-flex h-9 min-w-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-600 hover:bg-ink-900/5">
          <ArrowLeft className="h-4 w-4 shrink-0" /> <span className="truncate">{subjectName(entry.subjectCode)}</span>
        </Link>
        <div className="flex items-center gap-1">
          <ReaderSettings />
          <Button variant="ghost" size="icon-sm" onClick={() => setNotesOpen(true)} aria-label="নোট" title="আমার নোট">
            <NotebookPen className={cn('h-[18px] w-[18px]', note?.content && 'text-brand-600')} />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={toggleBookmark} aria-label="বুকমার্ক" aria-pressed={!!progress?.bookmarked}>
            {progress?.bookmarked ? <BookmarkCheck className="h-[18px] w-[18px] text-brand-600" /> : <Bookmark className="h-[18px] w-[18px]" />}
          </Button>
        </div>
      </div>

      <header className="mb-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone={lesson.importanceLevel === 'high_yield' ? 'lime' : 'neutral'}>{lesson.importanceLevel === 'high_yield' ? 'উচ্চ গুরুত্ব' : 'মূল পাঠ'}</Badge>
          <Badge tone="neutral" icon={<Clock className="h-3 w-3" />}>
            {bn(lesson.readTimeMinutes)} মিনিট
          </Badge>
          {progress?.completed && (
            <Badge tone="ink" icon={<Check className="h-3 w-3 text-brand-300" />}>
              সম্পন্ন
            </Badge>
          )}
        </div>
        <h1 className="text-[25px] font-extrabold leading-snug sm:text-[32px]">{lesson.titleBn}</h1>
        {lesson.subtitleBn && <p className="mt-1.5 text-[15px] text-ink-500">{lesson.subtitleBn}</p>}
      </header>

      {topic && (
        <Card tone="lime" pad="sm" className="mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-700" />
            <span className="text-[13.5px] font-bold">বিগত প্রশ্নের বাস্তব চিত্র</span>
            <Badge tone={TIER_TONE[topic.tier]} className="h-5 px-2 text-[11px]">
              {TIER_LABEL[topic.tier]}
            </Badge>
            {TREND_LABEL[topic.trend] && (
              <Badge tone={TREND_LABEL[topic.trend].tone} className="h-5 px-2 text-[11px]">
                {TREND_LABEL[topic.trend].label}
              </Badge>
            )}
          </div>
          <div className="mt-3 flex items-end gap-4">
            <ExamSpark values={topic.byExam} height={34} showLabels className="flex-1" />
            <div className="shrink-0 text-right">
              <div className="num text-[22px] font-extrabold leading-none">{bn(topic.total)}</div>
              <div className="text-[11px] text-ink-600">প্রশ্ন (১০ সাধারণ বিসিএস)</div>
            </div>
          </div>
          <p className="mt-2 text-[12.5px] text-ink-600">
            পরবর্তী পরীক্ষায় সম্ভাব্য ~{bnNum(topic.projected, 1)} নম্বর • ধারাবাহিকতা {bn(Math.round(topic.consistency))}%
          </p>
        </Card>
      )}

      <article
        className={cn(
          'rounded-[28px] p-5 sm:p-8',
          theme === 'sepia' ? 'reader-sepia' : theme === 'dark' ? 'reader-dark' : 'glass-strong',
          SIZE_CLS[settings.readerSize]
        )}
      >
        <Markdown source={lesson.contentMarkdown} />
      </article>

      {lesson.bcsFocusPoints.length > 0 && (
        <section className="mt-6 space-y-3">
          {lesson.bcsFocusPoints.map((f) => (
            <Card key={f.title}>
              <div className="mb-2 flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-brand-600" />
                <h2 className="text-[15.5px] font-bold">{f.title}</h2>
                <Badge tone={f.type === 'written' ? 'sky' : f.type === 'viva' ? 'violet' : 'lime'} className="ml-auto">
                  {f.type === 'written' ? 'লিখিত' : f.type === 'viva' ? 'ভাইভা' : 'প্রিলি'}
                </Badge>
              </div>
              <ul className="space-y-1.5">
                {f.points.map((p, i) => (
                  <li key={i} className="flex gap-2 text-[14.5px] leading-relaxed text-ink-700">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-brand-500" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </section>
      )}

      {lesson.mnemonics.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-[17px] font-bold">মনে রাখার কৌশল</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {lesson.mnemonics.map((m) => (
              <Card key={m.title} tone="ink">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-brand-300">
                  <Lightbulb className="h-4 w-4" /> {m.title}
                </div>
                <p className="mt-2 text-[16px] font-bold leading-relaxed text-white">“{m.memoryTrickBn}”</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/70">{m.explanationBn}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {lesson.keyFactTables.map((t) => (
        <section key={t.title} className="mt-6">
          <h2 className="mb-3 text-[17px] font-bold">{t.title}</h2>
          <Card pad="none" className="overflow-hidden">
            <div className="no-scrollbar overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[13.5px]">
                <thead className="bg-ink-900 text-white">
                  <tr>
                    {t.headers.map((h) => (
                      <th key={h} className="px-4 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/[0.06]">
                  {t.rows.map((r, i) => (
                    <tr key={i} className="align-top odd:bg-white/40">
                      {r.map((c, j) => (
                        <td key={j} className={cn('px-4 py-2.5', j === 0 && 'font-semibold')}>
                          {c}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      ))}

      {lesson.relatedPyqs.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-1 text-[17px] font-bold">বিগত বছরের প্রশ্ন</h2>
          <p className="mb-3 text-[12.5px] text-ink-500">আগে নিজে উত্তর ভাবুন, তারপর ট্যাপ করে মিলিয়ে নিন।</p>
          <div className="space-y-2">
            {lesson.relatedPyqs.map((p, i) => (
              <Pyq key={i} batch={p.bcsBatch} q={p.questionText} a={p.answerText} note={p.note} />
            ))}
          </div>
        </section>
      )}

      {lesson.checkpointQuiz.length > 0 && <CheckpointQuiz lessonId={lesson.id} quiz={lesson.checkpointQuiz} />}

      {/* Completion + navigation */}
      <Card tone={progress?.completed ? 'lime' : 'strong'} className="mt-6 flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
        <div className="flex-1">
          <h2 className="text-[16px] font-bold">{progress?.completed ? 'এই পাঠটি সম্পন্ন করেছেন' : 'পাঠটি শেষ করেছেন?'}</h2>
          <p className="text-[13px] text-ink-500">
            {progress?.completed && progress.completedAt ? `${relativeDay(progress.completedAt)} সম্পন্ন` : 'সম্পন্ন চিহ্নিত করলে আজকের মিশনে যোগ হবে।'}
            {progress?.timeSpentSeconds ? ` • মোট পড়েছেন ${bn(Math.max(1, Math.round(progress.timeSpentSeconds / 60)))} মিনিট` : ''}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          {topicQs > 0 && (
            <ButtonLink to={`/practice?start=topic&topic=${encodeURIComponent(entry.topicId!)}`} variant="secondary" className="flex-1 sm:flex-none">
              টপিক কুইজ
            </ButtonLink>
          )}
          <Button variant={progress?.completed ? 'secondary' : 'primary'} onClick={markComplete} className="flex-1 sm:flex-none" icon={progress?.completed ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}>
            {progress?.completed ? 'অসম্পন্ন করুন' : 'সম্পন্ন করুন'}
          </Button>
        </div>
      </Card>

      <nav className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="পাঠের নেভিগেশন">
        {prev ? (
          <Link to={prev.path} className="tile tile-hover flex items-center gap-3 p-4">
            <ArrowLeft className="h-4 w-4 shrink-0 text-ink-400" />
            <span className="min-w-0">
              <span className="block text-[11.5px] text-ink-500">আগের পাঠ</span>
              <span className="block truncate text-[14px] font-semibold">{prev.lesson.titleBn}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <button onClick={() => navigate(next.path)} className="tile tile-hover flex items-center gap-3 p-4 text-right sm:col-start-2">
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] text-ink-500">পরের পাঠ</span>
              <span className="block truncate text-[14px] font-semibold">{next.lesson.titleBn}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-400" />
          </button>
        )}
      </nav>

      <NotesSheet open={notesOpen} onClose={() => setNotesOpen(false)} lessonId={lesson.id} title={lesson.titleBn} />
    </div>
  );
}

function ReaderSettings() {
  const settings = useStore((s) => s.settings);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)} aria-label="পড়ার সেটিংস" title="পড়ার সেটিংস">
        <Type className="h-[18px] w-[18px]" />
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="পড়ার সেটিংস" size="sm">
        <div className="space-y-4 pt-1">
          <div>
            <div className="mb-2 text-[13.5px] font-semibold">থিম</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { v: 'light', label: 'সাদা', cls: 'bg-white text-ink-900 ring-ink-200' },
                  { v: 'sepia', label: 'সেপিয়া', cls: 'bg-[#fbf3e4] text-[#3f3324] ring-[#e8d9bd]' },
                  { v: 'dark', label: 'গাঢ়', cls: 'bg-[#111814] text-[#e6ece8] ring-ink-700' },
                ] as const
              ).map((t) => (
                <button
                  key={t.v}
                  onClick={() => updateSettings({ readerTheme: t.v })}
                  className={cn('h-14 rounded-2xl text-[14px] font-semibold ring-1 ring-inset transition', t.cls, settings.readerTheme === t.v && 'ring-2 ring-brand-500')}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-[13.5px] font-semibold">লেখার আকার</div>
            <div className="grid grid-cols-3 gap-2">
              {(['sm', 'md', 'lg'] as const).map((s, i) => (
                <button
                  key={s}
                  onClick={() => updateSettings({ readerSize: s })}
                  className={cn('h-12 rounded-2xl bg-white font-bold ring-1 ring-inset ring-ink-200 transition', settings.readerSize === s && 'ring-2 ring-brand-500')}
                  style={{ fontSize: 13 + i * 3 }}
                >
                  অ
                </button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
    </>
  );
}

function Pyq({ batch, q, a, note }: { batch: string; q: string; a: string; note?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="glass rounded-2xl">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-start gap-3 p-4 text-left" aria-expanded={open}>
        <Badge tone="ink" className="mt-0.5">
          {batch}
        </Badge>
        <span className="flex-1 text-[14.5px] font-semibold leading-snug">{q}</span>
        <ChevronDown className={cn('mt-0.5 h-4 w-4 shrink-0 text-ink-400 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="animate-fade-in border-t border-ink-900/[0.06] px-4 pb-4 pt-3">
          <p className="text-[14.5px] font-semibold text-brand-800">উত্তর: {a}</p>
          {note && <p className="mt-1 text-[13px] text-ink-500">{note}</p>}
        </div>
      )}
    </div>
  );
}

function CheckpointQuiz({ lessonId, quiz }: { lessonId: string; quiz: { id: string; questionTextBn: string; options: { key: OptionKey; textBn: string; isCorrect: boolean }[]; explanationBn: string }[] }) {
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const best = useStore((s) => s.lessons[lessonId]?.quizBest);
  const done = Object.keys(answers).length === quiz.length;
  const score = useMemo(() => quiz.filter((q) => q.options.find((o) => o.key === answers[q.id])?.isCorrect).length, [answers, quiz]);
  const recorded = useRef(false);

  useEffect(() => {
    if (!done || recorded.current) return;
    recorded.current = true;
    update((s) => {
      const p = s.lessons[lessonId] ?? emptyProgress();
      return { lessons: { ...s.lessons, [lessonId]: { ...p, quizBest: Math.max(p.quizBest ?? 0, score), quizTotal: quiz.length } } };
    });
    logActivity({ questions: quiz.length, correct: score }, score * 3);
  }, [done, score, lessonId, quiz.length]);

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-bold">চেকপয়েন্ট কুইজ</h2>
          <p className="text-[12.5px] text-ink-500">পাঠ কতটা মনে আছে যাচাই করুন{best !== undefined ? ` • সেরা স্কোর ${bn(best)}/${bn(quiz.length)}` : ''}</p>
        </div>
        {done && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setAnswers({});
              recorded.current = false;
            }}
          >
            আবার দিন
          </Button>
        )}
      </div>
      <div className="space-y-3">
        {quiz.map((q, qi) => {
          const chosen = answers[q.id];
          return (
            <Card key={q.id}>
              <p className="text-[15px] font-semibold leading-relaxed">
                <span className="num mr-1 text-ink-400">{bn(qi + 1)}.</span>
                {q.questionTextBn}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {q.options.map((o) => {
                  const show = !!chosen;
                  const state = !show ? 'idle' : o.isCorrect ? 'right' : chosen === o.key ? 'wrong' : 'muted';
                  return (
                    <button
                      key={o.key}
                      disabled={show}
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.key }))}
                      className={cn(
                        'rounded-xl border px-3.5 py-2.5 text-left text-[14px] font-medium transition',
                        state === 'idle' && 'border-ink-900/[0.08] bg-white/80 hover:border-brand-400 hover:bg-white',
                        state === 'right' && 'border-brand-500 bg-brand-100',
                        state === 'wrong' && 'border-rose-300 bg-rose-50',
                        state === 'muted' && 'border-transparent bg-white/40 text-ink-400'
                      )}
                    >
                      {o.textBn}
                    </button>
                  );
                })}
              </div>
              {chosen && <p className="mt-3 animate-fade-in rounded-xl bg-ink-900/[0.03] p-3 text-[13.5px] leading-relaxed text-ink-700">{q.explanationBn}</p>}
            </Card>
          );
        })}
      </div>
      {done && (
        <Card tone="ink" className="mt-3 text-center">
          <div className="num text-[26px] font-extrabold text-brand-300">
            {bn(score)}/{bn(quiz.length)}
          </div>
          <p className="text-[13.5px] text-white/75">{score === quiz.length ? 'নিখুঁত! পাঠটি সম্পন্ন চিহ্নিত করতে পারেন।' : 'ব্যাখ্যাগুলো আরেকবার দেখে নিন।'}</p>
        </Card>
      )}
    </section>
  );
}

function NotesSheet({ open, onClose, lessonId, title }: { open: boolean; onClose: () => void; lessonId: string; title: string }) {
  const saved = useStore((s) => s.notes[lessonId]);
  const [text, setText] = useState(saved?.content ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timer = useRef<number>();

  useEffect(() => {
    if (open) {
      setText(getState().notes[lessonId]?.content ?? '');
      setStatus('idle');
    }
  }, [open, lessonId]);

  const persist = (value: string) => {
    update((s) => {
      const notes = { ...s.notes };
      if (value.trim()) notes[lessonId] = { content: value, updatedAt: new Date().toISOString() };
      else delete notes[lessonId];
      return { notes };
    });
    setStatus('saved');
  };

  const onChange = (v: string) => {
    setText(v);
    setStatus('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => persist(v), 500);
  };

  const close = () => {
    window.clearTimeout(timer.current);
    if (status === 'saving') persist(text);
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} title="আমার নোট" description={title} variant="side" size="lg">
      <textarea
        data-autofocus
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder="এই পাঠের গুরুত্বপূর্ণ পয়েন্ট, নিজের ভাষায় সারাংশ, মনে রাখার কৌশল…"
        className="field min-h-[50dvh] resize-none text-[15px] leading-relaxed sm:min-h-[calc(100dvh-220px)]"
      />
      <div className="mt-2 flex justify-between text-[12px] text-ink-500">
        <span>{bn(wordCount(text))} শব্দ</span>
        <span className="flex items-center gap-1">
          {status === 'saving' ? 'সংরক্ষণ হচ্ছে…' : status === 'saved' ? <><Check className="h-3.5 w-3.5 text-brand-600" /> সংরক্ষিত</> : saved?.updatedAt ? `শেষ সম্পাদনা ${relativeDay(saved.updatedAt)}` : 'স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়'}
        </span>
      </div>
    </Sheet>
  );
}
