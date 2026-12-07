-- ==============================================================================
-- BCSinsyt: Next-Gen All-in-One Cloud Database Architecture
-- Unified Platform: LiveMCQ™ + LiveWritten™ + BCSinsyt Cognitive AI Engine
-- Database: Cloud PostgreSQL (Supabase) with pgvector, pg_trgm & RLS
-- ==============================================================================

-- Enable Essential Cloud Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- High-speed Bengali & English Fuzzy Text Search
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ==============================================================================
-- 1. USER IDENTITY, PROFILES & MULTI-ROLE ACCESS CONTROL (RBAC)
-- ==============================================================================

CREATE TYPE user_role_type AS ENUM ('candidate', 'evaluator', 'mentor', 'admin', 'superadmin');
CREATE TYPE prep_stage_type AS ENUM ('Preliminary', 'Written', 'Viva', 'All-Rounder');

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone_number TEXT,
  avatar_url TEXT,
  role user_role_type DEFAULT 'candidate',
  
  -- Target & Aspirations
  target_bcs_batch INT DEFAULT 48,
  target_cadre TEXT DEFAULT 'Administration',
  secondary_target TEXT DEFAULT 'Foreign Affairs / Police',
  prep_stage prep_stage_type DEFAULT 'Preliminary',
  
  -- Academic & Demographic
  university TEXT DEFAULT 'University of Dhaka',
  graduation_degree TEXT DEFAULT 'B.Sc / B.A / B.Com',
  district TEXT DEFAULT 'Dhaka',
  division TEXT DEFAULT 'Dhaka',
  
  -- Gamification & Readiness Metrics
  xp INT DEFAULT 150,
  elo_rating INT DEFAULT 1200,
  readiness_score INT DEFAULT 65 CHECK (readiness_score BETWEEN 0 AND 100),
  streak_count INT DEFAULT 1,
  longest_streak INT DEFAULT 1,
  last_active_date DATE DEFAULT CURRENT_DATE,
  daily_study_goal_hours NUMERIC(3,1) DEFAULT 4.0,
  karma_points INT DEFAULT 50, -- Earned from P2P reviews
  
  -- Account Metadata
  is_verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cadre & Mentor Evaluator Extended Profiles
CREATE TABLE IF NOT EXISTS evaluator_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  cadre_name TEXT NOT NULL, -- e.g. "41st BCS (Administration)", "43rd BCS (Foreign Affairs)"
  bcs_batch INT NOT NULL, -- e.g. 41
  designation TEXT NOT NULL, -- e.g. "Assistant Commissioner", "Senior Officer"
  organization TEXT NOT NULL, -- e.g. "Ministry of Public Administration"
  specialized_subjects TEXT[] DEFAULT '{}', -- e.g. ['Bangla', 'International Affairs', 'English']
  evaluation_rate_bdt NUMERIC(6,2) DEFAULT 80.00, -- per script payout
  total_scripts_evaluated INT DEFAULT 0,
  avg_rating NUMERIC(3,2) DEFAULT 5.00,
  avg_turnaround_hours NUMERIC(4,1) DEFAULT 18.5,
  is_active_pool BOOLEAN DEFAULT TRUE,
  verified_by_admin BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 2. 5-TIER SYLLABUS TAXONOMY & DISPUTED FACT RESOLVER (তথ্যকল্পদ্রুম)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS syllabus_stages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL, -- "Preliminary", "Written", "Viva"
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subjects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stage_id UUID REFERENCES syllabus_stages(id) ON DELETE CASCADE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL, -- "BD_AFFAIRS", "INTL_AFFAIRS", "BANGLA_LIT", "ENGLISH", "MATH", "SCIENCE", "ICT", "ETHICS", "GEOGRAPHY"
  total_marks INT NOT NULL, -- e.g. 30, 20, 35
  icon_name TEXT DEFAULT 'BookOpen',
  color_code TEXT DEFAULT '#3B82F6',
  order_index INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  order_index INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subtopics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  weight_percentage NUMERIC(5,2) DEFAULT 0.0,
  order_index INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS concepts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subtopic_id UUID REFERENCES subtopics(id) ON DELETE CASCADE,
  tag_code TEXT UNIQUE NOT NULL, -- e.g. "BD-CONST-ART27", "ENG-GRAM-MODIFIERS"
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  summary_explanation_bn TEXT NOT NULL,
  deep_dive_explanation_bn TEXT,
  key_facts JSONB DEFAULT '[]'::jsonb, -- Array of verified micro-facts
  constitutional_articles TEXT[] DEFAULT '{}',
  bpsc_frequently_asked BOOLEAN DEFAULT FALSE,
  order_index INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tothokolpokrom: Authentic Disputed Facts Knowledge Base
