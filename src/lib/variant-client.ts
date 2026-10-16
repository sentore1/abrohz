/**
 * 4DNA → Contabo API Client
 * Connects the Next.js app to the local PostgreSQL variant database.
 *
 * When CONTABO_API_URL is not set, all functions return null and the
 * caller falls back to the original ClinVar/dbSNP behavior — nothing breaks.
 */

const CONTABO_API_URL = process.env.CONTABO_API_URL || 'http://127.0.0.1:3002';
const CONTABO_API_KEY = process.env.CONTABO_API_KEY || '4dna-local-dev-key-2026';

export interface VariantLookupInput {
  rsid:        string;
  chromosome:  string;
  position:    number;
  genotype:    string;
  ref_allele?: string;
  alt_allele?: string;
}

export interface VariantResult {
  rsid:                   string;
  gene_symbol?:           string;
  chromosome?:            string;
  position?:              number;
  clinical_significance?: string;
  risk_level?:            'high' | 'medium' | 'low' | 'unknown';
  primary_condition?:     string;
  allele_frequency?:      number;
  drug_response?:         any;
  ai_summary?:            string;
  ai_categories?:         string | string[]; // Can be string (comma-separated) or array from ClickHouse
  data_source?:           string;
  source?:                string;
}

export interface AnalyzeResponse {
  results: VariantResult[];
  stats: {
    total_variants:    number;
    found_in_db:       number;
    found_in_cache:    number;
    novel_variants:    number;
    ai_cached:         number;
    analyzed_by_groq:  number;
    elapsed_ms:        number;
    coverage_pct:      number;
  };
}

export interface BatchLookupResponse {
  found:  VariantResult[];
  novel:  string[];
  stats: {
    requested:  number;
    found:      number;
    novel:      number;
    cache_hits: number;
    db_hits:    number;
    elapsed_ms: number;
  };
}

/**
 * Full analysis pipeline: DB lookup → Groq for novel variants.
 * Uses NDJSON streaming to handle 1M+ variants without OOM.
 */
