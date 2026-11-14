/**
 * OncoKB API Client
 * Fetches precision oncology therapy data from OncoKB.
 * Replaces hardcoded 7-gene therapy rules with 700+ genes auto-updated.
 *
 * OncoKB is the FDA-recognized precision oncology knowledge base.
 * API: https://www.oncokb.org/api/v1/
 *
 * Licensing:
 *   - Research/academic: free API key from oncokb.org/account
 *   - Commercial use:    requires commercial license
 *   - Without a key:    returns limited data
 *
 * Set ONCOKB_API_TOKEN in .env.local for full access.
 */

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface OncoKbAnnotation {
  query: {
    hugoSymbol:   string;
    alteration:   string;
    tumorType?:   string;
  };
  geneExist:      boolean;
  variantExist:   boolean;
  oncogenic:      string;        // "Oncogenic", "Likely Oncogenic", "Unknown", "Neutral"
  mutationEffect: string;        // "Gain-of-function", "Loss-of-function", etc.
  highestSensitiveLevel:   string | null;   // "LEVEL_1", "LEVEL_2", etc.
  highestResistanceLevel:  string | null;
  otherSignificantSensitiveLevels: string[];
  otherSignificantResistanceLevels: string[];
  treatments: OncoKbTreatment[];
  clinicalTrials: OncoKbTrial[];
}

export interface OncoKbTreatment {
  level:        string;          // "LEVEL_1", "LEVEL_2", "LEVEL_3A", "LEVEL_3B", "LEVEL_4"
  drugs:        string[];        // Drug names
  fdaApproved:  boolean;
  indication:   string;          // Tumor type/indication
  pmids:        string[];
  abstracts:    string[];
  description:  string;
}

export interface OncoKbTrial {
  nctId:       string;
  title:       string;
  phase:       string;
  recruitingStatus: string;
  drugs:       string[];
}

// Map OncoKB levels to human-readable labels
export const ONCOKB_LEVEL_LABELS: Record<string, string> = {
  'LEVEL_1':  'FDA-Approved (Level 1)',
  'LEVEL_2':  'FDA-Approved (Level 2)',
  'LEVEL_3A': 'Clinical Evidence (Level 3A)',
  'LEVEL_3B': 'Clinical Evidence (Level 3B)',
  'LEVEL_4':  'Biological Evidence (Level 4)',
  'LEVEL_R1': 'FDA-Recognized Resistance (R1)',
  'LEVEL_R2': 'Resistance (R2)',
};

// ─────────────────────────────────────────────────────────────
// Cache
// ─────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const ONCOKB_BASE  = 'https://www.oncokb.org/api/v1';

const annotationCache = new Map<string, { data: OncoKbAnnotation; expires: number }>();

// ─────────────────────────────────────────────────────────────
// HTTP helper
// ─────────────────────────────────────────────────────────────

