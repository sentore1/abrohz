/**
 * Live PharmGKB API Client
 * Queries the PharmGKB REST API for real-time drug-gene interaction data.
 *
 * Unlike the offline TSV loader (contabo-api/src/scripts/load-pharmgkb.ts),
 * this client makes live API calls to PharmGKB for the most current data.
 *
 * API docs: https://api.pharmgkb.org/v1/
 * No API key required for basic queries (rate-limited).
 */

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface PharmGkbVariant {
  id:           string;       // PharmGKB variant ID (PA...)
  rsid:         string;       // dbSNP rsID
  gene:         string;       // Gene symbol
  allele:       string;       // Allele/variant name
  variantType: string;       // SNP, CNV, haplotype, etc.
  significance?: string;      // Functional significance
}

export interface PharmGkbDrugAssociation {
  variant:    PharmGkbVariant;
  drug:       string;
  drugId:     string;        // PharmGKB drug ID (PA...)
  association: string;       // e.g. "Toxicity/ADR", "Efficacy", "Dose", "Metabolism/PK"
  significance: string;      // e.g. "Affects response", "Altered activity"
  evidenceLevel: '1A' | '1B' | '2A' | '2B' | '3' | '4' | 'no association';
  pmids:      string[];      // PubMed IDs
  notes:      string;
}

export interface PharmGkbResult {
  variant:        PharmGkbVariant | null;
  associations:   PharmGkbDrugAssociation[];
  total:          number;
  source:         'pharmgkb-api';
  queriedAt:      string;
  cached:         boolean;
}

// ─────────────────────────────────────────────────────────────
// Configuration
// ─────────────────────────────────────────────────────────────

const PHARMGKB_BASE = 'https://api.pharmgkb.org/v1';
const CACHE_TTL_MS  = 7 * 24 * 60 * 60 * 1000; // 7 days

// In-memory cache (for same-server reuse)
const variantCache = new Map<string, { data: PharmGkbResult; expires: number }>();

// ─────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    clearTimeout(timeout);
    return res;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

function getCached(key: string): PharmGkbResult | null {
  const entry = variantCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    variantCache.delete(key);
    return null;
  }
  return { ...entry.data, cached: true };
}

function setCache(key: string, data: PharmGkbResult): void {
  variantCache.set(key, { data, expires: Date.now() + CACHE_TTL_MS });
}

// ─────────────────────────────────────────────────────────────
// Main API functions
// ─────────────────────────────────────────────────────────────

/**
 * Query PharmGKB for a variant by rsID.
 * Returns drug associations, significance, and evidence levels.
 */
export async function queryPharmGkbVariant(rsid: string): Promise<PharmGkbResult> {
  const rsidClean = rsid.toLowerCase().startsWith('rs')
    ? rsid
    : `rs${rsid.replace(/\D/g, '')}`;

  // Check cache
  const cached = getCached(rsidClean);
  if (cached) return cached;

  const empty: PharmGkbResult = {
    variant: null,
    associations: [],
    total: 0,
    source: 'pharmgkb-api',
    queriedAt: new Date().toISOString(),
    cached: false,
  };

  try {
    // Search PharmGKB by rsID
    const searchUrl = `${PHARMGKB_BASE}/data/variant/${encodeURIComponent(rsidClean)}`;
    const searchRes = await fetchWithTimeout(searchUrl);

    if (!searchRes.ok) {
      // Not found in PharmGKB   cache negative result
      setCache(rsidClean, empty);
      return empty;
    }

    const searchData = await searchRes.json();

    // Parse variant info
    const variant: PharmGkbVariant = {
      id:           searchData.id || '',
      rsid:         rsidClean,
      gene:         searchData.gene?.symbol || '',
      allele:       searchData.allele || '',
      variantType:  searchData.variantType || 'SNP',
      significance: searchData.significance?.name,
    };

    // Fetch drug associations for this variant
    const assocUrl = `${PHARMGKB_BASE}/data/clinicalAnnotation/${variant.id}`;
    const associations: PharmGkbDrugAssociation[] = [];

    try {
      const assocRes = await fetchWithTimeout(
        `${PHARMGKB_BASE}/data/variant/${variant.id}/drugAssociations`
      );

      if (assocRes.ok) {
        const assocData = await assocRes.json();
        const assocList = Array.isArray(assocData) ? assocData : (assocData.data || []);

        for (const a of assocList) {
          associations.push({
            variant: {
              ...variant,
              allele: a.variant?.allele || variant.allele,
            },
            drug:       a.drug?.name || a.drug || '',
            drugId:     a.drug?.id || '',
            association: a.association || a.type || '',
            significance: a.significance || '',
            evidenceLevel: a.evidenceLevel || '4',
            pmids:      Array.isArray(a.pmids) ? a.pmids.map(String) : [],
            notes:      a.notes || '',
          });
        }
      }
    } catch {
      // Drug association fetch failed   return variant without associations
    }

    const result: PharmGkbResult = {
      variant,
      associations,
      total: associations.length,
      source: 'pharmgkb-api',
      queriedAt: new Date().toISOString(),
      cached: false,
    };

    setCache(rsidClean, result);
    return result;

  } catch (err: any) {
    console.warn(`[PharmGKB] Query failed for ${rsidClean}:`, err.message);
    return empty;
  }
}

/**
 * Batch query multiple rsIDs against PharmGKB.
 * Processes in parallel with rate limiting.
 */
export async function queryPharmGkbBatch(
  rsids: string[],
  batchSize = 5,
): Promise<Map<string, PharmGkbResult>> {
  const results = new Map<string, PharmGkbResult>();

  // Process in batches to respect rate limits
  for (let i = 0; i < rsids.length; i += batchSize) {
    const batch = rsids.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async rsid => {
        const result = await queryPharmGkbVariant(rsid);
        return [rsid, result] as const;
      })
    );
    for (const [rsid, result] of batchResults) {
      results.set(rsid, result);
    }
    // Brief delay between batches
    if (i + batchSize < rsids.length) {
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  return results;
}

/**
 * Query PharmGKB for drug-specific guidelines.
 */
export async function queryPharmGkbDrugGuideline(drugName: string): Promise<any> {
  try {
    const res = await fetchWithTimeout(
      `${PHARMGKB_BASE}/data/drug/${encodeURIComponent(drugName)}`
    );

    if (!res.ok) return null;
    const data = await res.json();
    return data;
  } catch (err: any) {
    console.warn(`[PharmGKB] Drug query failed for ${drugName}:`, err.message);
    return null;
  }
}

/**
 * Clear the in-memory cache.
 */
export function clearPharmGkbCache(): void {
  variantCache.clear();
}

/**
 * Get cache statistics.
 */
export function getPharmGkbCacheStats(): { entries: number; hitRate: number } {
  return {
    entries: variantCache.size,
    hitRate: 0, // Would need hit/miss counters
  };
}
