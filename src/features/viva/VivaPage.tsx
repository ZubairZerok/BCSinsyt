import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Eye, Keyboard, Lightbulb, Mic, MicOff, RefreshCw, Send, Shuffle, Square } from 'lucide-react';
import { logActivity, update, useStore, uid } from '../../lib/store';
import { cn } from '../../lib/cn';
import { bn, clock, relativeDay, wordCount } from '../../lib/bn';
import { PageHeader } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/Progress';
import { toast } from '../../components/ui/Toast';
import { VIVA_CATEGORIES, VIVA_QUESTIONS } from '../../data/viva';
import { AI_ENABLED, evaluateViva } from '../../services/evaluator';
import type { VivaAttempt, VivaQuestion } from '../../types';

// Minimal typing for the (prefixed) Web Speech API.
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
function getRecognition(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Cat = VivaQuestion['category'] | 'all';

export default function VivaPage() {
  const attempts = useStore((s) => s.viva);
  const [cat, setCat] = useState<Cat>('all');
  const pool = useMemo(() => VIVA_QUESTIONS.filter((q) => cat === 'all' || q.category === cat), [cat]);
  const [current, setCurrent] = useState<VivaQuestion>(() => VIVA_QUESTIONS[0]);
  const [answer, setAnswer] = useState('');
  const [mode, setMode] = useState<'voice' | 'type'>(() => (getRecognition() ? 'voice' : 'type'));
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<VivaAttempt | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = !!getRecognition();

  useEffect(() => {
    if (!listening) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [listening]);

  useEffect(() => () => recRef.current?.abort(), []);

  const pick = (q: VivaQuestion) => {
    recRef.current?.abort();
    setListening(false);
    setCurrent(q);
    setAnswer('');
    setInterim('');
    setSeconds(0);
    setResult(null);
    setShowGuide(false);
  };

  const shuffle = () => {
    const others = pool.filter((q) => q.id !== current.id);
    const list = others.length ? others : pool;
    pick(list[Math.floor(Math.random() * list.length)]);
  };

  const startListening = () => {
    const Rec = getRecognition();
    if (!Rec) {
      setMode('type');
      return;
    }
    const rec = new Rec();
    rec.lang = current.category === 'english' ? 'en-US' : 'bn-BD';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let finalText = '';
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + ' ';
        else interimText += r[0].transcript;
      }
      if (finalText) setAnswer((a) => (a ? a.trimEnd() + ' ' : '') + finalText.trim());
      setInterim(interimText);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        toast('মাইক্রোফোনের অনুমতি পাওয়া যায়নি — টাইপ করে উত্তর দিন', 'warn');
        setMode('type');
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
        toast('ভয়েস শনাক্তকরণে সমস্যা হয়েছে — আবার চেষ্টা করুন', 'warn');
      }
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
    };
    try {
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      toast('মাইক্রোফোন চালু করা যায়নি', 'warn');
    }
  };

  const stopListening = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const submit = async () => {
    if (listening) stopListening();
    const text = answer.trim();
    if (wordCount(text) < 5) {
      toast('মূল্যায়নের জন্য আরেকটু বিস্তারিত উত্তর দিন', 'warn');
      return;
    }
    setBusy(true);
    const ev = await evaluateViva(current, text, seconds || undefined);
    const attempt: VivaAttempt = { id: uid('va'), questionId: current.id, answer: text, at: new Date().toISOString(), ...ev };
    update((s) => ({ viva: [attempt, ...s.viva].slice(0, 100) }));
    logActivity({}, 10);
    setResult(attempt);
    setBusy(false);
  };

  const answerFollowUp = () => {
    if (!result) return;
    pick({ ...current, id: `${current.id}_f${Date.now().toString(36)}`, questionBn: result.followUp, followUps: current.followUps.filter((f) => f !== result.followUp) });
  };

  const words = wordCount(answer);
  const recent = attempts.slice(0, 6);

  return (
    <div>
      <PageHeader
        eyebrow={<><Mic className="h-3.5 w-3.5" /> ভাইভা</>}
        title="বোর্ডের সামনে বসার আগে অনুশীলন"
        description="প্রশ্ন শুনে জোরে উত্তর দিন। স্পষ্টতা, বিষয়বস্তু ও আত্মবিশ্বাস — তিন দিকেই ফিডব্যাক পাবেন।"
      />

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        <button onClick={() => setCat('all')} className={cn('chip', cat === 'all' ? 'chip-on' : 'chip-off')}>
          সব
        </button>
        {VIVA_CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setCat(c.value)} className={cn('chip', cat === c.value ? 'chip-on' : 'chip-off')}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card tone="ink" pad="lg" className="relative overflow-hidden">
            <div aria-hidden className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-400/20 blur-2xl" />
            <div className="relative">
              <div className="mb-3 flex items-center justify-between gap-2">
                <Badge tone="lime">{VIVA_CATEGORIES.find((c) => c.value === current.category)?.label}</Badge>
                <Button variant="ghost" size="sm" className="text-white/80 hover:bg-white/10 hover:text-white" icon={<Shuffle className="h-4 w-4" />} onClick={shuffle}>
                  অন্য প্রশ্ন
                </Button>
              </div>
              <p className="text-[20px] font-bold leading-relaxed text-white sm:text-[23px]">{current.questionBn}</p>
              <button onClick={() => setShowGuide((v) => !v)} className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-300 hover:text-brand-200">
                <Lightbulb className="h-4 w-4" /> {showGuide ? 'পরামর্শ লুকান' : 'কীভাবে উত্তর দেবেন?'}
              </button>
              {showGuide && <p className="mt-2 animate-fade-in rounded-2xl bg-white/[0.07] p-3 text-[13.5px] leading-relaxed text-white/80">{current.guidelinesBn}</p>}
            </div>
          </Card>

          {!result ? (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <div className="inline-flex rounded-xl bg-ink-900/[0.05] p-1">
                  <button
                    onClick={() => setMode('voice')}
                    disabled={!supported}
                    className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition disabled:opacity-40', mode === 'voice' ? 'bg-white shadow-sm' : 'text-ink-500')}
                  >
                    <Mic className="h-3.5 w-3.5" /> বলে
                  </button>
                  <button
                    onClick={() => {
                      if (listening) stopListening();
                      setMode('type');
                    }}
                    className={cn('inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition', mode === 'type' ? 'bg-white shadow-sm' : 'text-ink-500')}
                  >
                    <Keyboard className="h-3.5 w-3.5" /> লিখে
                  </button>
                </div>
                <span className="num text-[13px] font-semibold text-ink-500">
                  {bn(words)} শব্দ{seconds ? ` • ${clock(seconds)}` : ''}
                </span>
              </div>

              {mode === 'voice' && (
                <div className="flex flex-col items-center py-4">
                  <button
                    onClick={listening ? stopListening : startListening}
                    className={cn(
                      'relative flex h-24 w-24 items-center justify-center rounded-full transition active:scale-95',
                      listening ? 'bg-rose-500 text-white shadow-[0_0_0_10px_rgba(244,63,94,0.15)]' : 'bg-brand-400 text-ink-900 shadow-lime hover:bg-brand-300'
                    )}
                    aria-label={listening ? 'রেকর্ডিং থামান' : 'বলা শুরু করুন'}
                  >
                    {listening && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/40" />}
                    {listening ? <Square className="relative h-8 w-8 fill-white" /> : <Mic className="h-10 w-10" />}
                  </button>
                  <p className="mt-3 text-[13px] text-ink-500">{listening ? 'শুনছি… বলা শেষ হলে থামান' : 'চাপ দিয়ে উত্তর বলা শুরু করুন'}</p>
                  {!supported && (
                    <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-amber-700">
                      <MicOff className="h-4 w-4" /> এই ব্রাউজারে ভয়েস ইনপুট নেই — Chrome ব্যবহার করুন বা লিখে উত্তর দিন।
                    </p>
                  )}
                </div>
              )}

              <textarea
                value={answer + (interim ? (answer ? ' ' : '') + interim : '')}
                onChange={(e) => {
                  setInterim('');
                  setAnswer(e.target.value);
                }}
                readOnly={listening}
                placeholder={mode === 'voice' ? 'আপনার কথা এখানে লেখা হবে — চাইলে সম্পাদনাও করতে পারবেন।' : 'উত্তরটি বলার ভঙ্গিতে লিখুন…'}
                className="field min-h-[160px] resize-y text-[15px] leading-relaxed"
                aria-label="আপনার উত্তর"
              />
              <div className="mt-3 flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setAnswer('');
                    setSeconds(0);
                  }}
                  disabled={!answer}
                >
                  মুছুন
                </Button>
                <Button className="flex-1" onClick={submit} loading={busy} icon={<Send className="h-4 w-4" />}>
                  মূল্যায়ন নিন
                </Button>
              </div>
              <p className="mt-2 text-[12px] text-ink-400">{AI_ENABLED ? 'AI মূল্যায়ন (ব্যর্থ হলে রুব্রিক)।' : 'রুব্রিক মূল্যায়ন: প্রাসঙ্গিক বিষয়, বাক্যের স্পষ্টতা, দ্বিধাসূচক শব্দ ও দৈর্ঘ্য দেখে।'}</p>
            </Card>
          ) : (
            <Card className="animate-rise-in">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[16px] font-bold">আপনার ফলাফল</h2>
                <Badge tone={result.engine === 'ai' ? 'violet' : 'ink'}>{result.engine === 'ai' ? 'AI' : 'রুব্রিক'}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ['বিষয়বস্তু', result.scores.content],
                    ['স্পষ্টতা', result.scores.clarity],
                    ['আত্মবিশ্বাস', result.scores.confidence],
                  ] as const
                ).map(([l, v]) => (
                  <div key={l} className="rounded-2xl bg-white/80 p-3 text-center ring-1 ring-inset ring-ink-900/[0.06]">
                    <div className="num text-[24px] font-extrabold">{bn(v)}</div>
                    <div className="text-[12px] text-ink-500">{l}</div>
                    <ProgressBar value={v} size="sm" className="mt-2" tone={v >= 70 ? 'lime' : v >= 45 ? 'amber' : 'rose'} />
                  </div>
                ))}
              </div>
              <ul className="mt-4 space-y-2">
                {result.feedback.map((f, i) => (
                  <li key={i} className="flex gap-2 text-[14px] leading-relaxed text-ink-700">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-inset ring-brand-200">
                <div className="text-[12.5px] font-semibold text-brand-800">বোর্ডের সম্ভাব্য পরের প্রশ্ন</div>
                <p className="mt-1 text-[15px] font-semibold">{result.followUp}</p>
              </div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button variant="dark" className="flex-1" onClick={answerFollowUp}>
                  ফলো-আপের উত্তর দিন
                </Button>
                <Button variant="secondary" className="flex-1" icon={<RefreshCw className="h-4 w-4" />} onClick={() => pick(current)}>
                  আবার চেষ্টা
                </Button>
                <Button variant="secondary" className="flex-1" icon={<Shuffle className="h-4 w-4" />} onClick={shuffle}>
                  নতুন প্রশ্ন
                </Button>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <section>
            <SectionTitle title="প্রশ্ন তালিকা" hint={`${bn(pool.length)}টি প্রশ্ন`} />
            <Card pad="none" className="max-h-[420px] divide-y overflow-y-auto [&>*]:border-ink-900/[0.06]">
              {pool.map((q) => (
                <button
                  key={q.id}
                  onClick={() => pick(q)}
                  className={cn('flex w-full items-start gap-2 px-4 py-3 text-left text-[13.5px] transition', q.id === current.id ? 'bg-ink-900 text-white' : 'hover:bg-white/70')}
                >
                  <Eye className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', q.id === current.id ? 'text-brand-300' : 'text-ink-300')} />
                  <span className="line-clamp-2">{q.questionBn}</span>
                </button>
              ))}
            </Card>
          </section>
          {recent.length > 0 && (
            <section>
              <SectionTitle title="সাম্প্রতিক অনুশীলন" />
              <div className="space-y-2">
                {recent.map((a) => {
                  const q = VIVA_QUESTIONS.find((x) => x.id === a.questionId.split('_f')[0]);
                  const avg = Math.round((a.scores.clarity + a.scores.content + a.scores.confidence) / 3);
                  return (
                    <details key={a.id} className="glass group rounded-2xl">
                      <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                        <span className={cn('num rounded-lg px-2 py-1 text-[12.5px] font-bold', avg >= 70 ? 'bg-brand-100 text-brand-900' : avg >= 45 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700')}>{bn(avg)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold">{q?.questionBn ?? 'ফলো-আপ প্রশ্ন'}</span>
                          <span className="block text-[11.5px] text-ink-500">{relativeDay(a.at)}</span>
                        </span>
                        <ChevronDown className="h-4 w-4 text-ink-400 transition group-open:rotate-180" />
                      </summary>
                      <p className="border-t border-ink-900/[0.06] px-3 pb-3 pt-2 text-[13px] leading-relaxed text-ink-600">{a.answer}</p>
                    </details>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