CREATE TABLE IF NOT EXISTS disputed_facts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  concept_id UUID REFERENCES concepts(id) ON DELETE SET NULL,
  title_bn TEXT NOT NULL, -- e.g. "বাংলাদেশের সংবিধানের প্রথম সংশোধনীতে মোট কতটি অনুচ্ছেদ সংশোধিত হয়?"
  controversial_options JSONB NOT NULL, -- [{"source": "Guide Book A", "claim": "4"}, {"source": "Guide Book B", "claim": "5"}]
  authentic_verdict_bn TEXT NOT NULL,
  primary_source TEXT NOT NULL, -- e.g. "Bangladesh Gazette Extra, 15 July 1973"
  secondary_sources TEXT[] DEFAULT '{}',
  bpsc_accepted_answer TEXT NOT NULL,
  is_verified BOOLEAN DEFAULT TRUE,
  verified_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Candidate Concept Mastery Tracking
CREATE TABLE IF NOT EXISTS user_concept_mastery (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES concepts(id) ON DELETE CASCADE,
  mastery_percentage INT DEFAULT 0 CHECK (mastery_percentage BETWEEN 0 AND 100),
  questions_attempted INT DEFAULT 0,
  questions_correct INT DEFAULT 0,
  flashcards_reviewed INT DEFAULT 0,
  last_studied_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, concept_id)
);

-- ==============================================================================
-- 3. 700,000+ QUESTION BANK & DYNAMIC INFO PANEL
-- ==============================================================================

CREATE TYPE question_difficulty_type AS ENUM ('easy', 'medium', 'hard');
CREATE TYPE question_status_type AS ENUM ('draft', 'verified', 'flagged', 'deprecated');

CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES concepts(id) ON DELETE SET NULL,
  
  -- Question Content
  question_text_bn TEXT NOT NULL,
  question_text_en TEXT,
  explanation_bn TEXT NOT NULL,
  explanation_en TEXT,
  
  -- Metadata & Classification
  difficulty question_difficulty_type DEFAULT 'medium',
  is_pyq BOOLEAN DEFAULT FALSE,
  pyq_bcs_batch INT, -- e.g. 45 for 45th BCS
  pyq_exam_type TEXT, -- "BCS Preliminary", "Bank Officer", "Primary Assistant Teacher", "NTRCA"
  target_job_category TEXT DEFAULT 'BCS', -- 'BCS', 'Bank', 'NTRCA', 'Primary', 'Judiciary', '9th-20th'
  
  -- Dynamic Fact Tracker (for expiring facts like Budget, GDP, Appointments)
  is_dynamic_fact BOOLEAN DEFAULT FALSE,
  dynamic_expiry_date DATE,
  
  -- Authenticity & Verification
  source_reference TEXT, -- e.g. "BPSC Official Preliminary 2024 / BBS Survey 2024"
  status question_status_type DEFAULT 'verified',
  tags TEXT[] DEFAULT '{}',
  
  -- Analytics
  total_attempts INT DEFAULT 0,
  correct_attempts INT DEFAULT 0,
  discrimination_index NUMERIC(4,2) DEFAULT 0.0, -- Item response theory metric
  
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  option_key TEXT NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
  option_text_bn TEXT NOT NULL,
  option_text_en TEXT,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  selection_count INT DEFAULT 0
);

