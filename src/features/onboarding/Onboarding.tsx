import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Sheet } from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { bn, bnOrdinal } from '../../lib/bn';
import { updateProfile, useStore } from '../../lib/store';
import type { Stage } from '../../types';
import { toast } from '../../components/ui/Toast';

export const STAGES: { value: Stage; label: string; hint: string }[] = [
  { value: 'Preliminary', label: 'প্রিলিমিনারি', hint: '২০০ নম্বরের MCQ' },
  { value: 'Written', label: 'লিখিত', hint: 'বিষয়ভিত্তিক লিখিত উত্তর' },
  { value: 'Viva', label: 'ভাইভা', hint: 'মৌখিক পরীক্ষা' },
  { value: 'All-Rounder', label: 'সবগুলো', hint: 'শুরু থেকে শেষ পর্যন্ত' },
];
const GOALS = [30, 60, 90, 120, 180];
const BATCHES = [49, 50, 51, 52, 53];
export const CADRES = ['প্রশাসন', 'পররাষ্ট্র', 'পুলিশ', 'কর', 'কাস্টমস ও আবগারি', 'নিরীক্ষা ও হিসাব', 'শিক্ষা', 'স্বাস্থ্য', 'কৃষি', 'অন্যান্য'];

export function Onboarding() {
  const profile = useStore((s) => s.profile);
  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile.name);
  const [batch, setBatch] = useState(profile.targetBatch);
  const [cadre, setCadre] = useState(profile.targetCadre);
  const [stage, setStage] = useState<Stage>(profile.stage);
  const [goal, setGoal] = useState(profile.dailyGoalMinutes);
  const [examDate, setExamDate] = useState(profile.examDate ?? '');

  if (profile.onboarded) return null;

  const finish = (skip = false) => {
    updateProfile(
      skip
        ? { onboarded: true }
        : { onboarded: true, name: name.trim(), targetBatch: batch, targetCadre: cadre, stage, dailyGoalMinutes: goal, examDate: examDate || undefined }
    );
    toast(skip ? 'স্বাগতম! প্রোফাইল থেকে যেকোনো সময় লক্ষ্য বদলাতে পারবেন।' : `স্বাগতম${name.trim() ? `, ${name.trim()}` : ''}! আপনার পরিকল্পনা তৈরি।`);
  };

  const steps = [
    {
      title: 'BCSinsyt-এ স্বাগতম',
      description: '৩০ সেকেন্ডে আপনার লক্ষ্য ঠিক করে নিই — সেই অনুযায়ী প্রতিদিনের পরিকল্পনা তৈরি হবে।',
      body: (
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[13.5px] font-semibold">আপনার নাম</span>
            <input data-autofocus className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: তানভীর" maxLength={40} autoComplete="given-name" />
          </label>
          <div>
            <span className="mb-1.5 block text-[13.5px] font-semibold">লক্ষ্য বিসিএস</span>
            <div className="flex flex-wrap gap-2">
              {BATCHES.map((b) => (
                <button key={b} onClick={() => setBatch(b)} className={cn('chip', batch === b ? 'chip-on' : 'chip-off')}>
                  {bnOrdinal(b)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-[13.5px] font-semibold">পছন্দের ক্যাডার</span>
            <div className="flex flex-wrap gap-2">
              {CADRES.map((c) => (
                <button key={c} onClick={() => setCadre(c)} className={cn('chip', cadre === c ? 'chip-on' : 'chip-off')}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'এখন কোন ধাপের প্রস্তুতি?',
      description: 'হোম স্ক্রিনের দৈনিক মিশন এই ধাপ অনুযায়ী সাজানো হবে।',
      body: (
        <div className="grid grid-cols-2 gap-2.5">
          {STAGES.map((s) => (
            <button
              key={s.value}
              onClick={() => setStage(s.value)}
              className={cn(
                'relative rounded-2xl border p-4 text-left transition active:scale-[0.98]',
                stage === s.value ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200/70 bg-white/80 hover:border-ink-300'
              )}
            >
              {stage === s.value && <Check className="absolute right-3 top-3 h-4 w-4 text-brand-300" />}
              <span className="block text-[15px] font-bold">{s.label}</span>
              <span className={cn('mt-0.5 block text-[12.5px]', stage === s.value ? 'text-white/70' : 'text-ink-500')}>{s.hint}</span>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: 'প্রতিদিন কত সময় দেবেন?',
      description: 'বাস্তবসম্মত লক্ষ্য ধরে রাখাই ধারাবাহিকতার চাবিকাঠি।',
      body: (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button key={g} onClick={() => setGoal(g)} className={cn('chip', goal === g ? 'chip-on' : 'chip-off')}>
                {g >= 60 ? `${bn(g / 60)} ঘণ্টা` : `${bn(g)} মিনিট`}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[13.5px] font-semibold">
              সম্ভাব্য পরীক্ষার তারিখ <span className="font-normal text-ink-500">(ঐচ্ছিক)</span>
            </span>
            <input type="date" className="field" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            <span className="mt-1 block text-[12.5px] text-ink-500">দিলে হোমে কাউন্টডাউন দেখাবে।</span>
          </label>
        </div>
      ),
    },
  ];

  const current = steps[step];
  const last = step === steps.length - 1;

  return (
    <Sheet
      open
      onClose={() => finish(true)}
      title={current.title}
      description={current.description}
      size="md"
      footer={
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep(step - 1)}>
              পেছনে
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => finish(true)}>
              এড়িয়ে যান
            </Button>
          )}
          <div className="mx-auto flex gap-1.5" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={cn('h-1.5 rounded-full transition-all', i === step ? 'w-5 bg-ink-900' : 'w-1.5 bg-ink-900/15')} />
            ))}
          </div>
          <Button
            variant={last ? 'primary' : 'dark'}
            iconRight={last ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            onClick={() => (last ? finish() : setStep(step + 1))}
          >
            {last ? 'শুরু করি' : 'পরবর্তী'}
          </Button>
        </div>
      }
    >
      <div className="pt-2">{current.body}</div>
    </Sheet>
  );
}
