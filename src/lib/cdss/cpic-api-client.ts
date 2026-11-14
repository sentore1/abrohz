/**
 * CPIC REST API Client
 * Fetches live clinical pharmacogenomics guidelines from the CPIC API.
 * Replaces hardcoded 8-gene/12-drug rules with the full 24-gene/100+ drug dataset.
 *
 * API: https://api.cpicpgx.org/v1/
 * No API key required. Free for commercial and non-commercial use.
 * Data updates when CPIC publishes new guidelines.
 *
 * Cache TTL: 7 days (CPIC guidelines update slowly — quarterly at most)
 */

// ─────────────────────────────────────────────────────────────
// Types (CPIC API response shapes)
// ─────────────────────────────────────────────────────────────

export interface CpicGene {
  symbol:              string;    // e.g. "CYP2D6"
  name:                string;    // e.g. "cytochrome P450 family 2 subfamily D member 6"
  chromosome:          string;    // e.g. "22"
  hgncId:              string;
  ncbiGeneId:          string;
  ensemblGeneId:       string;
  pharmgkbId:          string;
  rxNormId:            string | null;
  cpicGuidelines:      string[];  // Related drug names
  hasPharmacogenomicsGuideline: boolean;
}

export interface CpicDrug {
  drugId:   string;   // PharmGKB drug ID
  name:     string;   // Drug name
  rxNormId: string | null;
  atcCode:  string | null;
}

export interface CpicRecommendationRow {
  id:              number;
  geneSymbol:      string;
  drug:            string;
  drugId:          string;
  activityScore:   string | null;    // "0.0", "1.0", "≥2.0" etc.
  phenotype:       string;           // "Poor Metabolizer", "Normal Metabolizer"
  implications:    string;           // Clinical implication text
  recommendation:  string;           // Dosing recommendation
  classification:  string;           // "Strong", "Moderate", "Optional"
  population:      string | null;
  comments:        string | null;
  guidelineId:     number;
  guidelineName:   string;
  guidelineUrl:    string;
  version:         string;
}

export interface CpicApiData {
  genes:           CpicGene[];
  drugs:           CpicDrug[];
  recommendations: CpicRecommendationRow[];
  fetchedAt:       string;
  source:          'cpic-api' | 'hardcoded-fallback';
}

// ─────────────────────────────────────────────────────────────
// Cache
// ─────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const CPIC_BASE    = 'https://api.cpicpgx.org/v1';

let cachedData: CpicApiData | null = null;
let cacheExpiry = 0;

// ─────────────────────────────────────────────────────────────
// Fetch helpers
// ─────────────────────────────────────────────────────────────

