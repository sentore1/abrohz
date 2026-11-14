/**
 * GTEx (Genotype-Tissue Expression) API Client
 * Provides tissue-specific gene expression baselines.
 *
 * Without GTEx: a gene at TPM 50 looks "normal" by absolute threshold.
 * With GTEx: TPM 50 in brain might be 10x the normal brain average → overexpressed.
 *
 * API: https://gtexportal.org/api/v2/
 * Free, no key required.
 */

export interface GtexTissueExpression {
  gene_id:         string;
  gene_name:       string;
  tissue:          string;
  tissue_detail:   string;
  median_tpm:      number;
  unit:            'TPM';
  dataset:         string;   // GTEx version e.g. "gtex_v10"
}

export interface GtexGeneResult {
  gene_id:   string;
  gene_name: string;
  tissues:   GtexTissueExpression[];
  source:    'gtex-api' | 'gtex-cache';
}

export interface GtexContextualExpression {
  gene_id:         string;
  gene_name:       string;
  user_tpm:        number;
  tissue:          string;
  gtex_median_tpm: number;
  fold_vs_normal:  number;      // user_tpm / gtex_median_tpm
  context_level:   'very_high' | 'high' | 'normal' | 'low' | 'very_low' | 'unknown';
  interpretation:  string;
}

// ─────────────────────────────────────────────────────────────
// Cache
// ─────────────────────────────────────────────────────────────

const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days (expression baselines are stable)
const GTEX_BASE    = 'https://gtexportal.org/api/v2';
const geneCache    = new Map<string, { data: GtexGeneResult; expires: number }>();

function getCached(geneId: string): GtexGeneResult | null {
  const e = geneCache.get(geneId.toUpperCase());
  if (!e) return null;
  if (Date.now() > e.expires) { geneCache.delete(geneId); return null; }
  return { ...e.data, source: 'gtex-cache' };
}

// ─────────────────────────────────────────────────────────────
// Fetch helper
// ─────────────────────────────────────────────────────────────

