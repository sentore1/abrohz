-- Patient Portal Tables
-- Consent management, provider share links, and audit logging.
-- Required for HIPAA-compliant clinical operations.

-- ── Patient Consent Records ─────────────────────────────────
CREATE TABLE IF NOT EXISTS patient_consent (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type  VARCHAR(50) NOT NULL CHECK (
                  consent_type IN ('research_use', 'ehr_sharing', 'third_party',
                                   'genetic_counseling', 'deidentified', 'recontact')
                ),
  granted       BOOLEAN NOT NULL DEFAULT true,
  granted_at    TIMESTAMPTZ,
  revoked_at   TIMESTAMPTZ,
  ip_address   VARCHAR(45),
  version      VARCHAR(20) DEFAULT '1.0',
  notes        TEXT DEFAULT '',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consent_user_type
  ON patient_consent(user_id, consent_type);

-- ── Provider Share Links ────────────────────────────────────
CREATE TABLE IF NOT EXISTS provider_share_links (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_name   VARCHAR(200) NOT NULL,
  provider_email  VARCHAR(255) NOT NULL,
  provider_role   VARCHAR(50) NOT NULL CHECK (
                    provider_role IN ('physician', 'genetic_counselor', 'researcher', 'patient')
                  ),
  report_type     VARCHAR(30) NOT NULL CHECK (
                    report_type IN ('dna', 'rna', 'pharmacogenomic', 'clinical', 'biomarker')
                  ),
  analysis_id     VARCHAR(100) NOT NULL,
  share_token     VARCHAR(64) NOT NULL UNIQUE,
  expires_at      TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  revoked_at      TIMESTAMPTZ,
  access_count    INTEGER DEFAULT 0,
  last_accessed   TIMESTAMPTZ,
  max_accesses    INTEGER
);

CREATE INDEX IF NOT EXISTS idx_share_user
  ON provider_share_links(user_id);
CREATE INDEX IF NOT EXISTS idx_share_token
  ON provider_share_links(share_token);

-- ── Audit Log ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action        VARCHAR(50) NOT NULL CHECK (
                  action IN ('share_created', 'share_accessed', 'share_revoked',
                             'consent_granted', 'consent_revoked',
                             'report_viewed', 'report_downloaded', 'report_exported')
                ),
  resource_type VARCHAR(30) NOT NULL,
  resource_id   VARCHAR(100) NOT NULL,
  actor         VARCHAR(255),
  ip_address    VARCHAR(45),
  user_agent    TEXT,
  timestamp     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  details       JSONB
);

CREATE INDEX IF NOT EXISTS idx_audit_user
  ON audit_log(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action
  ON audit_log(action);

-- ── Row Level Security ──────────────────────────────────────
ALTER TABLE patient_consent ENABLE ROW LEVEL SECURITY;
CREATE POLICY "consent_select_own" ON patient_consent FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "consent_insert_own" ON patient_consent FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "consent_update_own" ON patient_consent FOR UPDATE USING (auth.uid() = user_id);

ALTER TABLE provider_share_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "share_select_own" ON provider_share_links FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "share_insert_own" ON provider_share_links FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "share_update_own" ON provider_share_links FOR UPDATE USING (auth.uid() = user_id);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_select_own" ON audit_log FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "audit_insert_own" ON audit_log FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Service role can access all tables (for server-side operations)
CREATE POLICY "consent_service_role" ON patient_consent USING (auth.role() = 'service_role');
CREATE POLICY "share_service_role" ON provider_share_links USING (auth.role() = 'service_role');
CREATE POLICY "audit_service_role" ON audit_log USING (auth.role() = 'service_role');
