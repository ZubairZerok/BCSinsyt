const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/** Convert Latin digits in a value to Bengali digits. */
export function bn(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

/** Format a number with up to `digits` decimals, Bengali digits. */
export function bnNum(n: number, digits = 0): string {
  if (!Number.isFinite(n)) return '০';
  const fixed = digits > 0 ? Number(n.toFixed(digits)).toString() : Math.round(n).toString();
  return bn(fixed);
}

export function bnPct(n: number): string {
  return `${bnNum(n)}%`;
}

const OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ'];
export function optionLabel(index: number): string {
  return OPTION_LABELS[index] ?? String(index + 1);
}

/** Bengali ordinal for BCS batches: ৪৭তম */
export function bnOrdinal(n: number): string {
  const special: Record<number, string> = { 1: '১ম', 2: '২য়', 3: '৩য়', 4: '৪র্থ', 5: '৫ম', 6: '৬ষ্ঠ', 7: '৭ম', 8: '৮ম', 9: '৯ম', 10: '১০ম' };
  return special[n] ?? `${bn(n)}তম`;
}

/** Local calendar day key YYYY-MM-DD (not UTC). */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function daysBetween(a: Date, b: Date): number {
  const ms = parseDayKey(dayKey(b)).getTime() - parseDayKey(dayKey(a)).getTime();
  return Math.round(ms / 86400000);
}

const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const WEEKDAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি'];

export function bnDate(input: string | Date, opts: { year?: boolean; weekday?: boolean } = {}): string {
  const d = typeof input === 'string' ? (input.length === 10 ? parseDayKey(input) : new Date(input)) : input;
  if (Number.isNaN(d.getTime())) return '';
  const parts = `${bn(d.getDate())} ${MONTHS[d.getMonth()]}${opts.year === false ? '' : ` ${bn(d.getFullYear())}`}`;
  return opts.weekday ? `${WEEKDAYS[d.getDay()]}, ${parts}` : parts;
}

export function bnWeekdayShort(d: Date): string {
  return WEEKDAYS_SHORT[d.getDay()];
}

export function bnTime(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h < 4 ? 'রাত' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${bn(h12)}:${bn(m)}`;
}

export function relativeDay(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  const diff = daysBetween(d, new Date());
  if (diff === 0) return 'আজ';
  if (diff === 1) return 'গতকাল';
  if (diff === -1) return 'আগামীকাল';
  if (diff > 1 && diff < 7) return `${bn(diff)} দিন আগে`;
  if (diff < -1 && diff > -30) return `${bn(-diff)} দিন পর`;
  return bnDate(d);
}

export function greeting(d: Date = new Date()): string {
  const h = d.getHours();
  if (h >= 4 && h < 12) return 'শুভ সকাল';
  if (h >= 12 && h < 16) return 'শুভ দুপুর';
  if (h >= 16 && h < 19) return 'শুভ বিকেল';
  return 'শুভ সন্ধ্যা';
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${bn(h)} ঘণ্টা ${bn(m)} মিনিট`;
  if (m > 0) return sec > 0 && m < 10 ? `${bn(m)} মি ${bn(sec)} সে` : `${bn(m)} মিনিট`;
  return `${bn(sec)} সেকেন্ড`;
}

export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return bn(h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`);
}

export function wordCount(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Age in years, months, days at a reference date. */
export function ageAt(dob: string, ref: string): { years: number; months: number; days: number } | null {
  const b = parseDayKey(dob);
  const r = parseDayKey(ref);
  if (Number.isNaN(b.getTime()) || Number.isNaN(r.getTime()) || r < b) return null;
  let years = r.getFullYear() - b.getFullYear();
  let months = r.getMonth() - b.getMonth();
  let days = r.getDate() - b.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(r.getFullYear(), r.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}
