-- HAERS Thailand 360° Evaluation System — Supabase PostgreSQL Schema
-- Paste and execute this script in Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.haers_app_state (
  key TEXT PRIMARY KEY,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.haers_submissions (
  cycle_id TEXT NOT NULL,
  task_id TEXT NOT NULL,
  evaluator_id TEXT,
  evaluator_name TEXT,
  target_id TEXT NOT NULL,
  role TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  score DOUBLE PRECISION,
  source TEXT NOT NULL DEFAULT 'employee',
  recorded_by TEXT,
  manual_note TEXT,
  answers JSONB,
  PRIMARY KEY (cycle_id, task_id)
);

CREATE TABLE IF NOT EXISTS public.haers_penalties (
  cycle_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  warnings INTEGER NOT NULL DEFAULT 0,
  note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (cycle_id, target_id)
);

CREATE TABLE IF NOT EXISTS public.haers_role_audit (
  id TEXT PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  action TEXT NOT NULL,
  operator_id TEXT,
  operator_name TEXT,
  target_id TEXT,
  target_name TEXT,
  before_role TEXT,
  after_role TEXT,
  auth_method TEXT,
  note TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_haers_submissions_eval ON public.haers_submissions (cycle_id, evaluator_id);
CREATE INDEX IF NOT EXISTS idx_haers_submissions_target ON public.haers_submissions (cycle_id, target_id);
CREATE INDEX IF NOT EXISTS idx_haers_role_audit_at ON public.haers_role_audit (at DESC);

-- Grant Data API privileges to anon and authenticated roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.haers_app_state TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.haers_submissions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.haers_penalties TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.haers_role_audit TO anon, authenticated;

-- Enable Row Level Security & policies for publishable/anon Data API access
ALTER TABLE public.haers_app_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.haers_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.haers_penalties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.haers_role_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "haers_app_state_all" ON public.haers_app_state;
CREATE POLICY "haers_app_state_all" ON public.haers_app_state
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "haers_submissions_all" ON public.haers_submissions;
CREATE POLICY "haers_submissions_all" ON public.haers_submissions
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "haers_penalties_all" ON public.haers_penalties;
CREATE POLICY "haers_penalties_all" ON public.haers_penalties
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "haers_role_audit_all" ON public.haers_role_audit;
CREATE POLICY "haers_role_audit_all" ON public.haers_role_audit
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
