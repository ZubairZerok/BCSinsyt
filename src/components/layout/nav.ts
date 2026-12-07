import {
  BarChart3,
  BellRing,
  BookOpen,
  CircleUser,
  House,
  Layers,
  Mic,
  Newspaper,
  PenLine,
  Swords,
  Target,
  WandSparkles,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  short?: string;
  icon: LucideIcon;
  description: string;
  keywords?: string;
}

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'প্রধান',
    items: [
      { to: '/', label: 'হোম', icon: House, description: 'আজকের পরিকল্পনা ও অগ্রগতি', keywords: 'home dashboard' },
      { to: '/learn', label: 'পড়াশোনা', short: 'পড়া', icon: BookOpen, description: 'বিষয়ভিত্তিক পাঠ ও সিলেবাস', keywords: 'learn lesson syllabus' },
      { to: '/practice', label: 'অনুশীলন', icon: Target, description: 'মডেল টেস্ট ও কুইজ', keywords: 'practice exam test mcq quiz' },
      { to: '/revision', label: 'রিভিশন', icon: Layers, description: 'স্পেসড রিপিটিশন ফ্ল্যাশকার্ড', keywords: 'revision flashcard srs' },
    ],
  },
  {
    title: 'প্রস্তুতি',
    items: [
      { to: '/written', label: 'লিখিত', icon: PenLine, description: 'সময় ধরে উত্তর লিখুন ও মূল্যায়ন নিন', keywords: 'written answer essay' },
      { to: '/viva', label: 'ভাইভা', icon: Mic, description: 'মৌখিক পরীক্ষার অনুশীলন', keywords: 'viva interview oral' },
      { to: '/battles', label: 'কুইজ ব্যাটল', short: 'ব্যাটল', icon: Swords, description: 'বটের সঙ্গে দ্রুতগতির প্রতিযোগিতা', keywords: 'battle duel game' },
    ],
  },
  {
    title: 'তথ্য',
    items: [
      { to: '/insights', label: 'সিলেবাস বিশ্লেষণ', short: 'বিশ্লেষণ', icon: BarChart3, description: '৩৫–৪৬তম বিসিএসের টপিক ট্রেন্ড', keywords: 'insights analysis trend topic pyq' },
      { to: '/current-affairs', label: 'সাম্প্রতিক', icon: Newspaper, description: 'সাম্প্রতিক ঘটনা ও তথ্য', keywords: 'current affairs news' },
      { to: '/circulars', label: 'সার্কুলার', icon: BellRing, description: 'আবেদনের সময়সীমা ও বয়স হিসাব', keywords: 'circular job deadline age' },
    ],
  },
  {
    title: 'আমার',
    items: [
      { to: '/profile', label: 'অগ্রগতি ও সেটিংস', short: 'প্রোফাইল', icon: CircleUser, description: 'পরিসংখ্যান, লক্ষ্য, ব্যাকআপ', keywords: 'profile progress settings backup' },
      { to: '/studio', label: 'কনটেন্ট স্টুডিও', short: 'স্টুডিও', icon: WandSparkles, description: 'নিজের প্রশ্ন ও ফ্ল্যাশকার্ড বানান', keywords: 'studio create custom import' },
    ],
  },
];

export const ALL_NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** Mobile bottom bar — the four most-used destinations; everything else lives in "More". */
export const BOTTOM_NAV: NavItem[] = NAV_GROUPS[0].items;

export function isActivePath(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(to + '/');
}
