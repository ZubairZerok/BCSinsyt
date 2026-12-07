'use strict';
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const ef = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8');
const env = {};
for (const ln of ef.split('\n')) {
  const t = ln.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i < 0) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

const FULL_SYLLABUS_SEEDS = [
  // 1. BANGLA
  {
    subjectCode: 'BANGLA',
    unitTitleBn: 'প্রাচীন ও মধ্যযুগীয় বাংলা সাহিত্য',
    unitTitleEn: 'Ancient & Medieval Literature',
    subtopicTitleBn: 'চর্যাপদ ও আদি যুগের সাহিত্যধারা',
    subtopicTitleEn: 'Charyapada & Early Bengali Era',
    concept: {
      tag_code: 'BANGLA-LIT-CHARYA',
      title_bn: 'চর্যাপদ: আবিষ্কার, ভাষা, তাত্ত্বিক দর্শন ও পদকর্তাগণ',
      title_en: 'Charyapada: Discovery, Linguistics & Poets',
      summary_explanation_bn: 'চর্যাপদ বাংলা ভাষা ও সাহিত্যের প্রাচীনতম প্রামাণ্য কাব্য নিদর্শন। এটি মূলত বৌদ্ধ সহজিয়া সাধকদের রচিত সাধন সঙ্গীত। ১৯০৭ সালে হরপ্রসাদ শাস্ত্রী নেপালের রাজদরবার থেকে আবিষ্কার করেন এবং ১৯১৬ সালে বঙ্গীয় সাহিত্য পরিষদ থেকে প্রকাশ করেন।',
      deep_dive_explanation_bn: '### ১. চর্যাপদের পরিচয় ও আবিষ্কারের ইতিহাস\nচর্যাপদ বাংলা সাহিত্যের প্রাচীনতম প্রামাণ্য কাব্য নিদর্শন। ১৯০৭ সালে মহামহোপাধ্যায় হরপ্রসাদ শাস্ত্রী নেপালের রাজদরবারের রয়্যাল লাইব্রেরি থেকে পুথিটি আবিষ্কার করেন। ১৯১৬ সালে বঙ্গীয় সাহিত্য পরিষদ থেকে "হাজার বছরের পুরাণ বাঙ্গালা ভাষায় রচিত বৌদ্ধগান ও দোহা" নামে এটি প্রকাশিত হয়।\n\n### ২. ভাষা ও পণ্ডিতদের মত\nড. সুনীতিকুমার চট্টোপাধ্যায় ১৯২৬ সালে ODBL গ্রন্থে প্রমাণ করেন চর্যাপদের ভাষা আদি বাংলা। হরপ্রসাদ শাস্ত্রী এর ভাষাকে "সান্ধ্য ভাষা" বা আলো-আঁধারি ভাষা বলে অভিহিত করেন।\n\n### ৩. পদসংখ্যা ও পদকর্তা\nমোট প্রাপ্ত পদ সাড়ে ছেচল্লিশটি (৪৬.৫)। মোট পদকর্তা ২৪ জন (শহীদুল্লাহর মতে ২৩ জন)। সর্বোচ্চ ১৩টি পদ রচনা করেছেন কাহ্নপা এবং দ্বিতীয় সর্বোচ্চ ৮টি পদ রচনা করেছেন ভুসুকুপা। ভুসুকুপা তাঁর ৪৯ নম্বর পদে নিজেকে "বাঙালি" বলে ঘোষণা করেন।',
      key_facts: [
        'আবিষ্কারক: মহামহোপাধ্যায় হরপ্রসাদ শাস্ত্রী (১৯০৭ সালে নেপাল থেকে)',
        'প্রথম প্রকাশ: ১৯১৬ সালে বঙ্গীয় সাহিত্য পরিষদ থেকে',
        'ভাষা যে বাংলা তা প্রমাণ করেন: ড. সুনীতিকুমার চট্টোপাধ্যায় (১৯২৬ সালে ODBL গ্রন্থে)',
        'সর্বোচ্চ পদ রচয়িতা: কাহ্নপা (১৩টি পদ)',
        'বাঙালি দাবিদার পদকর্তা: ভুসুকুপা (৮টি পদ, ৪৯ নং পদে "আজি ভুসুকু বাঙ্গালী ভইলী")',
        'ছন্দ: মাত্রাবৃত্ত ছন্দ',
        'একমাত্র সংস্কৃত টীকাকার: মুনিদত্ত'
      ],
      bpsc_frequently_asked: true,
    }
  },
  {
    subjectCode: 'BANGLA',
    unitTitleBn: 'আধুনিক যুগের বাংলা সাহিত্য',
    unitTitleEn: 'Modern Bengali Literature',
    subtopicTitleBn: 'রবীন্দ্রনাথ ঠাকুর ও রবীন্দ্রসাহিত্য',
    subtopicTitleEn: 'Rabindranath Tagore & Literary Canon',
    concept: {
      tag_code: 'BANGLA-LIT-RABINDRANATH',
      title_bn: 'রবীন্দ্রনাথ ঠাকুর: জীবন, কাব্য, নাটক, উপন্যাস ও নোবেল পুরস্কার',
      title_en: 'Rabindranath Tagore: Life, Poetry, Drama & Nobel Prize',
      summary_explanation_bn: 'রবীন্দ্রনাথ ঠাকুর (১৮৬১-১৯৪১) বাংলা সাহিত্যের সর্বশ্রেষ্ঠ প্রতিভা। ১৯১৩ সালে তিনি "গীতাঞ্জলি" (Song Offerings) কাব্যগ্রন্থের জন্য প্রথম এশীয় হিসেবে সাহিত্যে নোবেল পুরস্কার লাভ করেন।',
      deep_dive_explanation_bn: '### ১. রবীন্দ্রনাথের সংক্ষিপ্ত জীবনী ও নোবেল\n২৫শে বৈশাখ ১২৬৮ বঙ্গাব্দে (৭ই মে ১৮৬১) কলকাতার জোড়াসাঁকোর ঠাকুর পরিবারে জন্মগ্রহণ করেন। ১৯১৩ সালের নভেম্বর মাসে গীতাঞ্জলি (Song Offerings) কাব্যের জন্য সাহিত্যে নোবেল পুরস্কার লাভ করেন। ইংরেজি গীতাঞ্জলির ভূমিকা লেখেন ডব্লিউ বি ইয়েটস।\n\n### ২. গুরুত্বপূর্ণ উপন্যাস\n- চোখের বালি (১৯০৩) - বাংলা সাহিত্যের প্রথম মনস্তাত্ত্বিক উপন্যাস\n- গোরা (১৯১০) - বৃহত্তম উপন্যাস\n- ঘরে বাইরে (১৯১৬) - স্বদেশী আন্দোলনের পটভূমি\n- শেষের কবিতা (১৯২৯) - রোমান্টিক কাব্যধর্মী উপন্যাস\n\n### ৩. বিখ্যাত নাটক ও কাব্য\nডাকঘর, রক্তকরবী, বিসর্জন, রাজা, অচলায়তন। সোনার তরী, চিত্রা, চৈতালী, ক্ষণিকা, বলাকা ও পুনশ্চ।',
      key_facts: [
        'নোবেল পুরস্কার: ১৯১৩ সালে গীতাঞ্জলি (Song Offerings) কাব্যের জন্য',
        'Song Offerings-এর ভূমিকা লেখক: আইরিশ কবি W.B. Yeats',
        'প্রথম মনস্তাত্ত্বিক উপন্যাস: চোখের বালি (১৯০৩)',
        'কাব্যগ্রন্থ: সোনার তরী, বলাকা, চিত্রা, খেয়া, পূরবী',
        'নাইটহুড উপাধি বর্জন: ১৯১৯ সালে জালিয়ানওয়ালাবাগ হত্যাকাণ্ডের প্রতিবাদে'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 2. BD_AFFAIRS
  {
    subjectCode: 'BD_AFFAIRS',
    unitTitleBn: 'সংবিধান ও শাসনব্যবস্থা',
    unitTitleEn: 'Constitution & Governance',
    subtopicTitleBn: 'মৌলিক অধিকার ও সাংবিধানিক প্রতিকার',
    subtopicTitleEn: 'Fundamental Rights & Judicial Review',
    concept: {
      tag_code: 'BD-CONST-ART27-44',
      title_bn: 'সংবিধানের ৩য় ভাগ: মৌলিক অধিকার (অনুচ্ছেদ ২৭ হতে ৪৪)',
      title_en: 'Part III of Constitution: Fundamental Rights (Articles 27-44)',
      summary_explanation_bn: 'বাংলাদেশ সংবিধানের তৃতীয় ভাগে (অনুচ্ছেদ ২৬-৪৭ক) মৌলিক অধিকার সন্নিবেশিত হয়েছে। অনুচ্ছেদ ২৭ আইনের দৃষ্টিতে সমতা, অনুচ্ছেদ ২৮ বৈষম্যহীনতা ও নারী-পুরুষ সমতা, অনুচ্ছেদ ৩১ আইনের আশ্রয়লাভ এবং অনুচ্ছেদ ৩৯ বাক ও সংবাদপত্রের স্বাধীনতা নিশ্চিত করে।',
      deep_dive_explanation_bn: '### ১. মৌলিক অধিকারের সাংবিধানিক রূপরেখা\nসংবিধানের ৩য় ভাগে অনুচ্ছেদ ২৬ থেকে ৪৭ক পর্যন্ত মোট ১৮টি মৌলিক অধিকার বর্ণিত হয়েছে। অনুচ্ছেদ ২৬ অনুযায়ী মৌলিক অধিকারের পরিপন্থী যে কোনো আইন বাতিল (Void ab initio)।\n\n### ২. প্রধান অনুচ্ছেদসমূহ\n- **অনুচ্ছেদ ২৭:** আইনের দৃষ্টিতে সমতা ও সমান আশ্রয়লাভ।\n- **অনুচ্ছেদ ২৮:** ধর্ম, বর্ণ, লিঙ্গ ভেদে বৈষম্য বিলোপ; ২৮(২) নারী-পুরুষ সমতা; ২৮(৪) নারী, শিশু ও অনগ্রসরদের জন্য বিশেষ বিধান।\n- **অনুচ্ছেদ ২৯:** সরকারি কর্মে সুযোগের সমতা।\n- **অনুচ্ছেদ ৩১ ও ৩২:** আইনের আশ্রয়লাভ ও জীবন-ব্যক্তিস্বাধীনতা।\n- **অনুচ্ছেদ ৩৯:** চিন্তা ও বিবেকের স্বাধীনতা এবং বাক ও সংবাদপত্রের স্বাধীনতা।\n- **অনুচ্ছেদ ৪৪ ও ১০২(১):** রিটের মাধ্যমে মৌলিক অধিকার বলবৎকরণ।',
      key_facts: [
        'সংবিধানের ৩য় ভাগে মৌলিক অধিকার সন্নিবেশিত',
        'অনুচ্ছেদ ২৭: আইনের দৃষ্টিতে সমতা',
        'অনুচ্ছেদ ২৮(২): গণজীবনের সর্বস্তরে নারী-পুরুষ সমান অধিকার',
        'অনুচ্ছেদ ২৮(৪): অনগ্রসর নাগরিকদের অনুকূলে বিশেষ বিধান',
        'মৌলিক অধিকার বলবৎকরণে রিট: অনুচ্ছেদ ৪৪ ও ১০২(১)'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 3. ENGLISH
  {
    subjectCode: 'ENGLISH',
    unitTitleBn: 'Literary Eras & Major Authors',
    unitTitleEn: 'Literary Eras & Authors',
    subtopicTitleBn: 'The Romantic Period (1798 - 1832)',
    subtopicTitleEn: 'The Romantic Period',
    concept: {
      tag_code: 'ENG-LIT-ROMANTIC-POETS',
      title_bn: 'The Romantic Period: Wordsworth, Keats, Shelley & Coleridge',
      title_en: 'The Romantic Period: Wordsworth, Keats, Shelley & Coleridge',
      summary_explanation_bn: 'The Romantic Period (1798-1832) began with Lyrical Ballads. Key figures: Wordsworth (Poet of Nature), Keats (Poet of Beauty), Shelley (Revolutionary Poet), Coleridge (Poet of Supernaturalism).',
      deep_dive_explanation_bn: '### 1. The Romantic Era Overview (1798–1832)\nStarted in 1798 with "Lyrical Ballads" and ended in 1832 with the Reform Act.\n\n### 2. Major Poets\n- **William Wordsworth:** Poet of Nature (*Tintern Abbey*, *Daffodils*, *The Prelude*).\n- **John Keats:** Poet of Beauty (*Ode to a Nightingale*, *Ode on a Grecian Urn*).\n- **P.B. Shelley:** Revolutionary Poet (*Ode to the West Wind*, *Adonais*).\n- **S.T. Coleridge:** Supernaturalism (*The Rime of the Ancient Mariner*).',
      key_facts: [
        'Lyrical Ballads published in 1798 (Wordsworth 19 poems, Coleridge 4 poems)',
        'William Wordsworth: High Priest of Nature',
        'John Keats: Poet of Beauty',
        'P.B. Shelley: Revolutionary Poet, wrote Adonais for Keats'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 4. INTL_AFFAIRS
  {
    subjectCode: 'INTL_AFFAIRS',
    unitTitleBn: 'আন্তর্জাতিক সংস্থা ও কূটনীতি',
    unitTitleEn: 'International Organizations & Diplomacy',
    subtopicTitleBn: 'জাতিসংঘ ও এর অঙ্গসংস্থাসমূহ',
    subtopicTitleEn: 'United Nations & Organs',
    concept: {
      tag_code: 'INTL-UN-STRUCTURE',
      title_bn: 'জাতিসংঘ: প্রতিষ্ঠা, সনদ, প্রধান অঙ্গ ও নিরাপত্তা পরিষদ',
      title_en: 'United Nations: Charter, Principal Organs & Security Council',
      summary_explanation_bn: '১৯৪৫ সালের ২৪শে অক্টোবর সান ফ্রান্সিসকো সম্মেলনের মাধ্যমে জাতিসংঘ প্রতিষ্ঠিত হয়। সদর দফতর নিউ ইয়র্কে। প্রধান অঙ্গসংগঠন ৬টি। নিরাপত্তা পরিষদে ৫টি স্থায়ী (ভেটো ক্ষমতা সম্পন্ন) এবং ১০টি অস্থায়ী সদস্য রাষ্ট্র রয়েছে।',
      deep_dive_explanation_bn: '### ১. জাতিসংঘের পটভূমি ও প্রতিষ্ঠা\n১৯৪৫ সালের ২৬শে জুন ৫০টি দেশ সান ফ্রান্সিসকোতে জাতিসংঘ সনদে স্বাক্ষর করে এবং ২৪শে অক্টোবর আনুষ্ঠানিকভাবে কার্যকর হয় (জাতিসংঘ দিবস)।\n\n### ২. প্রধান অঙ্গসংগঠন (৬টি)\n১. সাধারণ পরিষদ (General Assembly)\n২. নিরাপত্তা পরিষদ (Security Council) - স্থায়ী ৫ (ভেটো শক্তি: যুক্তরাষ্ট্র, যুক্তরাজ্য, ফ্রান্স, রাশিয়া, চীন)\n৩. অর্থনৈতিক ও সামাজিক পরিষদ (ECOSOC)\n৪. আন্তর্জাতিক আদালত (ICJ) - সদর দফতর দ্য হেগ, নেদারল্যান্ডস\n৫. সচিবালয় (Secretariat)\n৬. অছি পরিষদ (Trusteeship Council - বর্তমানে নিষ্ক্রিয়)',
      key_facts: [
        'প্রতিষ্ঠা: ২৪ অক্টোবর ১৯৪৫ (জাতিসংঘ দিবস)',
        'স্থায়ী ভেটো রাষ্ট্র: ৫টি (USA, UK, France, Russia, China)',
        'আন্তর্জাতিক আদালত (ICJ) বিচারক সংখ্যা: ১৫ জন (মেয়াদ ৯ বছর)',
        'বাংলাদেশ সদস্যপদ লাভ করে: ১৭ সেপ্টেম্বর ১৯৭৪ (২৯তম সাধারণ অধিবেশনে ১৩৬তম সদস্য হিসেবে)'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 5. SCIENCE
  {
    subjectCode: 'SCIENCE',
    unitTitleBn: 'পদার্থবিজ্ঞান ও মহাবিশ্ব',
    unitTitleEn: 'Physics & Cosmos',
    subtopicTitleBn: 'আলো, শব্দ ও তরঙ্গবিদ্যা',
    subtopicTitleEn: 'Light, Sound & Wave Physics',
    concept: {
      tag_code: 'SCI-OPTICS-LIGHT',
      title_bn: 'আলোর প্রতিফলন, প্রতিসরণ ও পূর্ণ অভ্যন্তরীণ প্রতিফলন',
      title_en: 'Optics: Reflection, Refraction & Total Internal Reflection',
      summary_explanation_bn: 'আলোর বেগ শূন্য মাধ্যমে ৩ × ১০^৮ মিটার/সেকেন্ড। ঘন মাধ্যম থেকে হালকা মাধ্যমে যাওয়ার সময় সংকট কোণের চেয়ে বেশি কোণে আপতিত হলে পূর্ণ অভ্যন্তরীণ প্রতিফলন ঘটে। অপটিক্যাল ফাইবার এবং মরুভূমির মরীচিকা এর প্রকৃষ্ট উদাহরণ।',
      deep_dive_explanation_bn: '### ১. আলোর ধর্ম ও বেগ\nআলো এক প্রকার তাড়িতচৌম্বকীয় অনুপ্রস্থ তরঙ্গ। শূন্য মাধ্যমে আলোর বেগ ৩×১০^৮ মি/সেকেন্ড। দৃশ্যমান আলোর তরঙ্গদৈর্ঘ্যের পাল্লা ৩৮০-৭৮০ ন্যানোমিটার।\n\n### ২. পূর্ণ অভ্যন্তরীণ প্রতিফলনের শর্তাবলী\n১. আলোকরশ্মিকে অবশ্যই ঘন মাধ্যম থেকে হালকা মাধ্যমে যেতে হবে।\n২. আপতন কোণকে মাধ্যমদ্বয়ের সংকট কোণ (Critical angle) অপেক্ষা বৃহত্তর হতে হবে।\n\n### ৩. ব্যবহারিক প্রয়োগ\n- অপটিক্যাল ফাইবার (Optical Fiber) ডাটা পরিবহনে পূর্ণ অভ্যন্তরীণ প্রতিফলন ব্যবহার করে।\n- হীরকের অত্যধিক উজ্জ্বলতা (হীরকের সংকট কোণ ২৪.৪°)।\n- মরুভূমির মরীচিকা ও এন্ডোস্কোপি চিকিৎসা পরীক্ষা।',
      key_facts: [
        'শূন্য মাধ্যমে আলোর বেগ: ৩ × ১০^৮ মি/সেকেন্ড',
        'লাল আলোর তরঙ্গদৈর্ঘ্য সবচেয়ে বেশি ও বিচ্যুতি সবচেয়ে কম',
        'বেগুনি আলোর তরঙ্গদৈর্ঘ্য সবচেয়ে কম ও বিচ্যুতি সবচেয়ে বেশি',
        'অপটিক্যাল ফাইবারের মূলনীতি: পূর্ণ অভ্যন্তরীণ প্রতিফলন'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 6. ICT
  {
    subjectCode: 'ICT',
    unitTitleBn: 'কম্পিউটার সংগঠন ও হার্ডওয়্যার',
    unitTitleEn: 'Computer Architecture & Systems',
    subtopicTitleBn: 'মেমোরি ও প্রসেসর আর্কিটেকচার',
    subtopicTitleEn: 'Memory Hierarchy & Processors',
    concept: {
      tag_code: 'ICT-CPU-MEMORY',
      title_bn: 'সেন্ট্রাল প্রসেসিং ইউনিট (CPU) ও মেমোরি হায়ারার্কি',
      title_en: 'Central Processing Unit (CPU) & Memory Architecture',
      summary_explanation_bn: 'কম্পিউটারের মস্তিষ্ক বলা হয় CPU কে। এটি ALU, Control Unit এবং Registers নিয়ে গঠিত। গতির দিক থেকে মেমোরি হায়ারার্কি: রেজিস্টার > ক্যাশ মেমোরি > র‍্যাম (RAM) > সেকেন্ডারি স্টোরেজ (SSD/HDD)।',
      deep_dive_explanation_bn: '### ১. CPU-এর প্রধান অংশসমূহ\n- **ALU (Arithmetic Logic Unit):** গাণিতিক ও যৌক্তিক সিদ্ধান্ত গ্রহণ করে।\n- **Control Unit (CU):** সকল ইনপুট, আউটপুট ও ডেটা প্রবাহের সংকেত সমন্বয় করে।\n- **Registers:** CPU-এর অভ্যন্তরে অবস্থিত অতি দ্রুতগতির মেমোরি সেল।\n\n### ২. মেমোরি শ্রেণীবিন্যাস\n- **RAM (Random Access Memory):** উদ্বায়ী (Volatile) প্রধান মেমোরি।\n- **ROM (Read Only Memory):** অনুদ্বায়ী (Non-volatile), BIOS সংরক্ষিত থাকে।\n- **Cache Memory:** SRAM ভিত্তিক দ্রুতগতির বাফার যা CPU এবং RAM-এর গতির ব্যবধান দূর করে।',
      key_facts: [
        'কম্পিউটারের দ্রুততম মেমোরি: রেজিস্টার (Register)',
        'ক্যাশ মেমোরি তৈরি হয়: SRAM (Static RAM) দিয়ে',
        'RAM হলো Volatile (বিদ্যুৎ গেলে তথ্য মুছে যায়)',
        'BIOS (Basic Input/Output System) সংরক্ষিত থাকে: ROM-এ'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 7. MATH
  {
    subjectCode: 'MATH',
    unitTitleBn: 'বীজগণিত ও সমীকরণ',
    unitTitleEn: 'Algebra & Equations',
    subtopicTitleBn: 'লগারিদম ও সূচকীয় ফাংশন',
    subtopicTitleEn: 'Logarithms & Indices',
    concept: {
      tag_code: 'MATH-ALG-LOG',
      title_bn: 'লগারিদমের মৌলিক সূত্রাবলি ও মান নির্ণয়',
      title_en: 'Logarithms: Fundamental Rules & Calculations',
      summary_explanation_bn: 'লগারিদমের ভিত্তি সবসময় ধনাত্মক এবং ১ হতে পারবে না। log_a(1) = 0 এবং log_a(a) = 1। বিসিএস পরীক্ষায় সাধারণত log_2(128) বা log_√3(81) জাতীয় মান নির্ণয়ের প্রশ্ন প্রায় প্রতি বছরই আসে।',
      deep_dive_explanation_bn: '### ১. লগারিদমের সংজ্ঞা ও শর্তাবলী\nযদি a^x = N হয়, তবে x = log_a(N) [শর্ত: a > 0, a ≠ 1 এবং N > 0]।\n\n### ২. মৌলিক সূত্রাবলি\n- log_a(M × N) = log_a(M) + log_a(N)\n- log_a(M / N) = log_a(M) - log_a(N)\n- log_a(M^k) = k × log_a(M)\n- log_a(b) × log_b(a) = 1\n- a^(log_a(x)) = x',
      key_facts: [
        'log_a(1) = 0 (যে কোনো ভিত্তিতে ১ এর লগ শূন্য)',
        'log_a(a) = 1 (ভিত্তি ও মান সমান হলে লগ ১)',
        'লগারিদমের প্রবর্তক: জন নেপিয়ার (John Napier, 1614)',
        'ঋণাত্মক সংখ্যার বাস্তব লগারিদম সংজ্ঞায়িত নয়'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 8. MENTAL_ABILITY
  {
    subjectCode: 'MENTAL_ABILITY',
    unitTitleBn: 'যৌক্তিক ও বিশ্লেষণমূলক দক্ষতা',
    unitTitleEn: 'Logical & Analytical Reasoning',
    subtopicTitleBn: 'ধারা, ক্রমবিন্যাস ও সংখ্যা সংকেত',
    subtopicTitleEn: 'Number Series & Pattern Sequencing',
    concept: {
      tag_code: 'MENTAL-SERIES-LOGIC',
      title_bn: 'সংখ্যার ধারা ও প্যাটার্ন শনাক্তকরণ কৌশল',
      title_en: 'Number Series, Sequences & Pattern Recognition',
      summary_explanation_bn: 'বিসিএস মানসিক দক্ষতায় গাণিতিক ধারা (সমান্তর, গুণোত্তর, মৌলিক সংখ্যা, ফিবোনাচ্চি ও ঘাত ধারা) সংক্রান্ত ২-৩টি প্রশ্ন আবশ্যিক। যেমন: ১, ১, ২, ৩, ৫, ৮... ফিবোনাচ্চি ধারা।',
      deep_dive_explanation_bn: '### ১. সাধারণ ধারার ধরন\n- **সমান্তর ধারা:** সাধারণ অন্তর স্থির (যেমন: ৩, ৭, ১১, ১৫, ১৯... অন্তর ৪)\n- **বর্গ ও ঘন ধারা:** n^2 বা n^3 ধারা (যেমন: ১, ৪, ৯, ১৬, ২৫, ৩৬...)\n- **ফিবোনাচ্চি ধারা:** পূর্ববর্তী দুটি পদের যোগফল পরবর্তী পদ (যেমন: ১, ২, ৩, ৫, ৮, ১৩, ২১...)\n- **মিশ্র ধারা:** একাধিক ধারার পর্যায়ক্রমিক সমন্বয়।',
      key_facts: [
        'ফিবোনাচ্চি ধারার নিয়ম: পরবর্তী পদ = পূর্ববর্তী দুটি পদের যোগফল',
        'মৌলিক সংখ্যার ধারা: ২, ৩, ৫, ৭, ১১, ১৩, ১৭, ১৯, ২৩, ২৯, ৩১...',
        'প্রতিটি পদের অন্তর ও গুণফল পরীক্ষা করে প্যাটার্ন বের করা যায়'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 9. GEOGRAPHY
  {
    subjectCode: 'GEOGRAPHY',
    unitTitleBn: 'বাংলাদেশ ও বৈশ্বিক পরিবেশ ও দুর্যোগ',
    unitTitleEn: 'Environment, Climate & Disaster Management',
    subtopicTitleBn: 'জলবায়ু পরিবর্তন ও দুর্যোগ ব্যবস্থাপনা',
    subtopicTitleEn: 'Climate Change & Disaster Risk Reduction',
    concept: {
      tag_code: 'GEO-CLIMATE-DISASTER',
      title_bn: 'দুর্যোগ ব্যবস্থাপনা চক্র ও জলবায়ু পরিবর্তন অভিঘাত',
      title_en: 'Disaster Management Cycle & Climate Change Adaptation',
      summary_explanation_bn: 'দুর্যোগ ব্যবস্থাপনা চক্রের প্রধান ৩টি পর্যায়: দুর্যোগ পূর্ববর্তী (ঝুঁকি হ্রাস, প্রস্তুতি), দুর্যোগকালীন (সাড়া ও উদ্ধার), এবং দুর্যোগ পরবর্তী (পুনর্বাসন ও পুনর্নির্মাণ)। প্যারিস চুক্তি ২০১৬ বৈশ্বিক উষ্ণতা ১.৫°C এ সীমাবদ্ধ রাখার অঙ্গীকার।',
      deep_dive_explanation_bn: '### ১. দুর্যোগ ব্যবস্থাপনা চক্রের মূল উপাদানসমূহ\n- **পূর্ববর্তী প্রস্তুতি:** প্রশমন (Mitigation), প্রতিরোধ (Prevention), এবং প্রস্তুতি (Preparedness)।\n- **দুর্যোগকালীন সাড়া:** তাৎক্ষণিক উদ্ধার ও ত্রাণ তৎপরতা (Response & Relief)।\n- **পরবর্তী পদক্ষেপ:** পুনর্বাসন (Rehabilitation) ও টেকসই পুনর্নির্মাণ (Reconstruction).\n\n### ২. বৈশ্বিক পরিবেশ চুক্তি\n- কিয়োটো প্রোটোকল (১৯৯৭) - গ্রিনহাউস গ্যাস নিঃসরণ হ্রাস।\n- প্যারিস জলবায়ু চুক্তি (২০১৫) - বিশ্ব তাপমাত্রা প্রাক-শিল্পায়ন যুগের তুলনায় ২°C এর নিচে এবং সম্ভব হলে ১.৫°C এ সীমাবদ্ধ রাখা।',
      key_facts: [
        'দুর্যোগ ব্যবস্থাপনার সবচেয়ে ব্যয়বহুল পর্যায়: পুনর্নির্মাণ ও পুনর্বাসন',
        'দুর্যোগের ক্ষয়ক্ষতি কমানোর মূল চাবিকাঠি: পূর্বপ্রস্তুতি ও প্রশমন',
        'প্যারিস জলবায়ু চুক্তি স্বাক্ষরিত: ১২ ডিসেম্বর ২০১৫'
      ],
      bpsc_frequently_asked: true,
    }
  },

  // 10. ETHICS
  {
    subjectCode: 'ETHICS',
    unitTitleBn: 'নৈতিকতা ও সুশাসন তত্ত্ব',
    unitTitleEn: 'Ethics, Morality & Good Governance',
    subtopicTitleBn: 'সুশাসনের ধারণা ও স্তম্ভসমূহ',
    subtopicTitleEn: 'Good Governance Principles & World Bank Metrics',
    concept: {
      tag_code: 'ETHICS-GOOD-GOVERNANCE',
      title_bn: 'সুশাসনের ধারণা, বিশ্বব্যাংকের নির্দেশক ও স্তম্ভ',
      title_en: 'Good Governance: Concepts, World Bank Indicators & Pillars',
      summary_explanation_bn: '১৯৮৯ সালে বিশ্বব্যাংক সর্বপ্রথম "সুশাসন" (Good Governance) প্রত্যয়টি ব্যবহার করে। সুশাসনের প্রধান স্তম্ভগুলো হলো: স্বচ্ছতা (Transparency), জবাবদিহিতা (Accountability), আইনের শাসন (Rule of Law), এবং অংশগ্রহণ (Participation)।',
      deep_dive_explanation_bn: '### ১. সুশাসনের উৎপত্তি ও সংজ্ঞা\n১৯৮৯ সালে সাব-সাহারান আফ্রিকার অর্থনৈতিক সংকট বিশ্লেষণে বিশ্বব্যাংক প্রথম "Governance Crisis" এবং পরবর্তীতে ১৯৯২ সালে "Governance and Development" প্রতিবেদনে সুশাসনের রূপরেখা প্রদান করে।\n\n### ২. সুশাসনের মূল স্তম্ভসমূহ (Pillars)\n১. **জবাবদিহিতা (Accountability):** সরকারি সিদ্ধান্তের জন্য জনগণের নিকট দায়বদ্ধতা।\n২. **স্বচ্ছতা (Transparency):** তথ্য প্রাপ্তির অবাধ সুযোগ ও উন্মুক্ত সিদ্ধান্ত গ্রহণ।\n৩. **আইনের শাসন (Rule of Law):** সকলের জন্য সমান বিচার ও আইনের নিরপেক্ষ প্রয়োগ।\n৪. **অংশগ্রহণ (Participation):** সিদ্ধান্ত প্রক্রিয়ায় নাগরিক সমাজ ও নারীর সক্রিয় অংশগ্রহণ।',
      key_facts: [
        'সুশাসন প্রত্যয়টি প্রথম ব্যবহার করে: বিশ্বব্যাংক (World Bank, 1989)',
        'UNDP ঘোষিত সুশাসনের নির্দেশক: ৮টি',
        'আইনের শাসনের মূল কথা: আইনের চোখে সবাই সমান, কেউ আইনের ঊর্ধ্বে নয়'
      ],
      bpsc_frequently_asked: true,
    }
  }
];

async function seedAll() {
  console.log('='.repeat(70));
  console.log('SEEDING 10 COMPLETE BCS SUBJECT CURRICULUM SYLLABUS INTO SUPABASE');
  console.log('='.repeat(70));

  const { data: subs } = await supabase.from('subjects').select('id, code');
  const subjectMap = {};
  subs.forEach(s => subjectMap[s.code] = s.id);

  for (const item of FULL_SYLLABUS_SEEDS) {
    const subjectId = subjectMap[item.subjectCode];
    if (!subjectId) {
      console.warn('Subject not found:', item.subjectCode);
      continue;
    }

    // 1. Unit
    let { data: uRows } = await supabase.from('units').select('id')
      .eq('subject_id', subjectId).eq('title_en', item.unitTitleEn).limit(1);
    let unitId;
    if (uRows && uRows[0]) {
      unitId = uRows[0].id;
      await supabase.from('units').update({ title_bn: item.unitTitleBn }).eq('id', unitId);
    } else {
      const { data: insU, error } = await supabase.from('units').insert({
        subject_id: subjectId,
        title_bn: item.unitTitleBn,
        title_en: item.unitTitleEn,
        order_index: 1
      }).select('id').single();
      if (error) { console.error('Unit error:', error.message); continue; }
      unitId = insU.id;
    }

    // 2. Subtopic
    let { data: stRows } = await supabase.from('subtopics').select('id')
      .eq('unit_id', unitId).eq('title_en', item.subtopicTitleEn).limit(1);
    let subtopicId;
    if (stRows && stRows[0]) {
      subtopicId = stRows[0].id;
      await supabase.from('subtopics').update({ title_bn: item.subtopicTitleBn }).eq('id', subtopicId);
    } else {
      const { data: insSt, error } = await supabase.from('subtopics').insert({
        unit_id: unitId,
        title_bn: item.subtopicTitleBn,
        title_en: item.subtopicTitleEn,
        weight_percentage: 25,
        order_index: 1
      }).select('id').single();
      if (error) { console.error('Subtopic error:', error.message); continue; }
      subtopicId = insSt.id;
    }

    // 3. Concept / Lesson
    const c = item.concept;
    let { data: cRows } = await supabase.from('concepts').select('id').eq('tag_code', c.tag_code).limit(1);
    if (cRows && cRows[0]) {
      await supabase.from('concepts').update({
        subtopic_id: subtopicId,
        title_bn: c.title_bn,
        title_en: c.title_en,
        summary_explanation_bn: c.summary_explanation_bn,
        deep_dive_explanation_bn: c.deep_dive_explanation_bn,
        key_facts: c.key_facts || [],
        bpsc_frequently_asked: true,
      }).eq('id', cRows[0].id);
      console.log(`   ✓ Updated [${item.subjectCode}] ${c.title_bn.slice(0, 45)}...`);
    } else {
      const { data: insC, error } = await supabase.from('concepts').insert({
        subtopic_id: subtopicId,
        tag_code: c.tag_code,
        title_bn: c.title_bn,
        title_en: c.title_en,
        summary_explanation_bn: c.summary_explanation_bn,
        deep_dive_explanation_bn: c.deep_dive_explanation_bn,
        key_facts: c.key_facts || [],
        bpsc_frequently_asked: true,
        order_index: 1
      }).select('id').single();
      if (error) { console.error('Concept insert error:', error.message); continue; }
      console.log(`   ✓ Inserted [${item.subjectCode}] ${c.title_bn.slice(0, 45)}...`);
    }
  }

  console.log('\nAll 10 Subjects Curriculum Populated & Synced to Supabase!');
}

seedAll().catch(console.error);
