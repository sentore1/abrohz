/**
 * ClinVar Integration with Caching
 * Validates genetic variants against NCBI ClinVar database
 * Provides clinical significance and disease associations
 */

import { createClient } from "@/lib/supabase/server";

// ─────────────────────────────────────────────────────────────
// Retry helper with exponential backoff
// ─────────────────────────────────────────────────────────────

async function fetchWithRetry(
  url: string,
  maxRetries = 3,
  baseDelayMs = 1000,
): Promise<Response> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000), // 10 second timeout
      });

      // Rate limited — wait and retry
      if (res.status === 429) {
        const retryAfter = parseInt(res.headers.get('Retry-After') || '1') * 1000;
        const delay = Math.max(retryAfter, baseDelayMs * Math.pow(2, attempt));
        console.warn(`[ClinVar] Rate limited (429). Waiting ${delay}ms before retry ${attempt + 1}/${maxRetries}`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }

      // Server error — retry with backoff
      if (res.status >= 500) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        console.warn(`[ClinVar] Server error ${res.status}. Retrying in ${delay}ms (${attempt + 1}/${maxRetries})`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }

      return res;
    } catch (err: any) {
      lastError = err;
      if (attempt < maxRetries - 1) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        console.warn(`[ClinVar] Network error: ${err.message}. Retrying in ${delay}ms (${attempt + 1}/${maxRetries})`);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw lastError || new Error('Max retries exceeded');
}

export interface ClinVarResult {
  rsid: string;
  clinicalSignificance: string;
  reviewStatus: string;
  conditions: string[];
  lastEvaluated: string;
  germlineClassification: string;
  variationId: string;
  verified: boolean;
  error?: string;
}

/**
 * Query ClinVar for a single variant with caching
 */
