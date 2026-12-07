-- ============================================================================
-- BCSinsyt: Complete Academic OS Hierarchy & User Telemetry Schema
-- Migration: 002_complete_academic_schema.sql
-- ============================================================================

-- 1. Units Table (Major syllabus sections under subjects)
CREATE TABLE IF NOT EXISTS public.units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    title_bn VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    order_index INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_units_subject_id ON public.units(subject_id);

-- 2. Subtopics Table (Topics under units)
CREATE TABLE IF NOT EXISTS public.subtopics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
    title_bn VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    weight_percentage NUMERIC(5,2) DEFAULT 0.00,
    order_index INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subtopics_unit_id ON public.subtopics(unit_id);

-- 3. Concepts Table (Atomic concepts and deep dive lesson content)
CREATE TABLE IF NOT EXISTS public.concepts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subtopic_id UUID REFERENCES public.subtopics(id) ON DELETE SET NULL,
    tag_code VARCHAR(100) NOT NULL UNIQUE,
    title_bn VARCHAR(255) NOT NULL,
    title_en VARCHAR(255) NOT NULL,
    summary_explanation_bn TEXT,
    deep_dive_explanation_bn TEXT,
    key_facts JSONB DEFAULT '[]'::jsonb,
    constitutional_articles JSONB DEFAULT '[]'::jsonb,
    bpsc_frequently_asked BOOLEAN DEFAULT false,
    order_index INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_concepts_subtopic_id ON public.concepts(subtopic_id);
CREATE INDEX IF NOT EXISTS idx_concepts_tag_code ON public.concepts(tag_code);

-- 4. Questions Table (MCQs & PYQs)
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    concept_id UUID REFERENCES public.concepts(id) ON DELETE SET NULL,
    question_text_bn TEXT NOT NULL,
    question_text_en TEXT,
    explanation_bn TEXT,
    explanation_en TEXT,
    difficulty VARCHAR(20) DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
    is_pyq BOOLEAN DEFAULT false,
    pyq_bcs_batch INT,
    pyq_exam_type VARCHAR(255),
    is_dynamic_fact BOOLEAN DEFAULT false,
    source_reference VARCHAR(255),
    tags TEXT[] DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'verified' CHECK (status IN ('verified', 'draft', 'flagged')),
    target_job_category VARCHAR(50) DEFAULT 'BCS',
    total_attempts INT DEFAULT 0,
    correct_attempts INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_subject_id ON public.questions(subject_id);
CREATE INDEX IF NOT EXISTS idx_questions_concept_id ON public.questions(concept_id);
CREATE INDEX IF NOT EXISTS idx_questions_is_pyq ON public.questions(is_pyq);

-- 5. Options Table (MCQ Options)
CREATE TABLE IF NOT EXISTS public.options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    option_key VARCHAR(5) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
    option_text_bn TEXT NOT NULL,
    option_text_en TEXT,
    is_correct BOOLEAN NOT NULL DEFAULT false,
    selection_count INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_options_question_id ON public.options(question_id);

-- 6. Flashcards Table (Spaced Repetition)
CREATE TABLE IF NOT EXISTS public.flashcards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    concept_id UUID REFERENCES public.concepts(id) ON DELETE CASCADE,
    front_bn TEXT NOT NULL,
    back_bn TEXT NOT NULL,
    key_tag VARCHAR(50) DEFAULT 'Term',
    source_reference VARCHAR(255),
    ease_factor NUMERIC(4,2) DEFAULT 2.50,
    interval_days INT DEFAULT 1,
    repetition_count INT DEFAULT 0,
    next_review_date TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flashcards_concept_id ON public.flashcards(concept_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_next_review ON public.flashcards(next_review_date);

-- 7. Written Questions Table
CREATE TABLE IF NOT EXISTS public.written_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    concept_id UUID REFERENCES public.concepts(id) ON DELETE SET NULL,
    title_bn TEXT NOT NULL,
    question_bn TEXT NOT NULL,
    marks INT DEFAULT 10,
    word_limit INT DEFAULT 350,
    time_limit_minutes INT DEFAULT 15,
    bcs_year INT,
    model_answer_bn TEXT,
    required_keywords JSONB DEFAULT '[]'::jsonb,
    rubric_structure JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_written_subject_id ON public.written_questions(subject_id);

-- 8. User Progress & Telemetry Tables
CREATE TABLE IF NOT EXISTS public.user_lesson_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL DEFAULT 'candidate_primary',
    concept_id UUID NOT NULL REFERENCES public.concepts(id) ON DELETE CASCADE,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    completed_at TIMESTAMPTZ,
    time_spent_seconds INT NOT NULL DEFAULT 0,
    quiz_score INT DEFAULT 0,
    quiz_total INT DEFAULT 0,
    is_bookmarked BOOLEAN NOT NULL DEFAULT false,
    last_studied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, concept_id)
);

CREATE INDEX IF NOT EXISTS idx_user_progress_user ON public.user_lesson_progress(user_id);

CREATE TABLE IF NOT EXISTS public.user_lesson_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL DEFAULT 'candidate_primary',
    concept_id UUID NOT NULL REFERENCES public.concepts(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, concept_id)
);

CREATE TABLE IF NOT EXISTS public.user_quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL DEFAULT 'candidate_primary',
    test_title TEXT NOT NULL,
    test_mode VARCHAR(50) NOT NULL,
    total_questions INT NOT NULL,
    correct_count INT NOT NULL,
    wrong_count INT NOT NULL,
    unanswered_count INT DEFAULT 0,
    raw_score NUMERIC(6,2) NOT NULL,
    negative_penalty NUMERIC(6,2) NOT NULL,
    net_score NUMERIC(6,2) NOT NULL,
    accuracy_percentage NUMERIC(5,2) NOT NULL,
    total_time_seconds INT NOT NULL,
    cognitive_breakdown JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