async function gtexFetch(url: string, timeoutMs = 10000): Promise<Response> {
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
// Main query functions
// ─────────────────────────────────────────────────────────────

/**
 * Get median expression for a gene across all GTEx tissues.
 * Returns median TPM per tissue so we can compare user's expression to normal.
 */
export async function getGtexGeneExpression(
  geneId: string,
): Promise<GtexGeneResult | null> {
  const cached = getCached(geneId);
  if (cached) return cached;

  try {
    // GTEx API: gene expression by gene_id or gene_name
    const encodedGene = encodeURIComponent(geneId);
    const url = `${GTEX_BASE}/expression/geneExpression?gencodeId=${encodedGene}&datasetId=gtex_v10`;
    const res = await gtexFetch(url);

    if (!res.ok) {
      // Try by gene name if Ensembl ID doesn't work
      if (res.status === 404 || res.status === 400) {
        const nameUrl = `${GTEX_BASE}/reference/gene?geneId=${encodedGene}&gencodeVersion=v44&genomeBuild=GRCh38%2Fhg38`;
        const nameRes = await gtexFetch(nameUrl);
        if (!nameRes.ok) return null;
        const nameData = await nameRes.json();
        const gencodeId = nameData?.data?.[0]?.gencodeId;
        if (!gencodeId) return null;
        return getGtexGeneExpression(gencodeId);
      }
      return null;
    }

    const data = await res.json();
    const rawEntries = data?.data || [];

    const tissues: GtexTissueExpression[] = rawEntries.map((e: any) => ({
      gene_id:       geneId,
      gene_name:     e.geneSymbol || geneId,
      tissue:        e.tissueSiteDetail || e.tissueSite || '',
      tissue_detail: e.tissueSiteDetail || '',
      median_tpm:    e.median ?? 0,
      unit:          'TPM' as const,
      dataset:       'gtex_v10',
    }));

    const result: GtexGeneResult = {
      gene_id:   geneId,
      gene_name: rawEntries[0]?.geneSymbol || geneId,
      tissues,
      source:    'gtex-api',
    };

    geneCache.set(geneId.toUpperCase(), { data: result, expires: Date.now() + CACHE_TTL_MS });
    return result;

  } catch (err: any) {
    console.warn(`[GTEx] Query failed for ${geneId}:`, err.message);
    return null;
  }
}

/**
 * Get GTEx expression for a specific tissue.
 */
export async function getGtexForTissue(
  geneId:  string,
  tissue:  string,
): Promise<GtexTissueExpression | null> {
  const result = await getGtexGeneExpression(geneId);
  if (!result) return null;

  // Fuzzy tissue match
  const tissueNorm = tissue.toLowerCase();
  return result.tissues.find(t =>
    t.tissue.toLowerCase().includes(tissueNorm) ||
    tissueNorm.includes(t.tissue.toLowerCase().split(' ')[0])
  ) || result.tissues[0] || null;
}

/**
 * Contextualise a user's TPM value against GTEx tissue baseline.
 * This converts "TPM=50" into "2x higher than normal brain tissue".
 */
export async function contextualiseExpression(
  geneId:    string,
  geneName:  string,
  userTpm:   number,
  tissue:    string = 'whole_blood',
): Promise<GtexContextualExpression> {
  const unknown: GtexContextualExpression = {
    gene_id:         geneId,
    gene_name:       geneName,
    user_tpm:        userTpm,
    tissue,
    gtex_median_tpm: 0,
    fold_vs_normal:  1,
    context_level:   'unknown',
    interpretation:  'No GTEx baseline available for comparison.',
  };

  const gtexEntry = await getGtexForTissue(geneId, tissue);
  if (!gtexEntry || gtexEntry.median_tpm === 0) return unknown;

  const fold = userTpm / gtexEntry.median_tpm;

  let context_level: GtexContextualExpression['context_level'];
  let interpretation: string;

  if (fold >= 5) {
    context_level = 'very_high';
    interpretation = `${geneName} is ${fold.toFixed(1)}x above the normal ${gtexEntry.tissue_detail} median (GTEx: ${gtexEntry.median_tpm.toFixed(1)} TPM). Markedly overexpressed.`;
  } else if (fold >= 2) {
    context_level = 'high';
    interpretation = `${geneName} is ${fold.toFixed(1)}x above normal ${gtexEntry.tissue_detail} levels. Elevated expression.`;
  } else if (fold >= 0.5) {
    context_level = 'normal';
    interpretation = `${geneName} expression is within normal range for ${gtexEntry.tissue_detail} tissue (${fold.toFixed(1)}x GTEx median).`;
  } else if (fold >= 0.2) {
    context_level = 'low';
    interpretation = `${geneName} is ${(1/fold).toFixed(1)}x below normal ${gtexEntry.tissue_detail} levels. Reduced expression.`;
  } else {
    context_level = 'very_low';
    interpretation = `${geneName} is markedly underexpressed compared to normal ${gtexEntry.tissue_detail} tissue (${(1/fold).toFixed(1)}x below GTEx median).`;
  }

  return {
    gene_id:         geneId,
    gene_name:       geneName,
    user_tpm:        userTpm,
    tissue,
    gtex_median_tpm: gtexEntry.median_tpm,
    fold_vs_normal:  Math.round(fold * 100) / 100,
    context_level,
    interpretation,
  };
}

/**
 * Batch contextualise multiple genes.
 */
export async function contextualiseExpressionBatch(
  genes: Array<{ gene_id: string; gene_name?: string; tpm: number }>,
  tissue = 'whole_blood',
  maxGenes = 50,
): Promise<GtexContextualExpression[]> {
  const results: GtexContextualExpression[] = [];
  const batch = genes.slice(0, maxGenes);

  for (const gene of batch) {
    const ctx = await contextualiseExpression(
      gene.gene_id,
      gene.gene_name || gene.gene_id,
      gene.tpm,
      tissue,
    );
    results.push(ctx);
    // Brief delay to avoid rate limiting
    await new Promise(r => setTimeout(r, 100));
  }

  return results;
}

export function clearGtexCache(): void { geneCache.clear(); }