-- Dynamic Info Panel (Live Changing Data Repository)
CREATE TABLE IF NOT EXISTS dynamic_info_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL, -- 'Economy & Budget', 'BBS Data', 'Cabinet & Appointments', 'Global Indices', 'Treaties'
  title_bn TEXT NOT NULL,
  current_value_bn TEXT NOT NULL,
  previous_value_bn TEXT,
  effective_date DATE DEFAULT CURRENT_DATE,
  expiry_date DATE,
  official_source TEXT NOT NULL,
  related_question_ids UUID[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 4. LIVE EXAMS, MOCK TESTS, OMR ENGINE & BEHAVIORAL DIAGNOSTICS
-- ==============================================================================

CREATE TYPE test_mode_type AS ENUM (
  'live_scheduled', 'quick', 'topic', 'weakness', 'pyq', 
  'custom_quiz_master', 'omr_simulation', 'full_mock', 'live_battle'
);

CREATE TABLE IF NOT EXISTS tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  test_mode test_mode_type DEFAULT 'full_mock',
  target_job_category TEXT DEFAULT 'BCS', -- 'BCS', 'Bank', 'Primary', 'NTRCA', 'BJS'
  
  -- Exam Rules & Timing
  duration_minutes INT NOT NULL DEFAULT 120,
  total_questions INT NOT NULL DEFAULT 200,
  positive_mark NUMERIC(3,2) DEFAULT 1.00,
  negative_mark NUMERIC(3,2) DEFAULT 0.50, -- Standard BCS 0.50, Bank 0.25
  pass_mark NUMERIC(5,2) DEFAULT 100.00,
  
  -- Live Schedule (for synchronous Live MCQ events)
  is_live_event BOOLEAN DEFAULT FALSE,
  live_start_at TIMESTAMPTZ,
  live_end_at TIMESTAMPTZ,
  solution_published_at TIMESTAMPTZ,
  
  -- Package Entitlement
  is_free_trial BOOLEAN DEFAULT FALSE,
  required_package_id UUID,
  
  is_published BOOLEAN DEFAULT TRUE,
  total_participants INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id UUID REFERENCES tests(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  section_name TEXT DEFAULT 'General',
  order_index INT NOT NULL,
  UNIQUE(test_id, question_id)
);

CREATE TABLE IF NOT EXISTS test_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  test_id UUID REFERENCES tests(id) ON DELETE SET NULL,
  
  -- Scoring & Breakdown
  raw_score NUMERIC(6,2) DEFAULT 0.00,
  negative_penalty NUMERIC(6,2) DEFAULT 0.00,
  net_score NUMERIC(6,2) DEFAULT 0.00,
  
  total_attempted INT DEFAULT 0,
  correct_count INT DEFAULT 0,
  wrong_count INT DEFAULT 0,
  unanswered_count INT DEFAULT 0,
  
  accuracy_percentage NUMERIC(5,2) DEFAULT 0.00,
  time_spent_seconds INT DEFAULT 0,
  
  -- Competitive Positioning (Calculated upon test closure)
  percentile NUMERIC(5,2),
  predicted_rank INT,
  batch_rank INT,
  
  -- Behavioral Diagnostic Summary
  rushed_guesses_count INT DEFAULT 0,
  switched_answers_count INT DEFAULT 0,
  switched_wrong_to_right INT DEFAULT 0,
  switched_right_to_wrong INT DEFAULT 0,
  
  -- OMR mode flag
  is_omr_mode BOOLEAN DEFAULT FALSE,
  omr_sheet_image_url TEXT,
  
  status TEXT DEFAULT 'completed' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id UUID REFERENCES test_attempts(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  selected_option_id UUID REFERENCES options(id) ON DELETE SET NULL,
  is_correct BOOLEAN DEFAULT FALSE,
  time_spent_seconds INT DEFAULT 0,
  
  -- Cognitive Switch Tracking
  switched_option BOOLEAN DEFAULT FALSE,
  initial_option_id UUID REFERENCES options(id) ON DELETE SET NULL,
  
  -- Cognitive Diagnosis Classification
  behavioral_diagnosis TEXT DEFAULT 'optimal' CHECK (
    behavioral_diagnosis IN (
      'knowledge_gap', 'rushed_guess', 'concept_confusion', 
      'low_confidence_switch', 'calculation_error', 'misread_question', 'optimal'
    )
  )
);

-- Wrong & Unanswered Question Personal Vault
CREATE TABLE IF NOT EXISTS user_mistake_vault (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
  error_type TEXT DEFAULT 'wrong' CHECK (error_type IN ('wrong', 'unanswered', 'guess')),
  times_failed INT DEFAULT 1,
  is_resolved BOOLEAN DEFAULT FALSE,
  last_failed_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  UNIQUE(user_id, question_id)
);

-- ==============================================================================
-- 5. LIVE WRITTEN STUDIO & 36-HOUR PAPER EVALUATION POOL
-- ==============================================================================

CREATE TYPE written_status_type AS ENUM (
  'submitted', 'assigned_to_pool', 'in_evaluation', 
  'ai_evaluated', 'mentor_evaluated', 'p2p_reviewed', 're_evaluation_requested'
);

CREATE TABLE IF NOT EXISTS written_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES concepts(id) ON DELETE SET NULL,
  
  title_bn TEXT NOT NULL,
  question_bn TEXT NOT NULL,
  marks INT NOT NULL DEFAULT 10,
  word_limit INT DEFAULT 350,
  time_limit_minutes INT DEFAULT 15,
  bcs_year INT, -- e.g. 45th BCS Written
  
  -- Standard Model Answer & Guidelines
  model_answer_bn TEXT NOT NULL,
  required_keywords TEXT[] DEFAULT '{}',
  recommended_diagram_name TEXT,
  diagram_url TEXT,
  
  -- Evaluation Rubric Breakdown (Weightages)
  rubric_structure JSONB DEFAULT '{
    "intro_definition_weight": 20,
    "core_argument_weight": 40,
    "data_charts_articles_weight": 20,
    "language_presentation_weight": 10,
    "conclusion_wayforward_weight": 10
  }'::jsonb,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS written_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  question_id UUID REFERENCES written_questions(id) ON DELETE CASCADE,
  
  -- Submission Content
  submitted_text TEXT,
  script_image_urls TEXT[] DEFAULT '{}', -- Cloud Storage URLs for handwritten photos/PDFs
  ocr_extracted_text TEXT,
  
  -- AI Pre-Evaluation Layer (Instant diagnostic feedback)
  ai_score_estimate NUMERIC(4,1),
  ai_feedback JSONB, -- { strengths: [], weaknesses: [], structure_rating: 85, missing_citations: [], keywords_found: [] }
  
  -- Official Cadre Mentor / Pool Evaluation
  assigned_evaluator_id UUID REFERENCES evaluator_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ,
  evaluation_deadline_at TIMESTAMPTZ, -- Exactly 36 hours from assignment
  
  mentor_score NUMERIC(4,1),
  rubric_score_breakdown JSONB, -- { intro_score: 2, analysis_score: 4, data_score: 2, presentation_score: 1, conclusion_score: 1 }
  mentor_feedback_general TEXT,
  annotated_script_url TEXT, -- Annotated PDF/image overlay with red markings
  
  status written_status_type DEFAULT 'submitted',
  is_re_evaluation BOOLEAN DEFAULT FALSE,
  
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  evaluated_at TIMESTAMPTZ
);

