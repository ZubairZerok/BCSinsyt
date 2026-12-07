-- ==============================================================================
-- BCSinsyt: Foundational Cloud Seed Data
-- ==============================================================================

-- 1. Insert Syllabus Stages
INSERT INTO syllabus_stages (id, name, slug, description) VALUES
('11111111-1111-1111-1111-111111111111', 'Preliminary', 'preliminary', '200 Marks MCQ Screening Examination'),
('22222222-2222-2222-2222-222222222222', 'Written', 'written', '900 Marks Subjective Written Examination'),
('33333333-3333-3333-3333-333333333333', 'Viva Voce', 'viva', '200 Marks Oral Assessment')
ON CONFLICT (slug) DO NOTHING;

-- 2. Insert BCS Preliminary 9 Core Subjects
INSERT INTO subjects (id, stage_id, name_en, name_bn, code, total_marks, icon_name, color_code, order_index) VALUES
('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Bangladesh Affairs', 'বাংলাদেশ বিষয়াবলি', 'BD_AFFAIRS', 30, 'Flag', '#10B981', 1),
('a2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'International Affairs', 'আন্তর্জাতিক বিষয়াবলি', 'INTL_AFFAIRS', 20, 'Globe', '#3B82F6', 2),
('a3333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Bangla Language & Literature', 'বাংলা ভাষা ও সাহিত্য', 'BANGLA', 35, 'BookOpen', '#8B5CF6', 3),
('a4444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'English Language & Literature', 'ইংরেজি ভাষা ও সাহিত্য', 'ENGLISH', 35, 'Languages', '#EC4899', 4),
('a5555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', 'Mathematical Reasoning', 'গাণিতিক যুক্তি', 'MATH', 15, 'Calculator', '#F59E0B', 5),
('a6666666-6666-6666-6666-666666666666', '11111111-1111-1111-1111-111111111111', 'Mental Ability', 'মানসিক দক্ষতা', 'MENTAL_ABILITY', 15, 'Brain', '#6366F1', 6),
('a7777777-7777-7777-7777-777777777777', '11111111-1111-1111-1111-111111111111', 'General Science', 'সাধারণ বিজ্ঞান', 'SCIENCE', 15, 'Atom', '#14B8A6', 7),
('a8888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111', 'Computer & ICT', 'কম্পিউটার ও তথ্যপ্রযুক্তি', 'ICT', 15, 'Cpu', '#06B6D4', 8),
('a9999999-9999-9999-9999-999999999999', '11111111-1111-1111-1111-111111111111', 'Geography & Disaster Management', 'ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা', 'GEOGRAPHY', 10, 'Compass', '#84CC16', 9),
('a0000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'Ethics, Values & Good Governance', 'নৈতিকতা, মূল্যবোধ ও সুশাসন', 'ETHICS', 10, 'ShieldCheck', '#E11D48', 10)
ON CONFLICT (code) DO NOTHING;

-- 3. Insert Packages (LiveMCQ + LiveWritten Parity)
INSERT INTO packages (title_bn, slug, category, duration_days, regular_price_bdt, discount_price_bdt, has_all_mcqs, has_live_exams, has_video_lectures, has_written_evaluations, included_evaluations_count, badge_text) VALUES
('ফ্রি প্রিমিয়াম ট্রায়াল (৭ দিন)', 'free-trial-7d', 'free_trial', 7, 0, 0, true, true, true, true, 1, 'ফ্রি ট্রায়াল'),
('মাসিক প্যাকেজ (লাইভ + আর্কাইভ)', 'monthly-prep', 'bcs_general', 30, 299, 199, true, true, false, false, 0, 'মাসিক'),
('ষাণ্মাসিক প্যাকেজ (সকল পরীক্ষা + ক্লাস)', 'half-yearly-all', 'bcs_general', 180, 1194, 999, true, true, true, true, 3, 'জনপ্রিয়'),
('বার্ষিক প্যাকেজ (Full All-in-One)', 'annual-all-access', 'all_in_one', 365, 2388, 1499, true, true, true, true, 8, 'সর্বাধিক জনপ্রিয়'),
('২ বছর মেয়াদী স্বাধীন প্যাকেজ', '2-year-freedom', 'all_in_one', 730, 2998, 1999, true, true, true, true, 16, '৩৩% ছাড়'),
('৪ বছর মেয়াদী স্বাধীন প্যাকেজ', '4-year-freedom', 'all_in_one', 1460, 5996, 2999, true, true, true, true, 32, 'দীর্ঘমেয়াদি সাশ্রয়'),
('বিসিএস লিখিত ৩৬-ঘণ্টা মূল্যায়ন স্পেশাল', 'written-care-special', 'freehand_written', 365, 2499, 1599, true, true, true, true, 20, '৩৬ ঘণ্টার খাতা মূল্যায়ন'),
('ব্যাংক জব প্রিলি + লিখিত কম্বো', 'bank-job-combo', 'bank_special', 365, 1499, 798, true, true, true, true, 6, 'ব্যাংক স্পেশাল'),
('প্রাইমারি শিক্ষক নিয়োগ প্যাকেজ', 'primary-teacher-annual', 'primary_teacher', 365, 850, 699, true, true, true, false, 0, '১৮% ছাড়'),
('NTRCA শিক্ষক নিবন্ধন প্যাকেজ', 'ntrca-annual', 'ntrca', 365, 950, 750, true, true, true, false, 0, '২১% ছাড়')
ON CONFLICT (slug) DO NOTHING;

-- 4. Insert Disputed Facts (তথ্যকল্পদ্রুম)
INSERT INTO disputed_facts (title_bn, controversial_options, authentic_verdict_bn, primary_source, bpsc_accepted_answer) VALUES
(
  'সংবিধানের প্রথম সংশোধনীতে মোট কতটি অনুচ্ছেদ সংশোধিত হয়েছিল?',
  '[{"source": "বাজারের প্রচলিত গাইড বই", "claim": "৪টি অনুচ্ছেদ"}, {"source": "মূল গেজেট ও আইন মন্ত্রণালয়", "claim": "২টি অনুচ্ছেদ (অনুচ্ছেদ ৪৭ ও ৪৭ক সংযোজন)"}]'::jsonb,
  'সংবিধানের ১ম সংশোধনী আইন ১৯৭৩ (আইন নং ১৫/১৯৭৩) এর মাধ্যমে মূলত অনুচ্ছেদ ৪৭ সংশোধন করা হয় এবং নতুন অনুচ্ছেদ ৪৭ক সংযোজন করা হয়। সুতরাং মৌলিকভাবে পরিবর্তিত/যুক্ত অনুচ্ছেদ সংখ্যা ২টি।',
  'বাংলাদেশ গেজেট অতিরিক্ত, ১৫ জুলাই ১৯৭৩, আইন নং ১৫/১৯৭৩',
  '২টি (৪৭ এবং ৪৭ক)'
),
(
  'মুক্তিযুদ্ধে সর্বকনিষ্ঠ খেতাবপ্রাপ্ত মুক্তিযোদ্ধা কে?',
  '[{"source": "কিছু প্রকাশনা", "claim": "তারামন বিবি"}, {"source": "মুক্তিযুদ্ধ বিষয়ক মন্ত্রণালয় গেজেট", "claim": "শহীদুল ইসলাম লালু (বীর প্রতীক)"}]'::jsonb,
  'মুক্তিযুদ্ধে সর্বকনিষ্ঠ খেতাবপ্রাপ্ত মুক্তিযোদ্ধা হলেন শহীদুল ইসলাম (লালু), বীর প্রতীক (খেতাব নং ২৯৮)। তিনি মাত্র ১৩ বছর বয়সে খেতাব পান।',
  'মুক্তিযুদ্ধ বিষয়ক মন্ত্রণালয় গেজেট ও জাতীয় মুক্তিযোদ্ধা কাউন্সিল (জামুকা)',
  'শহীদুল ইসলাম লালু (বীর প্রতীক)'
);

-- 5. Insert Sample Live MCQ Tests
INSERT INTO tests (title, slug, test_mode, target_job_category, duration_minutes, total_questions, positive_mark, negative_mark, is_live_event, is_free_trial) VALUES
('৪৭তম বিসিএস প্রিলিমিনারি পূর্ণাঙ্গ লাইভ মডেল টেস্ট - ০১', '47th-bcs-live-mock-01', 'live_scheduled', 'BCS', 120, 200, 1.00, 0.50, true, true),
('ডেইলি কারেন্ট অ্যাফেয়ার্স ও জিকে স্পিড ড্রিল', 'daily-ca-speed-drill', 'quick', 'BCS', 15, 20, 1.00, 0.50, false, true),
('বাংলা ভাষা ও ব্যাকরণ টপিক মাস্টার ড্রিল', 'bangla-grammar-master-drill', 'topic', 'BCS', 20, 25, 1.00, 0.50, false, true);

-- 6. Insert Sample Written Questions with Rubrics
INSERT INTO written_questions (subject_id, title_bn, question_bn, marks, word_limit, time_limit_minutes, bcs_year, model_answer_bn, required_keywords) VALUES
(
  'a1111111-1111-1111-1111-111111111111',
  'সংবিধানের পঞ্চদশ সংশোধনীর সাংবিধানিক তাৎপর্য',
  'বাংলাদেশের সংবিধানের পঞ্চদশ সংশোধনীর মূল বৈশিষ্ট্যসমূহ আলোচনা করুন এবং এর সাংবিধানিক ও রাজনৈতিক প্রভাব বিশ্লেষণ করুন।',
  15,
  450,
  18,
  45,
  'ভূমিকা: ২০১১ সালের ৩০ জুন জাতীয় সংসদে গৃহীত সংবিধানের পঞ্চদশ সংশোধনী বাংলাদেশের সাংবিধানিক ইতিহাসে একটি তাৎপর্যপূর্ণ সংযোজন।\n\nমূল বৈশিষ্ট্যসমূহ:\n১. তত্ত্বাবধায়ক সরকার ব্যবস্থার বিলুপ্তি (পূর্বতন ৫৮ অনুচ্ছেদ বিলোপ)।\n২. অনুচ্ছেদ ৭ক ও ৭খ সংযোজনের মাধ্যমে সংবিধান বাতিল, স্থগিতকরণকে রাষ্ট্রদ্রোহিতা ঘোষণা ও সংবিধানের মৌলিক কাঠামো সংশোধন অযোগ্যকরণ।\n৩. ধর্মনিরপেক্ষতা ও রাষ্ট্রধর্ম ইসলামের দ্বৈত সহাবস্থান রক্ষা।\n৪. অনুচ্ছেদ ১৮ক এর মাধ্যমে পরিবেশ ও জীববৈচিত্র্য সংরক্ষণ নিশ্চিতকরণ।\n\nসাংবিধানিক তাৎপর্য ও মূল্যায়ন:\nতত্ত্বাবধায়ক সরকার বিলোপ সংসদীয় গণতন্ত্রের ধারাবাহিকতার প্রশ্নে গৃহীত হলেও পরবর্তী নির্বাচনগুলোতে নির্বাচনকালীন সরকারের রূপরেখা নিয়ে ব্যাপক বিতর্কের সৃষ্টি করে।\n\nউপসংহার:\nএকটি অন্তর্ভুক্তিমূলক ও টেকসই গণতান্ত্রিক কাঠামোর জন্য পঞ্চদশ সংশোধনীর ধারাগুলোর গঠনমূলক সংস্কার অপরিহার্য।',
  ARRAY['পঞ্চদশ সংশোধনী', 'তত্ত্বাবধায়ক সরকার', 'অনুচ্ছেদ ৭ক', 'অনুচ্ছেদ ৭খ', 'মৌলিক কাঠামো', 'ধর্মনিরপেক্ষতা', 'পরিবেশ সংরক্ষণ']
);

-- 7. Insert Curated Publications (লাইভ পাবলিকেশন্স)
INSERT INTO books (title_bn, slug, author_name, category, price_bdt, discount_price_bdt, stock_count, description_bn, is_featured) VALUES
('BCSinsyt সংবিধান দর্পণ (অনুচ্ছেদভিত্তিক রেফারেন্সসহ)', 'constitution-darpan', 'BCSinsyt Editorial Board', 'bcs_preli', 220, 180, 500, 'সংবিধানের ১৫৩টি অনুচ্ছেদ, গুরুত্বপূর্ণ সংশোধনী এবং বিগত বিসিএস প্রিলি ও লিখিত পরীক্ষার শতভাগ সমাধানসহ পূর্ণাঙ্গ বই।', true),
('BCSinsyt Rapid Recall of General Science & ICT', 'rapid-recall-science-ict', 'Dr. Tanmoy Amin & Expert Panel', 'bcs_preli', 350, 280, 300, 'বিজ্ঞান ও আইসিটির জটিল কনসেপ্ট সহজে মনে রাখার স্মার্ট টেবিল, ইনফোগ্রাফিক্স ও বিগত বছরের প্রশ্ন ব্যাংক।', true),
('BCSinsyt বিসিএস লিখিত ফোকাস রাইটিং ও এডিটোরিয়াল অনুবাদ', 'written-focus-writing-master', 'BCS Foreign Affairs Cadre Panel', 'bcs_written', 450, 380, 250, 'বিসিএস ও ব্যাংক লিখিত পরীক্ষার জন্য ১৩৪টি গুরুত্বপূর্ণ ফোকাস টপিক, এডিটোরিয়াল ভোকেবলারি এবং অনুবাদ কৌশল।', true);
