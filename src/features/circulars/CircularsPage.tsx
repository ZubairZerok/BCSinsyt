import React, { useMemo, useState } from 'react';
import { BellRing, CalendarClock, Check, ExternalLink, FileText, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { update, updateProfile, useStore, uid } from '../../lib/store';
import { cn } from '../../lib/cn';
import { ageAt, bn, bnDate, dayKey, daysBetween, parseDayKey } from '../../lib/bn';
import { EmptyState, PageHeader } from '../../components/ui/Misc';
import { Card, SectionTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmSheet, Sheet } from '../../components/ui/Sheet';
import { toast } from '../../components/ui/Toast';
import type { TrackedCircular } from '../../types';

const STATUS: { value: TrackedCircular['status']; label: string }[] = [
  { value: 'interested', label: 'আগ্রহী' },
  { value: 'applied', label: 'আবেদন করেছি' },
  { value: 'admit', label: 'প্রবেশপত্র' },
  { value: 'exam_done', label: 'পরীক্ষা শেষ' },
];

const LINKS = [
  { href: 'https://bpsc.gov.bd', title: 'বাংলাদেশ সরকারি কর্ম কমিশন', detail: 'bpsc.gov.bd — বিজ্ঞপ্তি, সিলেবাস, ফলাফল' },
  { href: 'https://bpsc.teletalk.com.bd', title: 'অনলাইন আবেদন (টেলিটক)', detail: 'bpsc.teletalk.com.bd — আবেদন ও প্রবেশপত্র' },
];

function addYears(key: string, years: number) {
  const d = parseDayKey(key);
  d.setFullYear(d.getFullYear() + years);
  return dayKey(d);
}

function eligibility(dob: string | undefined, cutoff: string | undefined, maxAge: number | undefined) {
  if (!dob || !cutoff || !maxAge) return null;
  const age = ageAt(dob, cutoff);
  if (!age) return null;
  const ok = age.years < maxAge || (age.years === maxAge && age.months === 0 && age.days === 0);
  return { age, ok };
}

export default function CircularsPage() {
  const circulars = useStore((s) => s.circulars);
  const dob = useStore((s) => s.profile.dob);
  const [editing, setEditing] = useState<TrackedCircular | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<TrackedCircular | null>(null);
  const today = dayKey();

  const sorted = useMemo(() => {
    const active = circulars.filter((c) => c.status !== 'exam_done').sort((a, b) => a.deadline.localeCompare(b.deadline));
    const done = circulars.filter((c) => c.status === 'exam_done').sort((a, b) => b.deadline.localeCompare(a.deadline));
    return [...active, ...done];
  }, [circulars]);

  const setStatus = (id: string, status: TrackedCircular['status']) => update((s) => ({ circulars: s.circulars.map((c) => (c.id === id ? { ...c, status } : c)) }));

  return (
    <div>
      <PageHeader
        eyebrow={<><BellRing className="h-3.5 w-3.5" /> বিজ্ঞপ্তি</>}
        title="বিজ্ঞপ্তি, বয়স ও আবেদন ট্র্যাকার"
        description="যেসব বিজ্ঞপ্তিতে আবেদন করবেন সেগুলো এখানে রাখুন — শেষ তারিখ, বয়সসীমা ও আবেদনের অবস্থা এক জায়গায়।"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
            বিজ্ঞপ্তি যোগ করুন
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <section>
            <SectionTitle title="আমার ট্র্যাকার" hint={circulars.length ? `${bn(circulars.length)}টি বিজ্ঞপ্তি` : undefined} />
            {sorted.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<FileText />}
                  title="কোনো বিজ্ঞপ্তি যোগ করা হয়নি"
                  description="BPSC বা অন্য প্রতিষ্ঠানের বিজ্ঞপ্তি দেখে পদ, শেষ তারিখ ও বয়সসীমা যোগ করুন — বাকি দিন গুনে রাখবে এই তালিকা।"
                  action={
                    <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
                      প্রথম বিজ্ঞপ্তি যোগ করুন
                    </Button>
                  }
                />
              </Card>
            ) : (
              <div className="space-y-3">
                {sorted.map((c) => {
                  const left = daysBetween(new Date(), parseDayKey(c.deadline));
                  const done = c.status === 'exam_done';
                  const el = eligibility(dob, c.ageCutoffDate, c.maxAge);
                  const stepIdx = STATUS.findIndex((s) => s.value === c.status);
                  return (
                    <Card key={c.id} className={cn(done && 'opacity-70')}>
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-semibold text-ink-500">{c.organization}</div>
                          <h3 className="text-[16px] font-bold leading-snug">{c.post}</h3>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-500">
                              <CalendarClock className="h-3.5 w-3.5" /> শেষ তারিখ {bnDate(c.deadline)}
                            </span>
                            {!done &&
                              (c.status === 'interested' ? (
                                <Badge tone={left < 0 ? 'neutral' : left <= 3 ? 'rose' : left <= 10 ? 'amber' : 'lime'}>
                                  {left < 0 ? 'সময় শেষ' : left === 0 ? 'আজই শেষ দিন' : `${bn(left)} দিন বাকি`}
                                </Badge>
                              ) : null)}
                            {el && <Badge tone={el.ok ? 'green' : 'rose'}>{el.ok ? 'বয়সে যোগ্য' : 'বয়সসীমা পার'}</Badge>}
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          {c.link && (
                            <a href={c.link} target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-900/5" aria-label="বিজ্ঞপ্তির লিংক">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                          <button onClick={() => setEditing(c)} className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-500 hover:bg-ink-900/5" aria-label="সম্পাদনা">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => setToDelete(c)} className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-500 hover:bg-rose-50 hover:text-rose-600" aria-label="মুছুন">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {c.notes && <p className="mt-2 text-[13px] leading-relaxed text-ink-600">{c.notes}</p>}
                      <div className="mt-3 grid grid-cols-4 gap-1" role="radiogroup" aria-label="আবেদনের অবস্থা">
                        {STATUS.map((s, i) => (
                          <button
                            key={s.value}
                            role="radio"
                            aria-checked={c.status === s.value}
                            onClick={() => setStatus(c.id, s.value)}
                            className={cn(
                              'flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-center text-[11.5px] font-semibold leading-tight transition',
                              i <= stepIdx ? 'bg-brand-100 text-brand-900' : 'bg-ink-900/[0.04] text-ink-500 hover:bg-ink-900/[0.07]',
                              c.status === s.value && 'ring-2 ring-inset ring-brand-500'
                            )}
                          >
                            {i < stepIdx && <Check className="h-3 w-3" strokeWidth={3} />}
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <AgeCalculator />
          <section>
            <SectionTitle title="অফিসিয়াল সূত্র" />
            <div className="space-y-2">
              {LINKS.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="glass flex items-center gap-3 rounded-2xl p-3.5 transition hover:bg-white/90">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                    <ExternalLink className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold">{l.title}</span>
                    <span className="block truncate text-[12px] text-ink-500">{l.detail}</span>
                  </span>
                </a>
              ))}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-400">আবেদনের আগে সবসময় মূল বিজ্ঞপ্তির শর্ত মিলিয়ে নিন। এই ট্র্যাকার কেবল আপনার নিজের হিসাব রাখার জন্য।</p>
          </section>
        </div>
      </div>

      <CircularSheet editing={editing} onClose={() => setEditing(null)} today={today} />
      <ConfirmSheet
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete?.id;
          if (id) update((s) => ({ circulars: s.circulars.filter((c) => c.id !== id) }));
        }}
        title="বিজ্ঞপ্তিটি মুছবেন?"
        description={toDelete ? `${toDelete.organization} — ${toDelete.post}` : undefined}
        confirmLabel="মুছুন"
        danger
      />
    </div>
  );
}

function AgeCalculator() {
  const profileDob = useStore((s) => s.profile.dob);
  const [dob, setDob] = useState(profileDob ?? '');
  const [cutoff, setCutoff] = useState(dayKey());
  const [maxAge, setMaxAge] = useState(32);
  const age = dob && cutoff ? ageAt(dob, cutoff) : null;
  const el = eligibility(dob || undefined, cutoff, maxAge);
  const limitDate = dob ? addYears(dob, maxAge) : null;

  return (
    <Card tone="lime">
      <div className="mb-3 flex items-center gap-2">
        <UserRound className="h-[18px] w-[18px] text-brand-800" />
        <h2 className="text-[16px] font-bold">বয়স ক্যালকুলেটর</h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 block sm:col-span-1 lg:col-span-2 xl:col-span-1">
          <span className="mb-1 block text-[12.5px] font-semibold text-ink-700">জন্মতারিখ</span>
          <input
            type="date"
            value={dob}
            max={dayKey()}
            onChange={(e) => {
              setDob(e.target.value);
              if (e.target.value) updateProfile({ dob: e.target.value });
            }}
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-ink-700">যে তারিখে হিসাব</span>
          <input type="date" value={cutoff} onChange={(e) => setCutoff(e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-ink-700">সর্বোচ্চ বয়স</span>
          <input type="number" inputMode="numeric" min={18} max={60} value={maxAge} onChange={(e) => setMaxAge(Math.max(18, Math.min(60, Number(e.target.value) || 32)))} className="field" />
        </label>
      </div>
      {age ? (
        <div className="mt-4 rounded-2xl bg-white/80 p-4">
          <div className="num text-[22px] font-extrabold">
            {bn(age.years)} বছর {bn(age.months)} মাস {bn(age.days)} দিন
          </div>
          {el && (
            <div className={cn('mt-1 text-[13.5px] font-semibold', el.ok ? 'text-brand-800' : 'text-rose-600')}>
              {el.ok ? `${bn(maxAge)} বছরের সীমার মধ্যে আছেন` : `${bn(maxAge)} বছরের সীমা পার হয়ে গেছে`}
            </div>
          )}
          {limitDate && <div className="mt-1 text-[12.5px] text-ink-500">{bn(maxAge)} বছর পূর্ণ হবে {bnDate(limitDate)}</div>}
        </div>
      ) : (
        <p className="mt-3 text-[13px] text-ink-600">জন্মতারিখ দিন — বিজ্ঞপ্তির নির্ধারিত তারিখে আপনার বয়স দেখাবে।</p>
      )}
      <p className="mt-3 text-[12px] leading-relaxed text-ink-500">বয়সসীমা ও ছাড় (মুক্তিযোদ্ধা কোটা, প্রতিবন্ধী ইত্যাদি) প্রতিটি বিজ্ঞপ্তিতে আলাদা হতে পারে — সর্বশেষ বিজ্ঞপ্তি দেখে নিশ্চিত হোন।</p>
    </Card>
  );
}

function CircularSheet({ editing, onClose, today }: { editing: TrackedCircular | 'new' | null; onClose: () => void; today: string }) {
  const initial = editing && editing !== 'new' ? editing : null;
  const [form, setForm] = useState({ organization: '', post: '', deadline: today, link: '', maxAge: '32', ageCutoffDate: '', notes: '', status: 'interested' as TrackedCircular['status'] });
  const [lastKey, setLastKey] = useState<string | null>(null);
  const key = editing === null ? null : editing === 'new' ? 'new' : editing.id;
  if (key !== lastKey) {
    setLastKey(key);
    if (key) {
      setForm({
        organization: initial?.organization ?? 'বাংলাদেশ সরকারি কর্ম কমিশন',
        post: initial?.post ?? '',
        deadline: initial?.deadline ?? today,
        link: initial?.link ?? '',
        maxAge: initial?.maxAge ? String(initial.maxAge) : '32',
        ageCutoffDate: initial?.ageCutoffDate ?? '',
        notes: initial?.notes ?? '',
        status: initial?.status ?? 'interested',
      });
    }
  }

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const linkOk = !form.link.trim() || /^https?:\/\/\S+$/i.test(form.link.trim());
  const valid = form.organization.trim() && form.post.trim() && /^\d{4}-\d{2}-\d{2}$/.test(form.deadline) && linkOk;

  const save = () => {
    if (!valid) return;
    const data = {
      organization: form.organization.trim(),
      post: form.post.trim(),
      deadline: form.deadline,
      link: form.link.trim() || undefined,
      maxAge: Number(form.maxAge) > 0 ? Number(form.maxAge) : undefined,
      ageCutoffDate: form.ageCutoffDate || undefined,
      notes: form.notes.trim() || undefined,
      status: form.status,
    };
    if (initial) {
      update((s) => ({ circulars: s.circulars.map((c) => (c.id === initial.id ? { ...c, ...data } : c)) }));
      toast('পরিবর্তন সংরক্ষিত হয়েছে');
    } else {
      update((s) => ({ circulars: [{ id: uid('cr'), createdAt: new Date().toISOString(), ...data }, ...s.circulars] }));
      toast('বিজ্ঞপ্তি যোগ হয়েছে');
    }
    onClose();
  };

  return (
    <Sheet
      open={editing !== null}
      onClose={onClose}
      title={initial ? 'বিজ্ঞপ্তি সম্পাদনা' : 'নতুন বিজ্ঞপ্তি'}
      size="lg"
      footer={
        <Button block onClick={save} disabled={!valid}>
          সংরক্ষণ করুন
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">প্রতিষ্ঠান</span>
          <input value={form.organization} onChange={(e) => set('organization', e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">পদ / পরীক্ষা</span>
          <input value={form.post} onChange={(e) => set('post', e.target.value)} className="field" placeholder="যেমন: ৪৯তম বিসিএস (সাধারণ)" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">আবেদনের শেষ তারিখ</span>
            <input type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} className="field" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">অবস্থা</span>
            <select value={form.status} onChange={(e) => set('status', e.target.value as TrackedCircular['status'])} className="field">
              {STATUS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">সর্বোচ্চ বয়স</span>
            <input type="number" inputMode="numeric" min={18} max={60} value={form.maxAge} onChange={(e) => set('maxAge', e.target.value)} className="field" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold">বয়স গণনার তারিখ</span>
            <input type="date" value={form.ageCutoffDate} onChange={(e) => set('ageCutoffDate', e.target.value)} className="field" />
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">বিজ্ঞপ্তির লিংক (ঐচ্ছিক)</span>
          <input type="url" inputMode="url" value={form.link} onChange={(e) => set('link', e.target.value)} className={cn('field', !linkOk && 'ring-2 ring-rose-300')} placeholder="https://…" />
          {!linkOk && <span className="mt-1 block text-[12px] text-rose-600">https:// দিয়ে শুরু হওয়া পূর্ণ লিংক দিন</span>}
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">নোট (ঐচ্ছিক)</span>
          <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} className="field min-h-[72px] resize-y" placeholder="ফি, প্রয়োজনীয় কাগজপত্র…" />
        </label>
      </div>
    </Sheet>
  );
}