-- P2P (Peer-to-Peer) Written Script Review Exchange
CREATE TABLE IF NOT EXISTS p2p_written_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID REFERENCES written_submissions(id) ON DELETE CASCADE,
  reviewer_user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  score_awarded NUMERIC(4,1) NOT NULL,
  rubric_ratings JSONB NOT NULL,
  detailed_comment TEXT NOT NULL,
  karma_points_awarded INT DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Evaluator Payout & Accounting
CREATE TABLE IF NOT EXISTS evaluator_payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evaluator_id UUID REFERENCES evaluator_profiles(id) ON DELETE CASCADE,
  submission_id UUID REFERENCES written_submissions(id) ON DELETE CASCADE,
  amount_bdt NUMERIC(6,2) NOT NULL,
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'disbursed')),
  payout_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 6. SPACED REPETITION (SM-2 FLASHCARD ENGINE)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS flashcards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  concept_id UUID REFERENCES concepts(id) ON DELETE CASCADE,
  front_bn TEXT NOT NULL,
  back_bn TEXT NOT NULL,
  key_tag TEXT DEFAULT 'Article', -- "Article", "Date", "Treaty", "Term", "Book", "Formula"
  source_reference TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_flashcard_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  flashcard_id UUID REFERENCES flashcards(id) ON DELETE CASCADE,
  
  -- SuperMemo-2 Spaced Repetition Parameters
  ease_factor NUMERIC(4,2) DEFAULT 2.50,
  interval_days INT DEFAULT 0,
  repetition_count INT DEFAULT 0,
  next_review_at TIMESTAMPTZ DEFAULT NOW(),
  last_rating INT CHECK (last_rating BETWEEN 1 AND 4), -- 1: Again, 2: Hard, 3: Good, 4: Easy
  
  total_reviews INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, flashcard_id)
);

