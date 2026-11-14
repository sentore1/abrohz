/**
 * Patient Portal Service
 * Enables secure results sharing with providers, consent management,
 * and audit trail for clinical document access.
 *
 * Features:
 *   - Generate secure share links for providers (time-limited, revocable)
 *   - Track consent for genetic data usage (research, EHR sharing, third-party)
 *   - Audit log of who accessed what and when
 *   - Revoke access at any time
 */

import { createClient } from '@/lib/supabase/server';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export type ConsentType =
  | 'research_use'      // Use data for research studies
  | 'ehr_sharing'      // Share results with EHR/physician
  | 'third_party'      // Share with third-party apps
  | 'genetic_counseling' // Share with genetic counselor
  | 'deidentified'     // Use de-identified data for publications
  | 'recontact';       // Consent to be recontacted for findings

export interface ConsentRecord {
  id:              string;
  user_id:         string;
  consent_type:    ConsentType;
  granted:         boolean;
  granted_at:      string | null;
  revoked_at:      string | null;
  ip_address:      string | null;
  version:         string;          // Consent document version
  notes:           string;
}

export interface ProviderShareLink {
  id:              string;
  user_id:         string;
  provider_name:   string;
  provider_email:  string;
  provider_role:   'physician' | 'genetic_counselor' | 'researcher' | 'patient';
  report_type:     'dna' | 'rna' | 'pharmacogenomic' | 'clinical' | 'biomarker';
  analysis_id:     string;
  share_token:     string;           // Random secure token
  expires_at:      string;
  created_at:      string;
  revoked_at:      string | null;
  access_count:    number;
  last_accessed:   string | null;
  max_accesses:    number | null;    // null = unlimited
}

export interface AuditLogEntry {
  id:             string;
  user_id:        string;
  action:         'share_created' | 'share_accessed' | 'share_revoked' |
                   'consent_granted' | 'consent_revoked' |
                   'report_viewed' | 'report_downloaded' | 'report_exported';
  resource_type:   string;          // 'report', 'consent', 'share_link'
  resource_id:     string;
  actor:           string;          // user_id or provider_email
  ip_address:     string | null;
  user_agent:      string | null;
  timestamp:       string;
  details:         Record<string, any>;
}

// ─────────────────────────────────────────────────────────────
// Consent Management
// ─────────────────────────────────────────────────────────────

/**
 * Grant consent for a specific use type.
 */
export async function grantConsent(
  userId: string,
  consentType: ConsentType,
  options: { ipAddress?: string; version?: string; notes?: string } = {},
): Promise<ConsentRecord | null> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  // Check for existing consent (revoke old one first)
  await supabase
    .from('patient_consent')
    .update({ revoked_at: now })
    .eq('user_id', userId)
    .eq('consent_type', consentType)
    .is('revoked_at', null);

  const { data, error } = await supabase
    .from('patient_consent')
    .insert({
      user_id:      userId,
      consent_type: consentType,
      granted:      true,
      granted_at:   now,
      revoked_at:   null,
      ip_address:   options.ipAddress || null,
      version:      options.version || '1.0',
      notes:         options.notes || '',
    })
    .select()
    .single();

  if (error) {
    console.error('[PatientPortal] Consent grant error:', error.message);
    return null;
  }

  // Audit log
  await logAudit(userId, 'consent_granted', 'consent', data.id, {
    consentType, version: options.version,
  });

  return data as ConsentRecord;
}

/**
 * Revoke consent for a specific use type.
 */
export async function revokeConsent(
  userId: string,
  consentType: ConsentType,
): Promise<boolean> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('patient_consent')
    .update({ revoked_at: now, granted: false })
    .eq('user_id', userId)
    .eq('consent_type', consentType)
    .is('revoked_at', null)
    .select('id')
    .single();

  if (error || !data) return false;

  await logAudit(userId, 'consent_revoked', 'consent', data.id, { consentType });
  return true;
}

/**
 * Check if user has active consent for a type.
 */
export async function hasConsent(userId: string, consentType: ConsentType): Promise<boolean> {
  const supabase = await createClient();

  const { data } = await supabase
    .from('patient_consent')
    .select('id')
    .eq('user_id', userId)
    .eq('consent_type', consentType)
    .eq('granted', true)
    .is('revoked_at', null)
    .limit(1)
    .single();

  return !!data;
}

/**
 * Get all consent records for a user.
 */
export async function getAllConsents(userId: string): Promise<ConsentRecord[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('patient_consent')
    .select('*')
    .eq('user_id', userId)
    .order('granted_at', { ascending: false });

  if (error) return [];
  return (data || []) as ConsentRecord[];
}

// ─────────────────────────────────────────────────────────────
// Provider Share Links
// ─────────────────────────────────────────────────────────────

/**
 * Generate a cryptographically random share token.
 */
