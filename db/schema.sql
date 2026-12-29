-- ============================================================================
-- LEAP Experience V2 — Production PostgreSQL Schema
-- Empty schema: contains NO synthetic applicants, certificates, payments,
-- receipts, cohorts, or resource files.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users & Roles
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'applicant' CHECK (role IN ('applicant', 'participant', 'alumni', 'facilitator', 'staff', 'admin')),
  auth_provider TEXT CHECK (auth_provider IN ('email_otp', 'google', 'facebook')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_sign_in_at TIMESTAMPTZ
);

-- 2. Payment Plans (configuration populated by authorised LAN admins)
CREATE TABLE IF NOT EXISTS payment_plans (
  code TEXT PRIMARY KEY CHECK (code IN ('full', 'instalments')),
  name TEXT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  amount_due_now_cents INTEGER NOT NULL CHECK (amount_due_now_cents > 0),
  total_amount_cents INTEGER NOT NULL CHECK (total_amount_cents >= amount_due_now_cents),
  instalment_count INTEGER NOT NULL CHECK (instalment_count IN (1, 3)),
  schedule_summary TEXT NOT NULL,
  conditions_summary TEXT NOT NULL,
  fee_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Applications
CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  idempotency_key TEXT UNIQUE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  country_code TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  email TEXT NOT NULL,
  payment_plan_code TEXT NOT NULL CHECK (payment_plan_code IN ('full', 'instalments')),
  application_status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (application_status IN ('draft', 'submitted', 'under_review', 'accepted', 'declined', 'withdrawn')),
  payment_status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (payment_status IN ('not_started', 'pending', 'reported', 'verified', 'failed', 'cancelled', 'reversed')),
  access_token_hash TEXT NOT NULL,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_applications_email ON applications (lower(email));
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications (application_status, payment_status);

-- 4. Application Answers (6 verified client questions)
CREATE TABLE IF NOT EXISTS application_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  question_key TEXT NOT NULL CHECK (question_key IN ('q1_values', 'q2_accomplishments', 'q3_hardest_part', 'q4_growth_areas', 'q5_interest', 'q6_outcomes')),
  answer_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, question_key)
);

-- 5. Application Consents
CREATE TABLE IF NOT EXISTS application_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  privacy_notice_version TEXT NOT NULL,
  privacy_accepted BOOLEAN NOT NULL,
  data_processing_accepted BOOLEAN NOT NULL,
  age_18_confirmed BOOLEAN NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_hash TEXT,
  UNIQUE (application_id)
);

-- 6. Referees (never exposed publicly)
CREATE TABLE IF NOT EXISTS referees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  relationship_role TEXT NOT NULL,
  email TEXT NOT NULL,
  country_code TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Application Reviews (staff only)
CREATE TABLE IF NOT EXISTS application_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  decision TEXT NOT NULL CHECK (decision IN ('under_review', 'accepted', 'declined')),
  internal_note TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Payment Instalments
CREATE TABLE IF NOT EXISTS payment_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  instalment_number SMALLINT NOT NULL CHECK (instalment_number BETWEEN 1 AND 3),
  label TEXT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  status TEXT NOT NULL DEFAULT 'due' CHECK (status IN ('due', 'pending', 'reported', 'verified', 'failed', 'cancelled', 'reversed')),
  due_stage TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (application_id, instalment_number)
);

-- 9. Payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  installment_id UUID REFERENCES payment_installments(id) ON DELETE SET NULL,
  plan_code TEXT NOT NULL CHECK (plan_code IN ('full', 'instalments')),
  method TEXT NOT NULL CHECK (method IN ('pesapal_card', 'pesapal_mobile_money', 'manual_mpesa')),
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  expected_amount_cents INTEGER NOT NULL CHECK (expected_amount_cents > 0),
  verified_amount_cents INTEGER,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('not_started', 'pending', 'reported', 'verified', 'failed', 'cancelled', 'reversed', 'verification_unavailable')),
  provider TEXT NOT NULL CHECK (provider IN ('pesapal', 'manual_mpesa')),
  provider_tracking_id TEXT UNIQUE,
  confirmation_code TEXT,
  failure_reason TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payments_application ON payments (application_id);
