CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS officers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  zone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE officers ADD COLUMN IF NOT EXISTS zone TEXT;
UPDATE officers SET zone = 'Unknown' WHERE zone IS NULL;
ALTER TABLE officers ALTER COLUMN zone SET NOT NULL;

CREATE TABLE IF NOT EXISTS reporter_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash CHAR(64) UNIQUE NOT NULL,
  tip_count_total INTEGER NOT NULL DEFAULT 0,
  tip_count_last_hour INTEGER NOT NULL DEFAULT 0,
  last_hour_reset_at TIMESTAMPTZ,
  last_submission_at TIMESTAMPTZ,
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  confirmed_count INTEGER NOT NULL DEFAULT 0,
  false_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash CHAR(64) NOT NULL REFERENCES reporter_tokens(token_hash),
  zone TEXT NOT NULL,
  encrypted_content TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  content_length INTEGER NOT NULL,
  location_text TEXT,
  substance_type TEXT,
  time_window_text TEXT,
  vehicle_description TEXT,
  person_description TEXT,
  duplicate_similarity NUMERIC(4,3) NOT NULL DEFAULT 0,
  is_duplicate BOOLEAN NOT NULL DEFAULT FALSE,
  is_suspicious BOOLEAN NOT NULL DEFAULT FALSE,
  actionability_score INTEGER NOT NULL,
  score_breakdown JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  officer_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE tips ADD COLUMN IF NOT EXISTS zone TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS encrypted_content TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS iv TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS auth_tag TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS content_length INTEGER;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS location_text TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS substance_type TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS time_window_text TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS vehicle_description TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS person_description TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS duplicate_similarity NUMERIC(4,3) DEFAULT 0;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS is_duplicate BOOLEAN DEFAULT FALSE;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS is_suspicious BOOLEAN DEFAULT FALSE;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS actionability_score INTEGER;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS score_breakdown JSONB;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
ALTER TABLE tips ADD COLUMN IF NOT EXISTS officer_notes TEXT;
ALTER TABLE tips ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE tips ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE tips SET zone = 'Unknown' WHERE zone IS NULL;
UPDATE tips SET encrypted_content = '' WHERE encrypted_content IS NULL;
UPDATE tips SET iv = '' WHERE iv IS NULL;
UPDATE tips SET auth_tag = '' WHERE auth_tag IS NULL;
UPDATE tips SET content_length = 0 WHERE content_length IS NULL;
UPDATE tips SET duplicate_similarity = 0 WHERE duplicate_similarity IS NULL;
UPDATE tips SET is_duplicate = FALSE WHERE is_duplicate IS NULL;
UPDATE tips SET is_suspicious = FALSE WHERE is_suspicious IS NULL;
UPDATE tips SET actionability_score = 50 WHERE actionability_score IS NULL;
UPDATE tips SET score_breakdown = '[]'::jsonb WHERE score_breakdown IS NULL;
UPDATE tips SET status = 'pending' WHERE status IS NULL;
UPDATE tips SET created_at = NOW() WHERE created_at IS NULL;
UPDATE tips SET updated_at = NOW() WHERE updated_at IS NULL;

ALTER TABLE tips ALTER COLUMN zone SET NOT NULL;
ALTER TABLE tips ALTER COLUMN encrypted_content SET NOT NULL;
ALTER TABLE tips ALTER COLUMN iv SET NOT NULL;
ALTER TABLE tips ALTER COLUMN auth_tag SET NOT NULL;
ALTER TABLE tips ALTER COLUMN content_length SET NOT NULL;
ALTER TABLE tips ALTER COLUMN duplicate_similarity SET NOT NULL;
ALTER TABLE tips ALTER COLUMN is_duplicate SET NOT NULL;
ALTER TABLE tips ALTER COLUMN is_suspicious SET NOT NULL;
ALTER TABLE tips ALTER COLUMN actionability_score SET NOT NULL;
ALTER TABLE tips ALTER COLUMN score_breakdown SET NOT NULL;
ALTER TABLE tips ALTER COLUMN status SET NOT NULL;
ALTER TABLE tips ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE tips ALTER COLUMN updated_at SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tips_zone_created ON tips(zone, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tips_score_created ON tips(actionability_score DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tips_token_hash ON tips(token_hash);

CREATE TABLE IF NOT EXISTS tip_outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tip_id UUID UNIQUE NOT NULL REFERENCES tips(id) ON DELETE CASCADE,
  outcome TEXT NOT NULL CHECK (outcome IN ('confirmed', 'false', 'pending')),
  updated_by UUID NOT NULL REFERENCES officers(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