export async function queryClinVar(rsid: string, useCache: boolean = true): Promise<ClinVarResult | null> {
  try {
    // Check cache first
    if (useCache) {
      const supabase = await createClient();
      const { data: cached } = await supabase
        .from('variant_cache')
        .select('clinvar_data')
        .eq('rsid', rsid)
        .gt('expires_at', new Date().toISOString())
        .single();
      
      if (cached?.clinvar_data) {
        console.log(`[ClinVar] ✓ ${rsid}: Found in cache`);
        return cached.clinvar_data as ClinVarResult;
      }
    }
    
    console.log(`[ClinVar] Querying ${rsid}...`);
    
    // Step 1: Search for variant in ClinVar
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=clinvar&term=${rsid}[Variant Name]&retmode=json&retmax=1`;
    
    const searchResponse = await fetchWithRetry(searchUrl);
    
    const searchData = await searchResponse.json();
    const ids = searchData.esearchresult?.idlist || [];
    
    if (ids.length === 0) {
      console.log(`[ClinVar] ${rsid} not found in database`);
      // Cache negative result to avoid repeated queries
      if (useCache) {
        try {
          const supabase = await createClient();
          await supabase.from('variant_cache').upsert({
            rsid,
            clinvar_data: null,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          });
        } catch (e) {
          // Ignore cache errors
        }
      }
      return null;
    }
    
    const clinvarId = ids[0];
    console.log(`[ClinVar] Found ${rsid} with ID: ${clinvarId}`);
    
    // Step 2: Get detailed information
    const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=clinvar&id=${clinvarId}&retmode=json`;
    
    const summaryResponse = await fetchWithRetry(summaryUrl);
    
    const summaryData = await summaryResponse.json();
    const result = summaryData.result?.[clinvarId];
    
    if (!result) {
      console.error(`[ClinVar] No result data for ${rsid}`);
      return null;
    }
    
    // Extract clinical significance
    const clinicalSignificance = 
      result.clinical_significance?.description || 
      result.clinicalsignificance || 
      'Unknown';
    
    // Extract review status
    const reviewStatus = 
      result.review_status || 
      result.reviewstatus || 
      'No assertion provided';
    
    // Extract conditions/traits
    const conditions: string[] = [];
    if (result.trait_set) {
      result.trait_set.forEach((traitSet: any) => {
        if (traitSet.trait_name) {
          conditions.push(traitSet.trait_name);
        }
      });
    }
    
    // Extract germline classification
    const germlineClassification = 
      result.germline_classification?.description || 
      clinicalSignificance;
    
    // Extract last evaluated date
    const lastEvaluated = 
      result.last_evaluated || 
      result.date_last_evaluated || 
      'Unknown';
    
    const clinvarResult: ClinVarResult = {
      rsid,
      clinicalSignificance,
      reviewStatus,
      conditions,
      lastEvaluated,
      germlineClassification,
      variationId: result.variation_set?.[0]?.variation_id || clinvarId,
      verified: true
    };
    
    // Cache the result
    if (useCache) {
      try {
        const supabase = await createClient();
        await supabase.from('variant_cache').upsert({
          rsid,
          clinvar_data: clinvarResult,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        });
      } catch (e) {
        // Ignore cache errors
        console.error(`[ClinVar] Cache error for ${rsid}:`, e);
      }
    }
    
    console.log(`[ClinVar] ✓ ${rsid}: ${clinicalSignificance}`);
    return clinvarResult;
    
  } catch (error) {
    console.error(`[ClinVar] Error querying ${rsid}:`, error);
    return {
      rsid,
      clinicalSignificance: 'Error',
      reviewStatus: 'Error',
      conditions: [],
      lastEvaluated: 'Unknown',
      germlineClassification: 'Error',
      variationId: '',
      verified: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Query ClinVar for multiple variants with PARALLEL processing and rate limiting
 */
export async function queryClinVarBatch(
  rsids: string[],
  onProgress?: (current: number, total: number) => void
): Promise<Map<string, ClinVarResult>> {
  const results = new Map<string, ClinVarResult>();
  
  console.log(`[ClinVar] Starting batch query for ${rsids.length} variants`);
  
  // OPTIMIZED: Process 3 variants in parallel
  const PARALLEL_REQUESTS = 3;
  const DELAY_BETWEEN_BATCHES = 600; // 600ms for 3 requests = ~2 requests/second (safe)
  
  for (let i = 0; i < rsids.length; i += PARALLEL_REQUESTS) {
    const batch = rsids.slice(i, i + PARALLEL_REQUESTS);
    
    // Query all variants in this batch in parallel
    const batchResults = await Promise.all(
      batch.map(rsid => queryClinVar(rsid))
    );
    
    // Store results
    batchResults.forEach((result, index) => {
      if (result) {
        results.set(batch[index], result);
      }
    });
    
    // Report progress
    if (onProgress) {
      onProgress(Math.min(i + PARALLEL_REQUESTS, rsids.length), rsids.length);
    }
    
    // Rate limiting between batches (not between individual requests)
    if (i + PARALLEL_REQUESTS < rsids.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES));
    }
  }
  
  console.log(`[ClinVar] Batch complete: ${results.size}/${rsids.length} variants found`);
  return results;
}

/**
 * Get risk level from clinical significance
 */
export function getRiskLevel(clinicalSignificance: string): 'high' | 'medium' | 'low' | 'unknown' {
  const sig = clinicalSignificance.toLowerCase();
  
  if (sig.includes('pathogenic') && !sig.includes('likely')) {
    return 'high';
  }
  if (sig.includes('likely pathogenic')) {
    return 'medium';
  }
  if (sig.includes('uncertain') || sig.includes('conflicting')) {
    return 'unknown';
  }
  return 'low';
}

/**
 * Check if variant requires genetic counselor referral
 */
export function requiresCounseling(result: ClinVarResult): boolean {
  const sig = result.clinicalSignificance.toLowerCase();
  return (
    sig.includes('pathogenic') ||
    sig.includes('risk factor') ||
    result.conditions.some(c => 
      c.toLowerCase().includes('cancer') ||
      c.toLowerCase().includes('cardiomyopathy') ||
      c.toLowerCase().includes('syndrome')
    )
  );
}