CREATE INDEX IF NOT EXISTS idx_payments_confirmation_code ON payments (confirmation_code) WHERE confirmation_code IS NOT NULL;

-- 10. Payment Attempts (preserves every retry attempt)
CREATE TABLE IF NOT EXISTS payment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number > 0),
  merchant_reference TEXT NOT NULL UNIQUE,
  order_tracking_id TEXT,
  redirect_url TEXT,
  status TEXT NOT NULL DEFAULT 'initiated',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (payment_id, attempt_number)
);

-- 11. Payment Events (idempotent IPN & callback log)
CREATE TABLE IF NOT EXISTS payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  event_key TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL CHECK (source IN ('pesapal_callback', 'pesapal_ipn', 'manual_report', 'staff_verification', 'reconciliation')),
  provider_status TEXT,
  payload_sanitised JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Manual M-Pesa Payment Reports (staff verification required)
CREATE TABLE IF NOT EXISTS manual_payment_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL UNIQUE REFERENCES payments(id) ON DELETE CASCADE,
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  paid_date DATE NOT NULL,
  confirmation_code TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  currency CHAR(3) NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'reported' CHECK (review_status IN ('reported', 'verified', 'rejected')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  review_reason TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (confirmation_code, currency)
);

-- 13. Verified Payment Receipts (issued ONLY when payment is verified)
CREATE TABLE IF NOT EXISTS receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT NOT NULL UNIQUE,
  payment_id UUID NOT NULL UNIQUE REFERENCES payments(id) ON DELETE RESTRICT,
  application_id UUID NOT NULL REFERENCES applications(id) ON DELETE RESTRICT,
  applicant_name TEXT NOT NULL,
  plan_code TEXT NOT NULL,
  instalment_number SMALLINT,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  remaining_balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (remaining_balance_cents >= 0),
  currency CHAR(3) NOT NULL,
  payment_method TEXT NOT NULL,
  confirmation_reference TEXT NOT NULL,
  access_token_hash TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Certificates (supplied/issued by LAN only)
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  holder_name TEXT NOT NULL,
  cohort_label TEXT,
  completion_date DATE,
  signed_by TEXT,
  record_type TEXT NOT NULL DEFAULT 'standard' CHECK (record_type IN ('standard', 'imported')),
  status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'withdrawn')),
  withdrawn_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. Certificate Authorised Sharing (QR / Link privacy controls)
CREATE TABLE IF NOT EXISTS certificate_sharing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id UUID NOT NULL REFERENCES certificates(id) ON DELETE CASCADE,
  share_token TEXT NOT NULL UNIQUE,
  show_holder_name BOOLEAN NOT NULL DEFAULT TRUE,
  show_cohort BOOLEAN NOT NULL DEFAULT FALSE,
  show_completion_date BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);

-- 16. Resource Categories
CREATE TABLE IF NOT EXISTS resource_categories (
  slug TEXT PRIMARY KEY CHECK (slug IN ('recorded-talks', 'sermon-notes', 'reading-lists', 'devotional-guides')),
  label TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

-- 17. Resources (empty until approved LAN materials are published)
CREATE TABLE IF NOT EXISTS resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_slug TEXT NOT NULL REFERENCES resource_categories(slug),
  speaker_or_author TEXT,
  published_date DATE,
  file_type TEXT NOT NULL,
  file_size_bytes BIGINT,
  duration_seconds INTEGER,
  external_url TEXT,
  storage_key TEXT,
  cover_image_url TEXT,
  access_level TEXT NOT NULL DEFAULT 'public' CHECK (access_level IN ('public', 'participant', 'alumni')),
  publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published', 'archived')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resources_public ON resources (publication_status, access_level, category_slug);

-- 18. Email Delivery Logs
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_hash TEXT NOT NULL,
  template_key TEXT NOT NULL,
  related_reference TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'skipped_unconfigured')),
  error_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 19. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_reference TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_reference);
