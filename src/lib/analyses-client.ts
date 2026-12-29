/**
 * DNA Analyses client   talks to local contabo-api instead of Supabase.
 * Keeps large result sets (200KB-5MB per user) off the Supabase free tier.
 *
 * Auth/billing still use Supabase   only dna_analyses moves here.
 */

const CONTABO_API_URL = process.env.CONTABO_API_URL || 'http://127.0.0.1:3002';
const CONTABO_API_KEY = process.env.CONTABO_API_KEY || '4dna-local-dev-key-2026';

const headers = {
  'Content-Type': 'application/json',
  'X-API-Key':    CONTABO_API_KEY,
};

// ── Types ──────────────────────────────────────────────────────
export interface DnaAnalysis {
  id:         string;
  user_id:    string;
  status:     'processing' | 'completed' | 'error';
  results:    any;
  created_at: string;
  updated_at: string;
}

// ── Create ─────────────────────────────────────────────────────
export async function createAnalysis(userId: string, initialResults?: any): Promise<DnaAnalysis | null> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/analyses`, {
      method:  'POST',
      headers,
      body:    JSON.stringify({ user_id: userId, results: initialResults }),
    });
    if (!res.ok) {
      console.error('[AnalysesClient] Create failed:', await res.text());
      return null;
    }
    return await res.json() as DnaAnalysis;
  } catch (err: any) {
    console.error('[AnalysesClient] Create error:', err.message);
    return null;
  }
}

// ── Get latest for user ────────────────────────────────────────
export async function getLatestAnalysis(userId: string): Promise<DnaAnalysis | null> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/analyses/${userId}`, { headers });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return await res.json() as DnaAnalysis;
  } catch {
    return null;
  }
}

// ── Get progress (lightweight) ─────────────────────────────────
export async function getAnalysisProgress(userId: string, analysisId: string): Promise<{
  id: string; status: string; progress: any; updated_at: string;
} | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000); // 20 second timeout
    
    const res = await fetch(
      `${CONTABO_API_URL}/api/analyses/${userId}/progress/${analysisId}`,
      { 
        headers,
        signal: controller.signal,
        // @ts-ignore - Node.js keepAlive
        keepalive: true,
      }
    );
    
    clearTimeout(timeout);
    
    if (!res.ok) {
      console.warn(`[AnalysesClient] Progress query failed: ${res.status}`);
      return null;
    }
    return await res.json();
  } catch (err: any) {
    console.warn(`[AnalysesClient] Progress query error: ${err.message}`);
    return null;
  }
}

// ── Update ─────────────────────────────────────────────────────
export async function updateAnalysis(
  analysisId: string,
  update: { status?: string; results?: any }
): Promise<boolean> {
  try {
    const res = await fetch(`${CONTABO_API_URL}/api/analyses/${analysisId}`, {
      method:  'PATCH',
      headers,
      body:    JSON.stringify(update),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ── Get all analyses for user (for longitudinal diff) ─────────
export async function getAllAnalyses(userId: string, limit = 20): Promise<DnaAnalysis[]> {
  try {
    const res = await fetch(
      `${CONTABO_API_URL}/api/analyses/${userId}?limit=${limit}&all=true`,
      { headers }
    );
    if (!res.ok) return [];
    const data = await res.json();
    // API may return array or single object   normalise to array
    return Array.isArray(data) ? data : [data];
  } catch {
    return [];
  }
}
