-- ==============================================================================
-- BCSinsyt Migration 001: PDF Ingestion Provenance + Import Idempotency
-- Run in Supabase SQL Editor before executing import_ingestion.cjs
-- ==============================================================================

-- 1. Source Documents provenance table
CREATE TABLE IF NOT EXISTS source_documents (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sha256           TEXT UNIQUE NOT NULL,
  filename         TEXT NOT NULL,
  full_path        TEXT,
  exam_type        TEXT,
  specific_exam    TEXT,
  classification   JSONB DEFAULT '{}'::jsonb,
  text_characters  INT DEFAULT 0,
  ocr_used         BOOLEAN DEFAULT FALSE,
  model_used       TEXT,
  mcq_count        INT DEFAULT 0,
  written_count    INT DEFAULT 0,
  concept_count    INT DEFAULT 0,
  flashcard_count  INT DEFAULT 0,
  chunk_count      INT DEFAULT 0,
  imported_at      TIMESTAMPTZ DEFAULT NOW(),
  notes            TEXT
);

-- 2. Import idempotency log
CREATE TABLE IF NOT EXISTS ingestion_import_log (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sha256          TEXT UNIQUE NOT NULL,
  filename        TEXT NOT NULL,
  imported_at     TIMESTAMPTZ DEFAULT NOW(),
  questions_inserted   INT DEFAULT 0,
  written_inserted     INT DEFAULT 0,
  concepts_inserted    INT DEFAULT 0,
  flashcards_inserted  INT DEFAULT 0,
  status          TEXT DEFAULT 'success' CHECK (status IN ('success', 'partial', 'failed')),
  error_message   TEXT
);

-- 3. Add source_document_id FK columns (nullable, existing rows unaffected)
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES source_documents(id) ON DELETE SET NULL;

ALTER TABLE written_questions
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES source_documents(id) ON DELETE SET NULL;

ALTER TABLE concepts
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES source_documents(id) ON DELETE SET NULL;

ALTER TABLE flashcards
  ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES source_documents(id) ON DELETE SET NULL;

-- 4. Indexes
CREATE INDEX IF NOT EXISTS idx_questions_source_doc ON questions(source_document_id);
CREATE INDEX IF NOT EXISTS idx_written_source_doc ON written_questions(source_document_id);
CREATE INDEX IF NOT EXISTS idx_concepts_source_doc ON concepts(source_document_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_source_doc ON flashcards(source_document_id);

-- 5. Enable RLS on new tables
ALTER TABLE source_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingestion_import_log ENABLE ROW LEVEL SECURITY;

-- 6. Public read policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='source_documents' AND policyname='Public read source documents') THEN
    CREATE POLICY "Public read source documents" ON source_documents FOR SELECT USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='ingestion_import_log' AND policyname='Public read import log') THEN
    CREATE POLICY "Public read import log" ON ingestion_import_log FOR SELECT USING (true);
  END IF;
END $$;
