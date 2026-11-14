/**
 * ClinicalTrials.gov API Client
 * Links therapy matches to open clinical trials.
 *
 * API: https://clinicaltrials.gov/api/v2/
 * Free, no key required. Returns trials from ClinicalTrials.gov.
 */

export interface ClinicalTrial {
  nctId:            string;      // e.g. "NCT04045613"
  title:            string;
  status:           string;      // "RECRUITING" | "ACTIVE_NOT_RECRUITING" | "COMPLETED" | etc.
  phase:            string;      // "PHASE1" | "PHASE2" | "PHASE3" | "PHASE4"
  conditions:       string[];
  interventions:    string[];    // Drug names being studied
  locations:        string[];    // Countries/institutions
  eligibilitySummary: string;
  url:              string;
  biomarker:        string;      // The biomarker/gene that matched this trial
}

export interface TrialSearchResult {
  trials:         ClinicalTrial[];
  totalFound:     number;
  query:          string;
  source:         'clinicaltrials-api';
}

// ─────────────────────────────────────────────────────────────
// Cache
// ─────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CT_BASE      = 'https://clinicaltrials.gov/api/v2';
const trialCache   = new Map<string, { data: TrialSearchResult; expires: number }>();

// ─────────────────────────────────────────────────────────────
// Fetch helper
// ─────────────────────────────────────────────────────────────

async function ctFetch(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal:  controller.signal,
      headers: { 'Accept': 'application/json' },
    });
    clearTimeout(timer);
    return res;
  } catch (err) { clearTimeout(timer); throw err; }
}

// ─────────────────────────────────────────────────────────────
// Main search function
// ─────────────────────────────────────────────────────────────

/**
 * Search ClinicalTrials.gov for trials matching a gene + drug + condition.
 */
export async function searchTrials(
  query: string,
  options: {
    status?:       'RECRUITING' | 'ACTIVE_NOT_RECRUITING' | 'ALL';
    phase?:        string;
    maxResults?:   number;
  } = {},
): Promise<TrialSearchResult> {
  const cacheKey = `${query}:${options.status || 'RECRUITING'}`;
  const cached   = trialCache.get(cacheKey);
  if (cached && Date.now() < cached.expires) return { ...cached.data };

  const empty: TrialSearchResult = {
    trials: [], totalFound: 0, query, source: 'clinicaltrials-api',
  };

  try {
    const params = new URLSearchParams({
      'query.term':    query,
      'filter.overallStatus': options.status || 'RECRUITING',
      'pageSize':      String(options.maxResults || 10),
      'format':        'json',
    });
    if (options.phase) params.set('filter.phase', options.phase);

    const url = `${CT_BASE}/studies?${params.toString()}`;
    const res = await ctFetch(url);
    if (!res.ok) return empty;

    const data = await res.json();
    const studies = data?.studies || [];

    const trials: ClinicalTrial[] = studies.map((s: any) => {
      const proto = s.protocolSection || {};
      const id    = proto.identificationModule || {};
      const stat  = proto.statusModule || {};
      const desc  = proto.descriptionModule || {};
      const design= proto.designModule || {};
      const cond  = proto.conditionsModule || {};
      const arms  = proto.armsInterventionsModule || {};
      const elig  = proto.eligibilityModule || {};
      const contacts = proto.contactsLocationsModule || {};

      const locations: string[] = Array.from(
        new Set(
          (contacts.locations || [])
            .map((l: any) => l.country)
            .filter(Boolean)
        )
      ).slice(0, 5) as string[];

      const interventions: string[] = (arms.interventions || [])
        .filter((i: any) => i.type === 'DRUG' || i.type === 'BIOLOGICAL')
        .map((i: any) => i.name || '')
        .filter(Boolean)
        .slice(0, 5);

      const phases = (design.phases || []).join(', ') || 'N/A';

      return {
        nctId:              id.nctId || '',
        title:              id.briefTitle || '',
        status:             stat.overallStatus || '',
        phase:              phases,
        conditions:         (cond.conditions || []).slice(0, 3),
        interventions,
        locations,
        eligibilitySummary: (elig.eligibilityCriteria || '').substring(0, 300),
        url:                `https://clinicaltrials.gov/study/${id.nctId}`,
        biomarker:          query,
      };
    });

    const result: TrialSearchResult = {
      trials,
      totalFound: data?.totalCount || trials.length,
      query,
      source: 'clinicaltrials-api',
    };

    trialCache.set(cacheKey, { data: result, expires: Date.now() + CACHE_TTL_MS });
    return result;

  } catch (err: any) {
    console.warn(`[ClinicalTrials] Search failed for "${query}":`, err.message);
    return empty;
  }
}

/**
 * Find trials for a specific gene + drug combination (therapy match).
 */
export async function findTrialsForTherapyMatch(
  gene:    string,
  drug:    string,
  status:  'RECRUITING' | 'ALL' = 'RECRUITING',
): Promise<ClinicalTrial[]> {
  // Search by drug name first (most specific)
  const byDrug = await searchTrials(drug, { status, maxResults: 5 });

  // Also search by gene + condition
  const byGene = await searchTrials(`${gene} mutation`, { status, maxResults: 5 });

  // Merge and deduplicate
  const all = [...byDrug.trials, ...byGene.trials];
  const seen = new Set<string>();
  return all
    .filter(t => { if (seen.has(t.nctId)) return false; seen.add(t.nctId); return true; })
    .slice(0, 8);
}

/**
 * Batch find trials for multiple therapy matches.
 */
export async function findTrialsForAllMatches(
  matches: Array<{ gene: string; therapy: string; indication: string }>,
  maxPerMatch = 3,
): Promise<Record<string, ClinicalTrial[]>> {
  const results: Record<string, ClinicalTrial[]> = {};

  for (const match of matches.slice(0, 10)) { // limit to 10 matches
    const key    = `${match.gene}:${match.therapy}`;
    const query  = `${match.therapy} ${match.gene}`;
    const result = await searchTrials(query, { status: 'RECRUITING', maxResults: maxPerMatch });
    results[key] = result.trials;
    await new Promise(r => setTimeout(r, 200)); // rate limit
  }

  return results;
}

export function clearTrialsCache(): void { trialCache.clear(); }