-- ==============================================================================
-- 7. REALTIME MULTIPLAYER QUIZ BATTLE ARENA
-- ==============================================================================

CREATE TABLE IF NOT EXISTS quiz_rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_code TEXT UNIQUE NOT NULL,
  room_type TEXT DEFAULT '1v1' CHECK (room_type IN ('1v1', 'multiplayer_lobby', 'tournament')),
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  question_count INT DEFAULT 10,
  seconds_per_question INT DEFAULT 15,
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'finished')),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS quiz_room_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID REFERENCES quiz_rooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  score INT DEFAULT 0,
  correct_count INT DEFAULT 0,
  wrong_count INT DEFAULT 0,
  avg_reaction_time_ms INT DEFAULT 0,
  final_rank INT,
  elo_change INT DEFAULT 0,
  is_winner BOOLEAN DEFAULT FALSE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- ==============================================================================
-- 8. VIDEO LECTURES, LECTURE PDFS & FREEHAND STUDY MATERIALS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS video_courses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_bn TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  target_job_category TEXT DEFAULT 'BCS',
  total_lessons INT DEFAULT 0,
  total_duration_hours NUMERIC(4,1) DEFAULT 0.0,
  mentor_name TEXT NOT NULL,
  mentor_cadre TEXT,
  thumbnail_url TEXT,
  is_premium BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS video_lessons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id UUID REFERENCES video_courses(id) ON DELETE CASCADE,
  title_bn TEXT NOT NULL,
  duration_seconds INT NOT NULL DEFAULT 1800,
  video_stream_url TEXT NOT NULL,
  lecture_pdf_url TEXT,
  order_index INT NOT NULL,
  is_free_preview BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_video_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES video_lessons(id) ON DELETE CASCADE,
  watched_seconds INT DEFAULT 0,
  is_completed BOOLEAN DEFAULT FALSE,
  last_watched_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

-- Freehand Writing & PDF Resource Hub (Weekly Editorials, NewsPicker, Focus Writings)
CREATE TABLE IF NOT EXISTS study_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL CHECK (
    category IN (
      'weekly_editorials', 'daily_newspicker', 'monthly_shomachar', 
      'focus_writings', 'lecture_sheets', 'exam_routines', 'omr_templates'
    )
  ),
  title_bn TEXT NOT NULL,
  description_bn TEXT,
  pdf_url TEXT NOT NULL,
  file_size_mb NUMERIC(4,2),
  download_count INT DEFAULT 0,
  is_premium BOOLEAN DEFAULT FALSE,
  published_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 9. ASK MENTORS & CADRE Q&A COMMUNITY
-- ==============================================================================

CREATE TABLE IF NOT EXISTS mentor_qna_threads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  title_bn TEXT NOT NULL,
  body_bn TEXT NOT NULL,
  attachment_url TEXT,
  category TEXT DEFAULT 'bcs_preli',
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  upvotes_count INT DEFAULT 0,
  is_pinned BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mentor_qna_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id UUID REFERENCES mentor_qna_threads(id) ON DELETE CASCADE,
  mentor_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  answer_markdown TEXT NOT NULL,
  is_cadre_verified BOOLEAN DEFAULT TRUE,
  upvotes_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 10. PACKAGES, SUBSCRIPTIONS & BKASH/NAGAD PAYMENT GATEWAY
-- ==============================================================================

CREATE TYPE package_category_type AS ENUM (
  'free_trial', 'bcs_general', 'bank_special', 'primary_teacher', 
  'ntrca', 'bjs_judicial', 'special_bcs_health', 'freehand_written', 'all_in_one'
);