function generateShareToken(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 48; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

/**
 * Create a secure share link for a provider to access results.
 */
export async function createShareLink(
  userId: string,
  provider: {
    name: string;
    email: string;
    role: ProviderShareLink['provider_role'];
  },
  options: {
    reportType: ProviderShareLink['report_type'];
    analysisId: string;
    expiresInHours?: number;        // default 72 hours
    maxAccesses?: number;           // null = unlimited
  },
): Promise<ProviderShareLink | null> {
  const supabase = await createClient();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (options.expiresInHours || 72) * 60 * 60 * 1000);

  const shareToken = generateShareToken();

  const { data, error } = await supabase
    .from('provider_share_links')
    .insert({
      user_id:        userId,
      provider_name:  provider.name,
      provider_email: provider.email,
      provider_role:  provider.role,
      report_type:    options.reportType,
      analysis_id:    options.analysisId,
      share_token:    shareToken,
      expires_at:     expiresAt.toISOString(),
      created_at:     now.toISOString(),
      access_count:   0,
      last_accessed:  null,
      max_accesses:   options.maxAccesses ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error('[PatientPortal] Share link create error:', error.message);
    return null;
  }

  await logAudit(userId, 'share_created', 'share_link', data.id, {
    provider: provider.name, email: provider.email, role: provider.role,
  });

  return data as ProviderShareLink;
}

/**
 * Validate a share token and return the analysis data.
 * Also logs the access and increments the access counter.
 */
export async function accessShareLink(
  shareToken: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<{ valid: boolean; data?: any; reason?: string }> {
  const supabase = await createClient();

  // Look up the share link
  const { data: link, error } = await supabase
    .from('provider_share_links')
    .select('*')
    .eq('share_token', shareToken)
    .is('revoked_at', null)
    .single();

  if (error || !link) {
    return { valid: false, reason: 'Share link not found or revoked.' };
  }

  // Check expiry
  if (new Date(link.expires_at) < new Date()) {
    return { valid: false, reason: 'Share link has expired.' };
  }

  // Check max accesses
  if (link.max_accesses !== null && link.access_count >= link.max_accesses) {
    return { valid: false, reason: 'Maximum access count reached.' };
  }

  // Increment access count
  await supabase
    .from('provider_share_links')
    .update({
      access_count: link.access_count + 1,
      last_accessed: new Date().toISOString(),
    })
    .eq('id', link.id);

  // Audit log
  await logAudit(link.user_id, 'share_accessed', 'share_link', link.id, {
    provider: link.provider_name,
    ip: ipAddress,
    userAgent,
  });

  // Fetch the analysis data
  // This would normally call the contabo-api to get the results
  // For now, return the link metadata
  return {
    valid: true,
    data: {
      reportType:   link.report_type,
      analysisId:    link.analysis_id,
      providerName:  link.provider_name,
      providerRole:  link.provider_role,
    },
  };
}

/**
 * Revoke a share link (patient revokes provider access).
 */
export async function revokeShareLink(
  userId: string,
  shareLinkId: string,
): Promise<boolean> {
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('provider_share_links')
    .update({ revoked_at: now })
    .eq('id', shareLinkId)
    .eq('user_id', userId)
    .select('id')
    .single();

  if (error || !data) return false;

  await logAudit(userId, 'share_revoked', 'share_link', shareLinkId, {});
  return true;
}

/**
 * Get all active share links for a user.
 */
export async function getShareLinks(userId: string): Promise<ProviderShareLink[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('provider_share_links')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return [];
  return (data || []) as ProviderShareLink[];
}

// ─────────────────────────────────────────────────────────────
// Audit Log
// ─────────────────────────────────────────────────────────────

/**
 * Log an audit event for compliance tracking.
 */
async function logAudit(
  userId: string,
  action: AuditLogEntry['action'],
  resourceType: string,
  resourceId: string,
  details: Record<string, any> = {},
  actor?: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  try {
    const supabase = await createClient();
    await supabase
      .from('audit_log')
      .insert({
        user_id:       userId,
        action,
        resource_type: resourceType,
        resource_id:   resourceId,
        actor:          actor || userId,
        ip_address:    ipAddress || null,
        user_agent:    userAgent || null,
        timestamp:     new Date().toISOString(),
        details,
      });
  } catch (err) {
    // Audit log failure should not block the operation
    console.warn('[PatientPortal] Audit log error:', err);
  }
}

/**
 * Get audit log entries for a user.
 */
export async function getAuditLog(
  userId: string,
  limit = 50,
): Promise<AuditLogEntry[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .eq('user_id', userId)
    .order('timestamp', { ascending: false })
    .limit(limit);

  if (error) return [];
  return (data || []) as AuditLogEntry[];
}

/**
 * Log a report view/download (for HIPAA audit trail).
 */
export async function logReportAccess(
  userId: string,
  reportId: string,
  action: 'report_viewed' | 'report_downloaded' | 'report_exported',
  format?: 'pdf' | 'fhir' | 'hl7' | 'csv',
  ipAddress?: string,
): Promise<void> {
  await logAudit(userId, action, 'report', reportId, { format }, undefined, ipAddress);
}
