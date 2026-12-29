/**
 * RNA Analyses client   talks to local contabo-api (PostgreSQL).
 * Mirrors analyses-client.ts but for RNA expression data.
 *
 * DNA analyses and RNA analyses both live in the contabo-api
 * PostgreSQL instance. Auth/billing still use Supabase.
 */

const CONTABO_API_URL = process.env.CONTABO_API_URL || 'http://127.0.0.1:3002';
const CONTABO_API_KEY = process.env.CONTABO_API_KEY || '4dna-local-dev-key-2026';

const headers = {
  'Content-Type': 'application/json',
  'X-API-Key':    CONTABO_API_KEY,
};

// ── Types ──────────────────────────────────────────────────────
export interface RnaAnalysis {
  id:          string;
  user_id:     string;
  status:      'processing' | 'completed' | 'error';
  results:     any;
  progress:    any;
  created_at:  string;
  updated_at:  string;
}

// ── Create ─────────────────────────────────────────────────────
export async function createRnaAnalysis(
  userId: string,
  initial?: { status?: string; progress?: any }
): Promise<RnaAnalysis | null> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/rna-analyses`, {
      method:  'POST',
      headers,
      body:    JSON.stringify({
        user_id: userId,
        status:  initial?.status  || 'processing',
        progress: initial?.progress || null,
      }),
    });
    if (!res.ok) {
      console.error('[RnaAnalysesClient] Create failed:', await res.text());
      return null;
    }
    return await res.json() as RnaAnalysis;
  } catch (err: any) {
    console.error('[RnaAnalysesClient] Create error:', err.message);
    return null;
  }
}

// ── Get latest for user ────────────────────────────────────────
export async function getLatestRnaAnalysis(userId: string): Promise<RnaAnalysis | null> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/rna-analyses/${userId}`, { headers });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return await res.json() as RnaAnalysis;
  } catch {
    return null;
  }
}

// ── Get progress (lightweight) ─────────────────────────────────
export async function getRnaAnalysisProgress(userId: string, analysisId: string): Promise<{
  id: string; status: string; progress: any; updated_at: string;
} | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const res = await fetch(
      `${CONTABO_API_URL}/api/rna-analyses/${userId}/progress/${analysisId}`,
      {
        headers,
        signal: controller.signal,
        // @ts-ignore - Node.js keepAlive
        keepalive: true,
      }
    );

    clearTimeout(timeout);

    if (!res.ok) {
      console.warn(`[RnaAnalysesClient] Progress query failed: ${res.status}`);
      return null;
    }
    return await res.json();
  } catch (err: any) {
    console.warn(`[RnaAnalysesClient] Progress query error: ${err.message}`);
    return null;
  }
}

// ── Update ─────────────────────────────────────────────────────
export async function updateRnaAnalysis(
  analysisId: string,
  update: { status?: string; results?: any; progress?: any }
): Promise<boolean> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/rna-analyses/${analysisId}`, {
      method:  'PATCH',
      headers,
      body:    JSON.stringify(update),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Delete all for user ────────────────────────────────────────
export async function deleteAllRnaAnalyses(userId: string): Promise<number> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/rna-analyses/user/${userId}`, {
      method:  'DELETE',
      headers,
    });
    if (!res.ok) return 0;
    const data = await res.json();
    return data.deleted || 0;
  } catch {
    return 0;
  }
}
