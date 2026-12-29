/**
 * 4DNA → Contabo API Client
 *
 * Drop this file into the existing 4DNA project at:
 * src/lib/variant-client.ts
 *
 * Then in src/app/api/analyze-dna/route.ts, replace the
 * ClinVar/dbSNP verification block with a call to this client.
 *
 * When CONTABO_API_URL is not set, falls back to the original
 * ClinVar/dbSNP API behavior   so nothing breaks locally.
 */

const CONTABO_API_URL = process.env.CONTABO_API_URL || '';
const CONTABO_API_KEY = process.env.CONTABO_API_KEY || '';

export interface VariantLookupInput {
  rsid:        string;
  chromosome:  string;
  position:    number;
  genotype:    string;
  ref_allele?: string;
  alt_allele?: string;
}

export interface VariantResult {
  rsid:                  string;
  gene_symbol?:          string;
  chromosome?:           string;
  position?:             number;
  clinical_significance?: string;
  risk_level?:           'high' | 'medium' | 'low' | 'unknown';
  primary_condition?:    string;
  allele_frequency?:     number;
  drug_response?:        any;
  ai_summary?:           string;
  ai_categories?:        string | string[]; // Can be string (comma-separated) or array from ClickHouse
  data_source?:          string;
  source?:               string;  // 'database' | 'groq_ai' | 'ai_cache' | 'groq_live'
}

export interface AnalyzeResponse {
  results: VariantResult[];
  stats: {
    total_variants:   number;
    found_in_db:      number;
    novel_variants:   number;
    analyzed_by_groq: number;
    elapsed_ms:       number;
    coverage_pct:     number;
  };
}

/**
 * Send variants to Contabo API for analysis.
 * Returns null if Contabo is not configured (falls back to existing behavior).
 */
export async function analyzeWithContabo(
  variants:  VariantLookupInput[],
  clientId?: string
): Promise<AnalyzeResponse | null> {
  // If Contabo API is not configured, return null → use existing ClinVar/dbSNP flow
  if (!CONTABO_API_URL) {
    console.log('[ContaboClient] CONTABO_API_URL not set   using fallback analysis');
    return null;
  }

  if (variants.length === 0) return null;

  try {
    console.log(`[ContaboClient] Sending ${variants.length} variants to Contabo API...`);
    const start = Date.now();

    const response = await fetch(`${CONTABO_API_URL}/api/analyze`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key':    CONTABO_API_KEY,
      },
      body: JSON.stringify({ variants, client_id: clientId }),
      // 5 minute timeout for very large files
      signal: AbortSignal.timeout(300000),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error(`[ContaboClient] API error ${response.status}: ${err}`);
      return null; // Fall back to existing behavior
    }

    const data = await response.json() as AnalyzeResponse;

    console.log(
      `[ContaboClient] Done in ${Date.now() - start}ms   ` +
      `${data.stats.found_in_db} from DB (${data.stats.coverage_pct}% coverage), ` +
      `${data.stats.analyzed_by_groq} from Groq AI`
    );

    return data;

  } catch (err: any) {
    console.error('[ContaboClient] Request failed:', err.message);
    return null; // Fall back gracefully
  }
}

/**
 * Quick batch lookup   just checks the DB, no AI analysis
 * Useful for fast pre-screening
 */
export async function lookupVariantsBatch(rsids: string[]): Promise<{
  found:  VariantResult[];
  novel:  string[];
  stats:  any;
} | null> {
  if (!CONTABO_API_URL || rsids.length === 0) return null;

  try {
    const response = await fetch(`${CONTABO_API_URL}/api/variants/batch`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key':    CONTABO_API_KEY,
      },
      body: JSON.stringify({ rsids }),
    });

    if (!response.ok) return null;
    return await response.json() as { found: VariantResult[]; novel: string[]; stats: any };

  } catch {
    return null;
  }
}

/**
 * Check if Contabo API is available and healthy
 */
export async function checkContaboHealth(): Promise<{
  available:      boolean;
  variants_in_db: number;
  ai_cache_size:  number;
} | null> {
  if (!CONTABO_API_URL) return null;

  try {
    const response = await fetch(`${CONTABO_API_URL}/api/health`, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;
    const data = await response.json() as any;

    return {
      available:      data.status === 'ok',
      variants_in_db: data.capacity?.variants_in_db || 0,
      ai_cache_size:  data.capacity?.ai_cache_size  || 0,
    };
  } catch {
    return null;
  }
}