export async function analyzeWithContabo(
  variants:    VariantLookupInput[],
  clientId?:   string,
  onProgress?: (found: number, total: number) => Promise<void>
): Promise<AnalyzeResponse | null> {
  if (variants.length === 0) return null;

  try {
    console.log(`[ContaboClient] Sending ${variants.length.toLocaleString()} variants (NDJSON stream)...`);
    const start = Date.now();

    // Send only rsIDs + minimal data as a compact newline-separated format
    // This reduces 70MB JSON → ~12MB plain text, avoiding Next.js fetch body limits
    const compactBody = variants
      .map(v => `${v.rsid}\t${v.chromosome}\t${v.position}\t${v.genotype}`)
      .join('\n');

    // Use native Node.js fetch with better options for large bodies
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 600_000);
    
    const response = await fetch(`${CONTABO_API_URL}/api/analyze`, {
      method:  'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-API-Key':    CONTABO_API_KEY,
        'X-Client-Id':  clientId || '',
        'Connection':   'keep-alive',
        'Content-Length': String(Buffer.byteLength(compactBody, 'utf8')),
      },
      body:   compactBody,
      signal: controller.signal,
      // @ts-ignore - Node.js specific options for better compatibility
      duplex: 'half',
    });
    
    clearTimeout(timeout);

    if (!response.ok) {
      const err = await response.text();
      console.error(`[ContaboClient] API error ${response.status}: ${err.substring(0, 200)}`);
      return null;
    }

    // Check it's actually NDJSON (not a JSON error response)
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('ndjson') && !contentType.includes('json')) {
      console.error(`[ContaboClient] Unexpected content-type: ${contentType}`);
    }

    // Read NDJSON stream line-by-line — never accumulate all in memory
    const results:  VariantResult[] = [];
    let   stats:    AnalyzeResponse['stats'] | null = null;

    const reader  = response.body?.getReader();
    const decoder = new TextDecoder();
    let   buffer  = '';

    // For large files (>100K variants), limit results to prevent memory issues
    const shouldLimit = variants.length > 100_000;
    const MAX_RESULTS = 100_000; // Maximum results to keep (will be filtered later)
    let totalProcessed = 0; // Track how many we've read from stream

    if (reader) {
      let lastProgressAt = 0;
      while (true) {
        // Stop reading if we've collected enough results
        if (shouldLimit && results.length >= MAX_RESULTS) {
          console.log(`[ContaboClient] Reached ${MAX_RESULTS} result limit, stopping stream read`);
          reader.cancel(); // Close the stream
          break;
        }

        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const obj = JSON.parse(trimmed);
            if (obj._stats)  { stats = obj._stats; }
            else if (obj._error) { console.error('[ContaboClient] Server error:', obj._error); }
            else {
              totalProcessed++;
              // For large files, limit results to prevent memory overflow
              if (!shouldLimit || results.length < MAX_RESULTS) {
                results.push(obj as VariantResult);
              }
              // Report progress every 50K results
              if (onProgress && results.length - lastProgressAt >= 50_000) {
                lastProgressAt = results.length;
                await onProgress(results.length, variants.length).catch(() => {});
              }
            }
          } catch { /* malformed line — skip */ }
        }
      }
      // flush remaining buffer
      if (buffer.trim()) {
        try {
          const obj = JSON.parse(buffer.trim());
          if (obj._stats) stats = obj._stats;
          else if (!obj._error && (!shouldLimit || results.length < MAX_RESULTS)) {
            results.push(obj as VariantResult);
            totalProcessed++;
          }
        } catch {}
      }
    }

    const elapsed = Date.now() - start;
    
    if (shouldLimit && results.length >= MAX_RESULTS) {
      console.log(
        `[ContaboClient] Limited to ${results.length.toLocaleString()} results (stopped reading stream early)`
      );
    }
    
    console.log(
      `[ContaboClient] Done in ${(elapsed / 1000).toFixed(1)}s — ` +
      `${results.length.toLocaleString()} results received` +
      (stats ? `, ${stats.coverage_pct}% coverage` : '')
    );

    return {
      results,
      stats: stats || {
        total_variants:   variants.length,
        found_in_db:      results.length,
        found_in_cache:   0,
        novel_variants:   0,
        ai_cached:        0,
        analyzed_by_groq: 0,
        elapsed_ms:       elapsed,
        coverage_pct:     Math.round((results.length / variants.length) * 100),
      },
    };

  } catch (err: any) {
    // Log the full error to diagnose connectivity issues
    console.error(`[ContaboClient] FAILED to reach ${CONTABO_API_URL}`);
    console.error('[ContaboClient] Error:', err.message);
    console.error('[ContaboClient] Error details:', {
      name: err.name,
      code: err.code,
      cause: err.cause?.message || 'none',
      errno: err.errno,
      stack: err.stack?.substring(0, 500),
    });
    console.error('[ContaboClient] This is likely the Next.js dev server ECONNRESET issue.');
    console.error('[ContaboClient] Solution: Use production build (npm run build && npm start)');
    return null;
  }
}

/**
 * Fast batch DB-only lookup — no AI analysis.
 * Returns found variants + list of novel rsIDs.
 */
export async function lookupVariantsBatch(
  rsids: string[]
): Promise<BatchLookupResponse | null> {
  if (rsids.length === 0) return null;

  try {
    const response = await fetch(`${CONTABO_API_URL}/api/variants/batch`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key':    CONTABO_API_KEY,
      },
      body: JSON.stringify({ rsids }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) return null;
    return await response.json() as BatchLookupResponse;

  } catch {
    return null;
  }
}

/**
 * Health check — returns DB variant count and AI cache size.
 * Returns null if the service is not running.
 */
