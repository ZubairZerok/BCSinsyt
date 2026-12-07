import React, { useMemo, useRef, useState } from 'react';
import { Activity, Award, BookOpenCheck, Crown, Download, Flame, Layers, Pencil, RotateCcw, ShieldCheck, Sparkles, Target, Timer, Upload, UserRound } from 'lucide-react';
import { exportData, importData, resetState, updateProfile, updateSettings, useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { addDays, bn, bnDate, bnOrdinal, dayKey, formatDuration } from '../../lib/bn';
import { PageHeader, Stat } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/Progress';
import { ConfirmSheet, Sheet } from '../../components/ui/Sheet';
import { toast } from '../../components/ui/Toast';
import { CADRES, STAGES } from '../onboarding/Onboarding';
import { Toggle } from '../practice/PracticeHub';
import { SUBJECTS, allFlashcards } from '../../services/content';
import { computeStreak, expectedNet, levelFromXp, subjectPerformance, totalStudyMinutes } from '../../services/stats';
import { AI_ENABLED } from '../../services/evaluator';
import type { DayActivity, Profile, Stage } from '../../types';

const WEEKS = 18;

function intensity(d: DayActivity | undefined): number {
  if (!d) return 0;
  const score = d.minutes + d.questions * 0.6 + d.cards * 0.3 + d.lessons * 10 + d.written * 15;
  if (score <= 0) return 0;
  if (score < 10) return 1;
  if (score < 30) return 2;
  if (score < 60) return 3;
  return 4;
}
const HEAT = ['bg-ink-900/[0.06]', 'bg-brand-200', 'bg-brand-300', 'bg-brand-500', 'bg-brand-700'];

export default function ProfilePage() {
  const profile = useStore((s) => s.profile);
  const settings = useStore((s) => s.settings);
  const activity = useStore((s) => s.activity);
  const qstats = useStore((s) => s.qstats);
  const customQuestions = useStore((s) => s.customQuestions);
  const lessons = useStore((s) => s.lessons);
  const cards = useStore((s) => s.cards);
  const customCards = useStore((s) => s.customCards);
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const perf = useMemo(() => subjectPerformance(qstats, customQuestions), [qstats, customQuestions]);
  const streak = useMemo(() => computeStreak(activity), [activity]);
  const minutes = totalStudyMinutes(activity);
  const lvl = levelFromXp(profile.xp);
  const totals = useMemo(() => {
    let attempts = 0;
    let correct = 0;
    Object.values(qstats).forEach((q) => {
      attempts += q.attempts;
      correct += q.correct;
    });
    return { attempts, correct, distinct: Object.keys(qstats).length };
  }, [qstats]);
  const lessonsDone = Object.values(lessons).filter((l) => l.completed).length;
  const cardsStudied = Object.keys(cards).length;
  const deckSize = allFlashcards(customCards).length;
  const expected = expectedNet(perf);

  const heat = useMemo(() => {
    const today = new Date();
    const start = addDays(today, -(today.getDay() + (WEEKS - 1) * 7));
    const cols: { key: string; level: number; future: boolean; d: DayActivity | undefined }[][] = [];
    for (let w = 0; w < WEEKS; w++) {
      const col = [];
      for (let i = 0; i < 7; i++) {
        const date = addDays(start, w * 7 + i);
        const key = dayKey(date);
        col.push({ key, level: intensity(activity[key]), future: date > today, d: activity[key] });
      }
      cols.push(col);
    }
    const activeDays = Object.values(activity).filter((d) => intensity(d) > 0).length;
    return { cols, activeDays };
  }, [activity]);

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bcsinsyt-backup-${dayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast('ফাইলটি অনেক বড়', 'error');
      return;
    }
    file
      .text()
      .then((t) => setPendingImport(t))
      .catch(() => toast('ফাইল পড়া যায়নি', 'error'));
  };

  const stageLabel = STAGES.find((s) => s.value === profile.stage)?.label ?? profile.stage;

  return (
    <div>
      <PageHeader eyebrow={<><UserRound className="h-3.5 w-3.5" /> প্রোফাইল</>} title="আপনার অগ্রগতি" description="সব তথ্য শুধু এই ডিভাইসে থাকে — নিয়মিত ব্যাকআপ নিন।" />

      <Card tone="ink" pad="lg" className="relative mb-6 overflow-hidden">
        <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-400/25 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-brand-400 text-[26px] font-extrabold text-ink-900">
              {(profile.name.trim()[0] ?? 'ব').toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-[22px] font-extrabold text-white">{profile.name.trim() || 'নাম যোগ করুন'}</h2>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge tone="lime">{bnOrdinal(profile.targetBatch)} বিসিএস</Badge>
                <span className="inline-flex h-6 items-center rounded-full bg-white/10 px-2.5 text-[12px] font-semibold text-white/85">{profile.targetCadre}</span>
                <span className="inline-flex h-6 items-center rounded-full bg-white/10 px-2.5 text-[12px] font-semibold text-white/85">{stageLabel}</span>
              </div>
            </div>
          </div>
          <div className="flex-1 sm:pl-4">
            <div className="flex items-center justify-between text-[12.5px] text-white/70">
              <span>লেভেল {bn(lvl.level)}</span>
              <span className="num">
                {bn(lvl.into)}/{bn(lvl.need)} XP
              </span>
            </div>
            <ProgressBar value={lvl.into} max={lvl.need} className="mt-1.5 bg-white/10" />
            {profile.examDate && <div className="mt-2 text-[12.5px] text-white/70">পরীক্ষা: {bnDate(profile.examDate)}</div>}
          </div>
          <Button variant="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditOpen(true)} className="sm:self-start">
            সম্পাদনা
          </Button>
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="উত্তর দেওয়া প্রশ্ন" value={bn(totals.attempts)} hint={`${bn(totals.distinct)}টি আলাদা প্রশ্ন`} icon={<Target />} />
        <Stat label="সামগ্রিক নির্ভুলতা" value={totals.attempts ? `${bn(Math.round((totals.correct / totals.attempts) * 100))}%` : '—'} hint={`${bn(totals.correct)}টি সঠিক`} icon={<Activity />} />
        <Stat label="পড়াশোনার সময়" value={minutes >= 60 ? `${bn(Math.floor(minutes / 60))}ঘ ${bn(minutes % 60)}মি` : `${bn(minutes)} মি`} hint="সক্রিয় সময়ের হিসাব" icon={<Timer />} />
        <Stat label="ধারাবাহিকতা" value={`${bn(streak.current)} দিন`} hint={`সেরা ${bn(streak.best)} দিন`} icon={<Flame />} />
        <Stat label="সম্পন্ন পাঠ" value={bn(lessonsDone)} icon={<BookOpenCheck />} />
        <Stat label="ফ্ল্যাশকার্ড শেখা" value={`${bn(cardsStudied)}/${bn(deckSize)}`} icon={<Layers />} />
        <Stat label="ব্যাটল রেটিং" value={bn(profile.elo)} icon={<Crown />} />
        <Stat label="মোট XP" value={bn(profile.xp)} icon={<Award />} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <section>
            <SectionTitle title="কার্যকলাপ" hint={`গত ${bn(WEEKS)} সপ্তাহ • মোট ${bn(heat.activeDays)} সক্রিয় দিন`} />
            <Card>
              <div className="no-scrollbar overflow-x-auto">
                <div className="flex min-w-max gap-[3px]">
                  {heat.cols.map((col, i) => (
                    <div key={i} className="flex flex-col gap-[3px]">
                      {col.map((c) => (
                        <div
                          key={c.key}
                          title={c.future ? '' : `${bnDate(c.key)}: ${c.d ? `${bn(c.d.minutes)} মিনিট, ${bn(c.d.questions)} প্রশ্ন, ${bn(c.d.cards)} কার্ড` : 'কোনো কার্যকলাপ নেই'}`}
                          className={cn('h-[13px] w-[13px] rounded-[4px] sm:h-[15px] sm:w-[15px]', c.future ? 'bg-transparent' : HEAT[c.level])}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-1.5 text-[11.5px] text-ink-500">
                কম
                {HEAT.map((h) => (
                  <span key={h} className={cn('h-3 w-3 rounded-[3px]', h)} />
                ))}
                বেশি
              </div>
            </Card>
          </section>

          <section>
            <SectionTitle title="বিষয়ভিত্তিক অবস্থা" hint={`সম্ভাব্য প্রিলি স্কোর ~${bn(Math.round(expected))}/২০০ (সব প্রশ্নের উত্তর দিলে, −০.৫ কাটা ধরে)`} />
            <Card pad="none" className="overflow-hidden">
              <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 border-b border-ink-900/[0.06] px-4 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-400">
                <span>বিষয়</span>
                <span className="w-16 text-right">নির্ভুলতা</span>
                <span className="w-16 text-right">প্রত্যাশিত</span>
              </div>
              {SUBJECTS.map((s) => {
                const p = perf.find((x) => x.code === s.code)!;
                const exp = s.marks * Math.max(0, 1.5 * p.smoothed - 0.5);
                return (
                  <div key={s.code} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 border-b border-ink-900/[0.04] px-4 py-2.5 last:border-0">
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold">{s.nameBn}</div>
                      <div className="num text-[11.5px] text-ink-500">
                        {bn(p.attempted)}/{bn(p.bankSize)} প্রশ্ন • {bn(s.marks)} নম্বর
                      </div>
                    </div>
                    <span className={cn('num w-16 text-right text-[13.5px] font-bold', p.accuracy === null ? 'text-ink-300' : p.accuracy >= 70 ? 'text-brand-700' : p.accuracy >= 50 ? 'text-amber-600' : 'text-rose-600')}>
                      {p.accuracy === null ? '—' : `${bn(p.accuracy)}%`}
                    </span>
                    <span className="num w-16 text-right text-[13.5px] font-semibold text-ink-700">
                      {p.attempts ? `${bn(Math.round(exp))}/${bn(s.marks)}` : '—'}
                    </span>
                  </div>
                );
              })}
            </Card>
          </section>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <section>
            <SectionTitle title="অনুশীলনের সেটিংস" />
            <div className="space-y-2">
              <Toggle label="সঙ্গে সঙ্গে উত্তর দেখান" hint="কুইজে প্রতিটি উত্তরের পর সঠিক উত্তর ও ব্যাখ্যা" checked={settings.instantFeedback} onChange={(v) => updateSettings({ instantFeedback: v })} />
              <Toggle label="বিকল্পের ক্রম এলোমেলো করুন" hint="মুখস্থ অবস্থান থেকে উত্তর দেওয়া এড়াতে" checked={settings.shuffleOptions} onChange={(v) => updateSettings({ shuffleOptions: v })} />
              <Toggle label="অ্যানিমেশন কমান" hint="কনফেটি ও নড়াচড়া বন্ধ রাখে" checked={settings.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
            </div>
          </section>

          <section>
            <SectionTitle title="ডেটা ও গোপনীয়তা" />
            <Card>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                <p className="text-[13px] leading-relaxed text-ink-600">
                  কোনো অ্যাকাউন্ট বা সার্ভার নেই — আপনার উত্তর, নোট ও অগ্রগতি এই ব্রাউজারেই সংরক্ষিত। ব্রাউজারের ডেটা মুছলে সব হারাবে, তাই ব্যাকআপ ফাইল রাখুন; অন্য ডিভাইসে সেই ফাইল ইমপোর্ট করলেই সব ফিরে আসবে।
                </p>
              </div>
              <div className="mt-3 flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-ink-400" />
                <p className="text-[13px] leading-relaxed text-ink-600">
                  {AI_ENABLED ? 'লিখিত ও ভাইভা মূল্যায়নে AI চালু আছে — মূল্যায়নের সময় শুধু সেই উত্তরটি AI সার্ভিসে পাঠানো হয়।' : 'লিখিত ও ভাইভা মূল্যায়ন রুব্রিক দিয়ে ডিভাইসেই হয় — কোনো লেখা বাইরে পাঠানো হয় না।'}
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="dark" icon={<Download className="h-4 w-4" />} onClick={download}>
                  ব্যাকআপ নিন
                </Button>
                <Button variant="secondary" icon={<Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>
                  ইমপোর্ট
                </Button>
                <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
              </div>
              <Button variant="danger" block className="mt-2" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setResetOpen(true)}>
                সব ডেটা মুছে নতুন করে শুরু
              </Button>
            </Card>
          </section>
        </div>
      </div>

      <EditProfileSheet open={editOpen} onClose={() => setEditOpen(false)} profile={profile} />
      <ConfirmSheet
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport && importData(pendingImport)) toast('ব্যাকআপ থেকে সব ডেটা ফিরিয়ে আনা হয়েছে');
          else toast('এটি BCSinsyt-এর বৈধ ব্যাকআপ ফাইল নয়', 'error');
        }}
        title="ব্যাকআপ ইমপোর্ট করবেন?"
        description="এই ডিভাইসের বর্তমান সব অগ্রগতি ব্যাকআপ ফাইলের ডেটা দিয়ে প্রতিস্থাপিত হবে।"
        confirmLabel="ইমপোর্ট করুন"
      />
      <ConfirmSheet
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetState();
          toast('সব ডেটা মুছে ফেলা হয়েছে');
        }}
        title="সব ডেটা মুছবেন?"
        description="প্রশ্নের ইতিহাস, ফ্ল্যাশকার্ড, নোট, লিখিত উত্তর — সব স্থায়ীভাবে মুছে যাবে। আগে ব্যাকআপ নেওয়ার পরামর্শ রইল।"
        confirmLabel="হ্যাঁ, সব মুছুন"
        danger
      />
    </div>
  );
}

function EditProfileSheet({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: Profile }) {
  const [form, setForm] = useState(profile);
  const [wasOpen, setWasOpen] = useState(false);
  if (open && !wasOpen) {
    setWasOpen(true);
    setForm(profile);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    updateProfile({
      name: form.name.trim().slice(0, 60),
      targetBatch: form.targetBatch,
      targetCadre: form.targetCadre,
      stage: form.stage,
      dailyGoalMinutes: Math.max(10, Math.min(600, form.dailyGoalMinutes || 60)),
      examDate: form.examDate || undefined,
      dob: form.dob || undefined,
      newCardsPerDay: Math.max(0, Math.min(100, form.newCardsPerDay)),
    });
    toast('প্রোফাইল হালনাগাদ হয়েছে');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="প্রোফাইল সম্পাদনা"
      size="lg"
      footer={
        <Button block onClick={save}>
          সংরক্ষণ করুন
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">নাম</span>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} className="field" placeholder="আপনার নাম" autoComplete="name" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">লক্ষ্য বিসিএস</span>
            <select value={form.targetBatch} onChange={(e) => set('targetBatch', Number(e.target.value))} className="field">
              {[49, 50, 51, 52, 53, 54].map((b) => (
                <option key={b} value={b}>
                  {bnOrdinal(b)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">পছন্দের ক্যাডার</span>
            <select value={form.targetCadre} onChange={(e) => set('targetCadre', e.target.value)} className="field">
              {(CADRES.includes(form.targetCadre) ? CADRES : [form.targetCadre, ...CADRES]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">প্রস্তুতির ধাপ</span>
            <select value={form.stage} onChange={(e) => set('stage', e.target.value as Stage)} className="field">
              {STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">দৈনিক লক্ষ্য (মিনিট)</span>
            <input type="number" inputMode="numeric" min={10} max={600} step={10} value={form.dailyGoalMinutes} onChange={(e) => set('dailyGoalMinutes', Number(e.target.value))} className="field" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">পরীক্ষার তারিখ</span>
            <input type="date" value={form.examDate ?? ''} min={dayKey()} onChange={(e) => set('examDate', e.target.value || undefined)} className="field" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">জন্মতারিখ</span>
            <input type="date" value={form.dob ?? ''} max={dayKey()} onChange={(e) => set('dob', e.target.value || undefined)} className="field" />
          </label>
        </div>
        <label className="block">
          <span className="mb-1 flex items-center justify-between text-[13px] font-semibold">
            দৈনিক নতুন ফ্ল্যাশকার্ড <span className="num text-ink-500">{bn(form.newCardsPerDay)}টি</span>
          </span>
          <input type="range" min={0} max={50} step={5} value={form.newCardsPerDay} onChange={(e) => set('newCardsPerDay', Number(e.target.value))} className="w-full accent-brand-500" />
        </label>
        <p className="text-[12px] text-ink-500">আনুমানিক সময়: দৈনিক {formatDuration(form.dailyGoalMinutes * 60)}।</p>
      </div>
    </Sheet>
  );
}