async function oncokbFetch(url: string, timeoutMs = 10000): Promise<Response> {
  const token = process.env.ONCOKB_API_TOKEN;
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// ─────────────────────────────────────────────────────────────
// Main query functions
// ─────────────────────────────────────────────────────────────

/**
 * Annotate a mutation by gene + protein change.
 * Most powerful query — returns all therapy levels, FDA approvals, trials.
 *
 * @param hugoSymbol  HGNC gene symbol e.g. "BRAF"
 * @param alteration  Protein change e.g. "V600E" or rsID-based e.g. "rs113488022"
 * @param tumorType   Optional tumor type e.g. "Melanoma"
 */
export async function annotateVariant(
  hugoSymbol: string,
  alteration: string,
  tumorType?: string,
): Promise<OncoKbAnnotation | null> {
  const cacheKey = `${hugoSymbol}:${alteration}:${tumorType || ''}`;
  const cached = annotationCache.get(cacheKey);
  if (cached && Date.now() < cached.expires) return cached.data;

  try {
    const tumorParam = tumorType ? `&tumorType=${encodeURIComponent(tumorType)}` : '';
    const url = `${ONCOKB_BASE}/annotate/mutations/byProteinChange?hugoSymbol=${encodeURIComponent(hugoSymbol)}&alteration=${encodeURIComponent(alteration)}${tumorParam}`;

    const res = await oncokbFetch(url);
    if (!res.ok) {
      if (res.status === 404 || res.status === 400) return null;
      console.warn(`[OncoKB] Annotation failed: ${res.status} for ${hugoSymbol} ${alteration}`);
      return null;
    }

    const raw = await res.json();
    const annotation = parseAnnotation(raw, hugoSymbol, alteration, tumorType);
    annotationCache.set(cacheKey, { data: annotation, expires: Date.now() + CACHE_TTL_MS });
    return annotation;

  } catch (err: any) {
    console.warn('[OncoKB] Fetch error:', err.message);
    return null;
  }
}

/**
 * Annotate a copy number alteration (amplification/deletion).
 */
export async function annotateCopyNumber(
  hugoSymbol: string,
  alterationType: 'AMPLIFICATION' | 'DELETION' | 'GAIN' | 'LOSS',
  tumorType?: string,
): Promise<OncoKbAnnotation | null> {
  try {
    const tumorParam = tumorType ? `&tumorType=${encodeURIComponent(tumorType)}` : '';
    const url = `${ONCOKB_BASE}/annotate/copyNumberAlterations?hugoSymbol=${encodeURIComponent(hugoSymbol)}&copyNameAlterationType=${alterationType}${tumorParam}`;

    const res = await oncokbFetch(url);
    if (!res.ok) return null;

    const raw = await res.json();
    return parseAnnotation(raw, hugoSymbol, alterationType, tumorType);
  } catch (err: any) {
    console.warn('[OncoKB] CNV annotation error:', err.message);
    return null;
  }
}

/**
 * Batch annotate multiple mutations at once.
 * More efficient than individual calls.
 */
export async function annotateVariantsBatch(
  mutations: Array<{ hugoSymbol: string; alteration: string; tumorType?: string }>,
): Promise<Map<string, OncoKbAnnotation>> {
  const results = new Map<string, OncoKbAnnotation>();
  if (mutations.length === 0) return results;

  try {
    const body = mutations.map(m => ({
      id: `${m.hugoSymbol}:${m.alteration}`,
      query: {
        hugoSymbol: m.hugoSymbol,
        alteration: m.alteration,
        tumorType:  m.tumorType || '',
      },
    }));

    const res = await oncokbFetch(`${ONCOKB_BASE}/annotate/mutations/byProteinChange`, 15000);

    // Fall back to sequential if batch not available
    if (!res.ok) {
      // Sequential fallback
      for (const m of mutations) {
        const ann = await annotateVariant(m.hugoSymbol, m.alteration, m.tumorType);
        if (ann) results.set(`${m.hugoSymbol}:${m.alteration}`, ann);
        await new Promise(r => setTimeout(r, 100));
      }
      return results;
    }

  } catch {
    // Sequential fallback
    for (const m of mutations) {
      const ann = await annotateVariant(m.hugoSymbol, m.alteration, m.tumorType);
      if (ann) results.set(`${m.hugoSymbol}:${m.alteration}`, ann);
    }
  }

  return results;
}

/**
 * Get all actionable genes from OncoKB.
 * Returns the list of genes with any FDA-approved or guideline therapy.
 */
export async function getActionableGenes(): Promise<string[]> {
  try {
    const res = await oncokbFetch(`${ONCOKB_BASE}/utils/allActionableVariants.txt`);
    if (!res.ok) return [];
    const text = await res.text();
    const genes = new Set<string>();
    for (const line of text.split('\n').slice(1)) {  // skip header
      const gene = line.split('\t')[0]?.trim();
      if (gene) genes.add(gene);
    }
    return Array.from(genes);
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
// Parser
// ─────────────────────────────────────────────────────────────

function parseAnnotation(raw: any, gene: string, alteration: string, tumorType?: string): OncoKbAnnotation {
  const treatments: OncoKbTreatment[] = [];

  if (Array.isArray(raw.treatments)) {
    for (const t of raw.treatments) {
      treatments.push({
        level:       t.level || '',
        drugs:       Array.isArray(t.drugs) ? t.drugs.map((d: any) => d.drugName || d.name || String(d)) : [],
        fdaApproved: ['LEVEL_1', 'LEVEL_2'].includes(t.level || ''),
        indication:  t.levelAssociatedCancerType?.mainType?.name || tumorType || '',
        pmids:       t.pmids || [],
        abstracts:   t.abstracts?.map((a: any) => a.link || a.abstract) || [],
        description: t.approvedIndications || '',
      });
    }
  }

  return {
    query: { hugoSymbol: gene, alteration, tumorType },
    geneExist:    raw.geneExist ?? true,
    variantExist: raw.variantExist ?? false,
    oncogenic:    raw.oncogenic || 'Unknown',
    mutationEffect: raw.mutationEffect?.knownEffect || '',
    highestSensitiveLevel:  raw.highestSensitiveLevel || null,
    highestResistanceLevel: raw.highestResistanceLevel || null,
    otherSignificantSensitiveLevels: raw.otherSignificantSensitiveLevels || [],
    otherSignificantResistanceLevels: raw.otherSignificantResistanceLevels || [],
    treatments,
    clinicalTrials: [],
  };
}

// ─────────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────────

export function isFdaApproved(annotation: OncoKbAnnotation): boolean {
  return ['LEVEL_1', 'LEVEL_2'].includes(annotation.highestSensitiveLevel || '');
}

export function getTopTreatments(annotation: OncoKbAnnotation, maxItems = 5): OncoKbTreatment[] {
  const levelOrder = ['LEVEL_1', 'LEVEL_2', 'LEVEL_3A', 'LEVEL_3B', 'LEVEL_4'];
  return [...annotation.treatments]
    .sort((a, b) => levelOrder.indexOf(a.level) - levelOrder.indexOf(b.level))
    .slice(0, maxItems);
}

export function clearOncoKbCache(): void {
  annotationCache.clear();
}