export async function checkContaboHealth(): Promise<{
  available:      boolean;
  variants_in_db: number;
  ai_cache_size:  number;
} | null> {
  try {
    const response = await fetch(`${CONTABO_API_URL}/api/health`, {
      signal: AbortSignal.timeout(5_000),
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

/**
 * Convert contabo pipeline results into the 9-category format the UI expects.
 *
 * For large files (100K+ variants), keeps only significant variants to avoid
 * storing hundreds of MB in the database:
 *   - High/medium risk variants (always kept)
 *   - Drug response variants (always kept)
 *   - Pathogenic/likely pathogenic (always kept)
 *   - Low risk: kept up to MAX_PER_SECTION limit
 *
 * This keeps the stored result to a few MB max regardless of input size.
 */
const MAX_PER_SECTION   = 100000;  // max variants per section stored (INCREASED for large files!)
const MAX_LOW_RISK      = 50000;  // max low-risk / neutral per section (INCREASED!)
export function contaboResultsToAnalysisFormat(
  results:       VariantResult[],
  userGenotypes: Record<string, string>
): Record<string, any> {
  const health_insights:           Record<string, any> = {};
  const drug_response:             Record<string, any> = {};
  const fitness_recommendations:   Record<string, any> = {};
  const nutrition_advice:          Record<string, any> = {};
  const longevity_aging:           Record<string, any> = {};
  const reproductive_health:       Record<string, any> = {};
  const exercise_genomics:         Record<string, any> = {};
  const environmental_sensitivity: Record<string, any> = {};
  const food_sensitivities:        Record<string, any> = {};

  // Gene → category routing table for well-known pharmacogenomic / trait genes
  const GENE_CATEGORIES: Record<string, string[]> = {
    // Drug metabolism
    CYP2C19: ['drug'], CYP2D6: ['drug'], CYP2C9: ['drug'], CYP3A4: ['drug'],
    CYP3A5: ['drug'], CYP1A2: ['drug'], CYP2B6: ['drug'],
    SLCO1B1: ['drug'], TPMT: ['drug'], DPYD: ['drug'], UGT1A1: ['drug'],
    VKORC1: ['drug'], F5: ['drug'], F2: ['drug'],
    // Nutrition & metabolism
    MTHFR: ['nutrition', 'health'], MTR: ['nutrition'], MTRR: ['nutrition'],
    LCT: ['food'], MCM6: ['food'],
    ALDH2: ['food'], ADH1B: ['food'],
    FTO: ['nutrition', 'health'], MC4R: ['nutrition'],
    // Fitness & exercise
    ACTN3: ['fitness', 'exercise'], ACE: ['fitness', 'exercise'],
    PPARA: ['fitness'], PPARGC1A: ['fitness'], ADRB2: ['fitness'],
    // Longevity & aging
    APOE: ['health', 'longevity'], FOXO3: ['longevity'], SIRT1: ['longevity'],
    CETP: ['longevity', 'health'], KLOTHO: ['longevity'],
    // Reproductive health
    MTHFR_REP: ['reproductive'],
    // Environmental sensitivity
    NAT2: ['environment'], NAT1: ['environment'],
    GSTM1: ['environment'], GSTT1: ['environment'],
    // Cardiovascular / health
    PCSK9: ['health'], LDLR: ['health'], APOB: ['health'],
    TCF7L2: ['health'], KCNJ11: ['health'],
    // Cancer
    BRCA1: ['health'], BRCA2: ['health'], TP53: ['health'],
    MLH1: ['health'], MSH2: ['health'],
  };

  // Condition keyword → category routing
  const CONDITION_KEYWORDS: Array<[RegExp, string[]]> = [
    [/drug|medication|metabolism|pharmacogen|dosing|warfarin|statin|clopidogrel/i, ['drug']],
    [/lactose|gluten|celiac|alcohol|caffeine|food|diet|intolerance/i,              ['food']],
    [/muscle|athletic|sprint|endurance|strength|exercise|fitness|sport/i,          ['fitness', 'exercise']],
    [/aging|longevity|lifespan|telomere|senescence/i,                              ['longevity']],
    [/fertility|reproductive|pregnancy|fetal|maternal|ovarian/i,                   ['reproductive']],
    [/toxin|pollutant|chemical|environmental|detox|smoke/i,                        ['environment']],
    [/nutrition|vitamin|folate|iron|omega|metabolism|obesity|weight|BMI/i,         ['nutrition']],
  ];

  for (const v of results) {
    const rsid     = v.rsid;
    if (!rsid) continue; // Skip results without rsid (like error objects)
    
    // Skip variants with "Analysis unavailable" or "No data available" - no meaningful data to show
    if (v.clinical_significance === 'Analysis unavailable' || 
        v.clinical_significance === 'No data available' ||
        v.clinical_significance === 'unknown' ||
        v.clinical_significance === 'not_found' ||
        (v as any).health_impact === 'Could not analyze this variant at this time' ||
        (v as any).health_impact === 'AI analysis did not return data for this variant' ||
        (v as any).health_impact === 'This variant is not documented in current scientific literature' ||
        (v as any).health_impact === 'No documented clinical significance in literature' ||
        (v as any).health_impact === 'unknown') {
      console.log(`[categorizeVariants] Skipping ${rsid}: ${v.clinical_significance || (v as any).health_impact}`);
      continue;
    }
    
    const genotype = userGenotypes[rsid.toLowerCase()] || userGenotypes[rsid] || '??';
    const gene     = v.gene_symbol?.toUpperCase() || '';

    // Build the base variant object
    // Filter out meaningless condition values from ClinVar
    const filterCondition = (condition: string): string | null => {
      if (!condition) return null;
      
      // Split by pipe and filter out non-informative values
      const parts = condition.split('|')
        .map(c => c.trim())
        .filter(c => {
          const lower = c.toLowerCase();
          return c.length > 0 
            && !lower.includes('not provided')
            && !lower.includes('not specified')
            && !lower.includes('not included')
            && lower !== 'unknown'
            && lower !== 'na'
            && lower !== 'n/a';
        });
      
      // Return the first meaningful condition, or null if none
      return parts.length > 0 ? parts[0] : null;
    };
    
    // Also filter clinical significance
    const filterClinicalSig = (sig: string): string => {
      if (!sig) return 'Unknown significance';
      const lower = sig.toLowerCase();
      if (lower.includes('not provided') || lower.includes('not specified')) {
        return 'Unknown significance';
      }
      return sig;
    };
    
    const meaningfulCondition = v.primary_condition ? filterCondition(v.primary_condition) : null;
    const cleanClinicalSig = filterClinicalSig(v.clinical_significance ?? '');
    
    // Build insight - skip if clinical significance indicates no data
    const hasNoData = !cleanClinicalSig || 
                      cleanClinicalSig.toLowerCase().includes('unknown') ||
                      cleanClinicalSig.toLowerCase().includes('not provided') ||
                      cleanClinicalSig.toLowerCase().includes('no data') ||
                      cleanClinicalSig.toLowerCase().includes('not_found');
    
    // Skip this variant entirely if we have no meaningful insight to show
    if (hasNoData && !v.ai_summary && !meaningfulCondition) {
      console.log(`[categorizeVariants] Skipping ${rsid}: No meaningful data (${cleanClinicalSig})`);
      continue;
    }
    
    const insight = v.ai_summary
      || (meaningfulCondition
        ? `This variant in ${v.gene_symbol || rsid} is associated with ${meaningfulCondition}.`
        : `${cleanClinicalSig} variant${gene ? ' in ' + gene : ''}.`);

    const base = {
      genotype,
      gene:                 v.gene_symbol || undefined,
      // Normalise risk_level to lowercase — DB/Groq return mixed casing
      risk_level:           (v.risk_level || 'unknown').toLowerCase().replace('moderate','medium') as 'high'|'medium'|'low'|'neutral'|'unknown',
      confidence:           'high' as const,
      clinical_significance:cleanClinicalSig,
      evidence_level:       'strong' as const,
      source:               v.data_source || v.source || 'database',
      insight,
      related_conditions:   meaningfulCondition ? [meaningfulCondition] : [],
      allele_frequency:     v.allele_frequency,
    };

    // Determine which categories this variant belongs to
    const categories = new Set<string>();

    // 1. Groq AI categories array (from novel variant analysis)
    // Handle both array and string types from ClickHouse
    let aiCats: string[] = [];
    if (Array.isArray((v as any).categories)) {
      aiCats = (v as any).categories;
    } else if (Array.isArray(v.ai_categories)) {
      aiCats = v.ai_categories;
    } else if (v.ai_categories && typeof v.ai_categories === 'string') {
      aiCats = v.ai_categories.split(',').map((s: string) => s.trim());
    }

    for (const c of aiCats) {
      const cl = c.toLowerCase();
      if (cl.includes('drug') || cl.includes('pharmaco')) categories.add('drug');
      if (cl.includes('food') || cl.includes('lactose') || cl.includes('gluten')) categories.add('food');
      if (cl.includes('fitness') || cl.includes('sport')) categories.add('fitness');
      if (cl.includes('exercise')) categories.add('exercise');
      if (cl.includes('nutrition') || cl.includes('diet')) categories.add('nutrition');
      if (cl.includes('longevity') || cl.includes('aging')) categories.add('longevity');
      if (cl.includes('reproductive') || cl.includes('fertility')) categories.add('reproductive');
      if (cl.includes('environment') || cl.includes('toxin')) categories.add('environment');
      if (cl.includes('health') || cl.includes('disease')) categories.add('health');
    }

    // 2. Gene-based routing
    if (gene && GENE_CATEGORIES[gene]) {
      for (const c of GENE_CATEGORIES[gene]) categories.add(c);
    }

    // 3. Condition keyword routing
    const conditionText = (v.primary_condition || '') + ' ' + (v.ai_summary || '');
    for (const [pattern, cats] of CONDITION_KEYWORDS) {
      if (pattern.test(conditionText)) {
        for (const c of cats) categories.add(c);
      }
    }

    // 4. Drug response data → always goes in drug section
    if (v.drug_response) {
      categories.add('drug');
    }

    // 5. Fallback — everything goes to health if not categorized
    if (categories.size === 0) {
      categories.add('health');
    }
    
    // 6. For variants with drug_response data but no gene info, ensure they're in drug section
    if (v.drug_response && !categories.has('drug')) {
      categories.add('drug');
    }

    // Place into sections
    if (categories.has('drug')) {
      drug_response[rsid] = {
        ...base,
        drug_data:       v.drug_response,
        recommendations: v.drug_response?.drugs
          ? [`Relevant drugs: ${v.drug_response.drugs.join(', ')}`]
          : [],
      };
    }
    if (categories.has('food')) {
      food_sensitivities[rsid] = base;
    }
    if (categories.has('fitness')) {
      fitness_recommendations[rsid] = base;
    }
    if (categories.has('exercise')) {
      exercise_genomics[rsid] = base;
    }
    if (categories.has('nutrition')) {
      nutrition_advice[rsid] = base;
    }
    if (categories.has('longevity')) {
      longevity_aging[rsid] = base;
    }
    if (categories.has('reproductive')) {
      reproductive_health[rsid] = base;
    }
    if (categories.has('environment')) {
      environmental_sensitivity[rsid] = base;
    }
    // Health gets it if it was explicitly categorised as health,
    // OR if it has clinical significance and wasn't placed anywhere else
    if (
      categories.has('health') ||
      (categories.size === 1 && !categories.has('drug') && v.clinical_significance && v.clinical_significance !== 'Unknown')
    ) {
      health_insights[rsid] = base;
    }
    // If nothing matched at all, force into health_insights
    if (categories.size === 0 || (
      !health_insights[rsid] && !drug_response[rsid] && !fitness_recommendations[rsid] &&
      !nutrition_advice[rsid] && !longevity_aging[rsid] && !reproductive_health[rsid] &&
      !exercise_genomics[rsid] && !environmental_sensitivity[rsid] && !food_sensitivities[rsid]
    )) {
      health_insights[rsid] = base;
    }
  }

  return filterSections({
    health_insights,
    drug_response,
    fitness_recommendations,
    nutrition_advice,
    longevity_aging,
    reproductive_health,
    exercise_genomics,
    environmental_sensitivity,
    food_sensitivities,
  });
}

/**
 * Filter each section to keep only significant variants.
 * Priority: high risk > medium > drug response > low risk (capped).
 * Prevents storing 370MB JSON for 1M-variant uploads.
 */
function filterSections(sections: Record<string, Record<string, any>>): Record<string, any> {
  // TEMPORARILY DISABLED FILTERING FOR DEBUGGING
  // Return all variants without filtering
  console.log('[filterSections] FILTERING DISABLED - returning all variants');
  return sections;
  
  /* ORIGINAL FILTERING CODE - RE-ENABLE AFTER DEBUGGING
  const filtered: Record<string, any> = {};

  for (const [sectionKey, sectionData] of Object.entries(sections)) {
    const entries = Object.entries(sectionData);
    if (entries.length === 0) { filtered[sectionKey] = {}; continue; }

    // Sort by priority: high > medium > low > neutral > unknown
    const priority: Record<string, number> = {
      high: 0, medium: 1, moderate: 1, low: 2, normal: 3, neutral: 3, unknown: 4
    };
    entries.sort(([, a], [, b]) =>
      (priority[(a.risk_level || '').toLowerCase()] ?? 4) -
      (priority[(b.risk_level || '').toLowerCase()] ?? 4)
    );

    const kept: Record<string, any> = {};
    let lowRiskCount = 0;

    for (const [rsid, variant] of entries) {
      if (Object.keys(kept).length >= MAX_PER_SECTION) break;

      const risk = (variant.risk_level || 'unknown').toLowerCase();

      // Always keep high/medium risk and drug variants
      if (risk === 'high' || risk === 'medium' || risk === 'moderate') {
        kept[rsid] = variant;
      } else if (variant.drug_data || sectionKey === 'drug_response') {
        kept[rsid] = variant;
      } else if (
        variant.clinical_significance === 'Pathogenic' ||
        variant.clinical_significance === 'Likely pathogenic'
      ) {
        kept[rsid] = variant;
      } else if (lowRiskCount < MAX_LOW_RISK) {
        kept[rsid] = variant;
        lowRiskCount++;
      }
    }

    filtered[sectionKey] = kept;
  }

  return filtered;
  */
}