CREATE TABLE IF NOT EXISTS packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_bn TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category package_category_type DEFAULT 'bcs_general',
  duration_days INT NOT NULL DEFAULT 365,
  regular_price_bdt NUMERIC(8,2) NOT NULL,
  discount_price_bdt NUMERIC(8,2) NOT NULL,
  
  -- Feature Flags
  has_all_mcqs BOOLEAN DEFAULT TRUE,
  has_live_exams BOOLEAN DEFAULT TRUE,
  has_video_lectures BOOLEAN DEFAULT TRUE,
  has_written_evaluations BOOLEAN DEFAULT FALSE,
  included_evaluations_count INT DEFAULT 0,
  has_compass_analytics BOOLEAN DEFAULT TRUE,
  has_pdf_downloads BOOLEAN DEFAULT TRUE,
  
  badge_text TEXT, -- e.g. "সর্বাধিক জনপ্রিয়", "৪২% ছাড়"
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  discount_percentage INT CHECK (discount_percentage BETWEEN 1 AND 100),
  discount_amount_bdt NUMERIC(6,2),
  max_redemptions INT DEFAULT 1000,
  times_redeemed INT DEFAULT 0,
  valid_until TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  package_id UUID REFERENCES packages(id) ON DELETE SET NULL,
  
  amount_bdt NUMERIC(8,2) NOT NULL,
  gateway TEXT NOT NULL CHECK (gateway IN ('bkash', 'nagad', 'rocket', 'sslcommerz', 'bank_transfer')),
  trx_id TEXT UNIQUE NOT NULL,
  invoice_number TEXT UNIQUE NOT NULL,
  
  status TEXT DEFAULT 'completed' CHECK (status IN ('initiated', 'completed', 'failed', 'refunded')),
  gateway_response JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  package_id UUID REFERENCES packages(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES payment_transactions(id) ON DELETE SET NULL,
  
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  evaluations_remaining INT DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 11. JOB CIRCULARS & BPSC ROUTINE INTELLIGENCE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS job_circulars (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_name TEXT NOT NULL,
  post_title TEXT NOT NULL,
  grade INT DEFAULT 9,
  vacancy_count INT DEFAULT 1,
  salary_scale TEXT DEFAULT '22,000 - 53,060 BDT (Grade 9)',
  
  min_age INT DEFAULT 21,
  max_age INT DEFAULT 30,
  quota_max_age INT DEFAULT 32,
  required_degrees TEXT[] DEFAULT '{}',
  
  application_start_date TIMESTAMPTZ,
  application_deadline TIMESTAMPTZ NOT NULL,
  exam_date_tentative DATE,
  
  official_pdf_url TEXT,
  apply_online_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 12. PUBLICATIONS & BOOK STORE (লাইভ পাবলিকেশন্স)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_bn TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  author_name TEXT NOT NULL,
  category TEXT DEFAULT 'bcs_preli',
  price_bdt NUMERIC(6,2) NOT NULL,
  discount_price_bdt NUMERIC(6,2) NOT NULL,
  stock_count INT DEFAULT 100,
  cover_image_url TEXT,
  sample_pdf_url TEXT,
  description_bn TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS book_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  order_number TEXT UNIQUE NOT NULL,
  total_amount_bdt NUMERIC(8,2) NOT NULL,
  shipping_address TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  district TEXT NOT NULL,
  courier_service TEXT DEFAULT 'Steadfast / Sundarban',
  courier_tracking_code TEXT,
  payment_status TEXT DEFAULT 'paid' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  order_status TEXT DEFAULT 'processing' CHECK (order_status IN ('processing', 'shipped', 'delivered', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS book_order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES book_orders(id) ON DELETE CASCADE,
  book_id UUID REFERENCES books(id) ON DELETE CASCADE,
  quantity INT DEFAULT 1,
  unit_price_bdt NUMERIC(6,2) NOT NULL
);

-- ==============================================================================
-- 13. PERFORMANCE INDEXES (Optimized for Sub-millisecond Queries)
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_questions_subject_id ON questions(subject_id);
CREATE INDEX IF NOT EXISTS idx_questions_concept_id ON questions(concept_id);
CREATE INDEX IF NOT EXISTS idx_questions_is_pyq ON questions(is_pyq, pyq_bcs_batch);
CREATE INDEX IF NOT EXISTS idx_questions_search_bn ON questions USING gin(question_text_bn gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_test_attempts_user_id ON test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id ON test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_test_answers_attempt_id ON test_answers(attempt_id);

CREATE INDEX IF NOT EXISTS idx_written_submissions_user_id ON written_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_written_submissions_status ON written_submissions(status);
CREATE INDEX IF NOT EXISTS idx_written_submissions_evaluator ON written_submissions(assigned_evaluator_id);

CREATE INDEX IF NOT EXISTS idx_flashcards_concept_id ON flashcards(concept_id);
CREATE INDEX IF NOT EXISTS idx_user_flashcard_reviews_due ON user_flashcard_reviews(user_id, next_review_at);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON user_subscriptions(user_id, is_active, expires_at);

-- ==============================================================================
-- 14. ROW-LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_concept_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_mistake_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE written_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE p2p_written_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_flashcard_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_video_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_orders ENABLE ROW LEVEL SECURITY;

-- Public readable tables (Educational syllabus & question content)
CREATE POLICY "Public read subjects" ON subjects FOR SELECT USING (true);
CREATE POLICY "Public read units" ON units FOR SELECT USING (true);
CREATE POLICY "Public read subtopics" ON subtopics FOR SELECT USING (true);
CREATE POLICY "Public read concepts" ON concepts FOR SELECT USING (true);
CREATE POLICY "Public read disputed facts" ON disputed_facts FOR SELECT USING (true);
CREATE POLICY "Public read questions" ON questions FOR SELECT USING (true);
CREATE POLICY "Public read options" ON options FOR SELECT USING (true);
CREATE POLICY "Public read dynamic facts" ON dynamic_info_items FOR SELECT USING (true);
CREATE POLICY "Public read tests" ON tests FOR SELECT USING (true);
CREATE POLICY "Public read test questions" ON test_questions FOR SELECT USING (true);
CREATE POLICY "Public read written questions" ON written_questions FOR SELECT USING (true);
CREATE POLICY "Public read flashcards" ON flashcards FOR SELECT USING (true);
CREATE POLICY "Public read video courses" ON video_courses FOR SELECT USING (true);
CREATE POLICY "Public read video lessons" ON video_lessons FOR SELECT USING (true);
CREATE POLICY "Public read study resources" ON study_resources FOR SELECT USING (true);
CREATE POLICY "Public read packages" ON packages FOR SELECT USING (true);
CREATE POLICY "Public read circulars" ON job_circulars FOR SELECT USING (true);
CREATE POLICY "Public read books" ON books FOR SELECT USING (true);
CREATE POLICY "Public read mentor qna" ON mentor_qna_threads FOR SELECT USING (true);
CREATE POLICY "Public read mentor answers" ON mentor_qna_answers FOR SELECT USING (true);

-- User-scoped private policies
CREATE POLICY "Users can manage own profile" ON profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users can manage own mastery" ON user_concept_mastery FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own test attempts" ON test_attempts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own test answers" ON test_answers FOR ALL USING (
  attempt_id IN (SELECT id FROM test_attempts WHERE user_id = auth.uid())
);
CREATE POLICY "Users can manage own mistakes" ON user_mistake_vault FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own written submissions" ON written_submissions FOR ALL USING (
  auth.uid() = user_id OR auth.uid() IN (SELECT user_id FROM evaluator_profiles WHERE id = assigned_evaluator_id)
);
CREATE POLICY "Users can manage own flashcard reviews" ON user_flashcard_reviews FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own video progress" ON user_video_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view own subscriptions" ON user_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own transactions" ON payment_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own book orders" ON book_orders FOR ALL USING (auth.uid() = user_id);

-- ==============================================================================
-- 15. CLOUD STORAGE BUCKETS (Create in Supabase Dashboard > Storage)
-- ==============================================================================
-- 1. 'candidate-scripts'   (Public: false) - Candidate handwritten answer sheets
-- 2. 'annotated-scripts'   (Public: false) - Cadre evaluator marked PDFs
-- 3. 'resource-pdfs'       (Public: true)  - Lecture sheets, Weekly Editorials, NewsPicker
-- 4. 'book-covers'         (Public: true)  - Live Publications book covers
-- 5. 'avatars'             (Public: true)  - Candidate & Mentor profile photos