async function fetchJson(url: string, timeoutMs = 15000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// ─────────────────────────────────────────────────────────────
// Main data fetch
// ─────────────────────────────────────────────────────────────

/**
 * Fetch all CPIC data (genes, drugs, recommendations).
 * Returns cached data if fresh, otherwise fetches from CPIC API.
 * Falls back to hardcoded data if API is unavailable.
 */
export async function fetchCpicData(): Promise<CpicApiData> {
  // Return cache if still fresh
  if (cachedData && Date.now() < cacheExpiry) {
    return cachedData;
  }

  try {
    // Fetch genes (24 CPIC genes with guidelines)
    const genesRaw = await fetchJson(`${CPIC_BASE}/gene?hasPharmacogenomicsGuideline=true`);
    const genes: CpicGene[] = Array.isArray(genesRaw)
      ? genesRaw.map((g: any) => ({
          symbol:              g.symbol || g.genesymbol || '',
          name:                g.name || '',
          chromosome:          g.chromosome || '',
          hgncId:              g.hgncId || '',
          ncbiGeneId:          String(g.ncbiGeneId || ''),
          ensemblGeneId:       g.ensemblGeneId || '',
          pharmgkbId:          g.pharmgkbId || '',
          rxNormId:            g.rxNormId || null,
          cpicGuidelines:      g.cpicGuidelines || [],
          hasPharmacogenomicsGuideline: true,
        }))
      : [];

    // Fetch recommendations (all drug-gene pairs)
    const recsRaw = await fetchJson(`${CPIC_BASE}/recommendation`);
    const recommendations: CpicRecommendationRow[] = Array.isArray(recsRaw)
      ? recsRaw.map((r: any) => ({
          id:             r.id || 0,
          geneSymbol:     r.geneSymbol || r.genesymbol || '',
          drug:           r.drug || r.drugname || '',
          drugId:         r.drugId || '',
          activityScore:  r.activityScore || null,
          phenotype:      r.phenotype || r.lookupkey?.Phenotype || '',
          implications:   r.implications || r.drugrecommendation || '',
          recommendation: r.drugrecommendation || r.recommendation || '',
          classification: r.classification || r.recommendationstrength || '',
          population:     r.population || null,
          comments:       r.comments || null,
          guidelineId:    r.guidelineId || 0,
          guidelineName:  r.guidelineName || '',
          guidelineUrl:   r.guidelineUrl || '',
          version:        r.version || '',
        }))
      : [];

    const data: CpicApiData = {
      genes,
      drugs:           [],
      recommendations,
      fetchedAt:       new Date().toISOString(),
      source:          'cpic-api',
    };

    cachedData = data;
    cacheExpiry = Date.now() + CACHE_TTL_MS;

    console.log(`[CPIC API] Loaded ${genes.length} genes, ${recommendations.length} recommendations`);
    return data;

  } catch (err: any) {
    console.warn('[CPIC API] Fetch failed, using hardcoded fallback:', err.message);
    return getHardcodedFallback();
  }
}

// ─────────────────────────────────────────────────────────────
// Phenotype normalizer
// ─────────────────────────────────────────────────────────────

/**
 * Map CPIC phenotype strings to our internal MetabolizerType.
 * CPIC uses varied terminology — this normalizes them.
 */
export function normalizePhenotype(phenotype: string): string {
  const p = phenotype.toLowerCase().trim();
  if (p.includes('ultrarapid') || p.includes('ultra-rapid') || p.includes('ultra rapid')) return 'ultrarapid';
  if (p.includes('rapid')) return 'rapid';
  if (p.includes('poor') || p.includes('no function')) return 'poor';
  if (p.includes('intermediate')) return 'intermediate';
  if (p.includes('normal') || p.includes('extensive')) return 'normal';
  if (p.includes('indeterminate') || p.includes('unknown')) return 'unknown';
  return 'unknown';
}

/**
 * Map CPIC classification strength to our alert level.
 */
export function cpicClassificationToAlertLevel(classification: string): 'info' | 'warning' | 'danger' {
  const c = classification.toLowerCase();
  if (c.includes('strong')) return 'danger';
  if (c.includes('moderate')) return 'warning';
  return 'info';
}

/**
 * Map CPIC recommendation text to dose adjustment type.
 */
export function cpicRecToDoseAdjustment(recommendation: string): 'none' | 'increase' | 'decrease' | 'avoid' | 'alternative' | 'monitor' {
  const r = recommendation.toLowerCase();
  if (r.includes('avoid') || r.includes('do not use') || r.includes('contraindicated')) return 'avoid';
  if (r.includes('alternative') || r.includes('consider alternative') || r.includes('use alternative')) return 'alternative';
  if (r.includes('increase') || r.includes('higher dose')) return 'increase';
  if (r.includes('decrease') || r.includes('reduce') || r.includes('lower dose')) return 'decrease';
  if (r.includes('monitor') || r.includes('titrate')) return 'monitor';
  return 'none';
}

// ─────────────────────────────────────────────────────────────
// Lookup helpers
// ─────────────────────────────────────────────────────────────

/**
 * Get all CPIC recommendations for a specific gene and phenotype.
 */
export async function getCpicRecommendationsForGene(
  geneSymbol: string,
  phenotype: string,
): Promise<CpicRecommendationRow[]> {
  const data = await fetchCpicData();
  const normalPhenotype = normalizePhenotype(phenotype);

  return data.recommendations.filter(r => {
    const rGene = (r.geneSymbol || '').toUpperCase();
    const rPhenotype = normalizePhenotype(r.phenotype);
    return rGene === geneSymbol.toUpperCase() && rPhenotype === normalPhenotype;
  });
}

/**
 * Get all genes covered by CPIC guidelines.
 */
export async function getCpicGenes(): Promise<string[]> {
  const data = await fetchCpicData();
  return data.genes.map(g => g.symbol);
}

/**
 * Force refresh the CPIC cache.
 */
export function invalidateCpicCache(): void {
  cachedData = null;
  cacheExpiry = 0;
}

// ─────────────────────────────────────────────────────────────
// Hardcoded fallback (original data, used when API unavailable)
// ─────────────────────────────────────────────────────────────

function getHardcodedFallback(): CpicApiData {
  return {
    genes: [
      { symbol: 'CYP2D6', name: 'CYP2D6', chromosome: '22', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['codeine', 'tramadol'], hasPharmacogenomicsGuideline: true },
      { symbol: 'CYP2C19', name: 'CYP2C19', chromosome: '10', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['clopidogrel'], hasPharmacogenomicsGuideline: true },
      { symbol: 'CYP2C9', name: 'CYP2C9', chromosome: '10', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['warfarin'], hasPharmacogenomicsGuideline: true },
      { symbol: 'DPYD', name: 'DPYD', chromosome: '1', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['fluorouracil', 'capecitabine'], hasPharmacogenomicsGuideline: true },
      { symbol: 'TPMT', name: 'TPMT', chromosome: '6', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['azathioprine', 'mercaptopurine'], hasPharmacogenomicsGuideline: true },
      { symbol: 'SLCO1B1', name: 'SLCO1B1', chromosome: '12', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['simvastatin'], hasPharmacogenomicsGuideline: true },
      { symbol: 'UGT1A1', name: 'UGT1A1', chromosome: '2', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['irinotecan'], hasPharmacogenomicsGuideline: true },
      { symbol: 'CYP3A5', name: 'CYP3A5', chromosome: '7', hgncId: '', ncbiGeneId: '', ensemblGeneId: '', pharmgkbId: '', rxNormId: null, cpicGuidelines: ['tacrolimus'], hasPharmacogenomicsGuideline: true },
    ],
    drugs: [],
    recommendations: [],
    fetchedAt: new Date().toISOString(),
    source: 'hardcoded-fallback',
  };
}
