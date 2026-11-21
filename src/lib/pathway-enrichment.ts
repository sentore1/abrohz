/**
 * Pathway Over-Representation Analysis (ORA)
 *
 * Runs Fisher's exact test for each pathway in the bundled gene-set database,
 * applies BH FDR correction, and returns results ranked by adjusted p-value.
 *
 * Universe = all genes in the parsed RNA file (not just significant ones).
 * Query    = statistically significant genes (padj < padjCutoff) OR
 *            top expressed genes when no padj is available.
 */

import { fisherExactPvalue, bhCorrection } from "./fisher-exact";
import geneSetDb from "../data/pathway-genesets.json";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface PathwayEnrichmentInput {
  gene_id:   string;
  gene_name?: string;
  /** Significant flag: true if padj < threshold, or if no padj and highly expressed */
  is_significant: boolean;
}

export interface EnrichedPathway {
  pathway_id:            string;
  pathway_name:          string;
  database:              string;
  /** All query (significant) genes found in this pathway */
  overlap_genes:         string[];
  /** Count of query genes in this pathway */
  overlap:               number;
  /** Total genes in the pathway that are also in the universe */
  pathway_size_in_universe: number;
  /** Total significant query genes */
  query_size:            number;
  /** Total universe size */
  universe_size:         number;
  /** Raw Fisher's exact p-value (one-tailed, over-representation) */
  pvalue:                number;
  /** BH-adjusted p-value */
  padj:                  number;
  /** Odds ratio: (overlap / pathway_in_universe) / (query / universe) */
  odds_ratio:            number;
  /** Significance tier for display */
  significance_tier:     "***" | "**" | "*" | "NS";
  /** For compatibility with existing RnaPathway type */
  significance:          "high" | "medium" | "low";
  enrichment_score:      number;  // −log10(padj), capped at 10
}

// ─────────────────────────────────────────────────────────────
// Normalise gene symbols for case-insensitive matching
// ─────────────────────────────────────────────────────────────

function normalise(s: string): string {
  return s.trim().toUpperCase();
}

// ─────────────────────────────────────────────────────────────
// Main enrichment function
// ─────────────────────────────────────────────────────────────

export function runPathwayEnrichment(
  genes: PathwayEnrichmentInput[],
  options: {
    minOverlap?:    number;   // minimum overlap to consider a pathway (default 2)
    maxPathwaySize?: number;  // ignore huge pathways (default 500)
    minPathwaySize?: number;  // ignore tiny pathways (default 10)
    padjCutoff?:    number;   // FDR cutoff for significance tier (default 0.05)
  } = {}
): EnrichedPathway[] {
  const {
    minOverlap     = 2,
    maxPathwaySize = 500,
    minPathwaySize = 10,
    padjCutoff     = 0.05,
  } = options;

  // ── Build lookup sets ────────────────────────────────────────
  const universeSet = new Set<string>();
  const querySet    = new Set<string>();

  for (const g of genes) {
    // Add both gene_id and gene_name variants (normalised)
    const ids = [g.gene_id, g.gene_name].filter(Boolean) as string[];
    for (const id of ids) {
      const norm = normalise(id);
      universeSet.add(norm);
      if (g.is_significant) querySet.add(norm);
    }
  }

  const N = universeSet.size;  // universe size
  const n = querySet.size;     // query size

  if (n === 0 || N === 0) return [];

  // ── Run Fisher's test for each pathway ────────────────────────
  const rawResults: Array<{ id: string; pvalue: number; data: Omit<EnrichedPathway, "padj" | "significance_tier" | "significance" | "enrichment_score"> }> = [];

  for (const pathway of (geneSetDb as any).pathways) {
    // Build pathway gene set normalised, intersected with universe
    const pathwayGenes = (pathway.genes as string[]).map(normalise);
    const pathwayInUniverse = pathwayGenes.filter(g => universeSet.has(g));

    const K = pathwayInUniverse.length; // pathway size within universe

    // Filter out pathways that are too small or too large
    if (K < minPathwaySize || K > maxPathwaySize) continue;

    // Overlap: query genes in this pathway
    const overlapGenes = pathwayInUniverse.filter(g => querySet.has(g));
    const k = overlapGenes.length;

    if (k < minOverlap) continue;

    const pvalue = fisherExactPvalue(k, N, K, n);

    // Odds ratio: (k/K) / (n/N)
    const oddsRatio = K > 0 && n > 0
      ? (k / K) / (n / N)
      : 0;

    // Map overlap genes back to original gene_names for display
    const overlapDisplay = genes
      .filter(g => {
        const normId   = normalise(g.gene_id);
        const normName = g.gene_name ? normalise(g.gene_name) : "";
        return g.is_significant && (overlapGenes.includes(normId) || overlapGenes.includes(normName));
      })
      .map(g => g.gene_name || g.gene_id)
      // Deduplicate
      .filter((v, i, a) => a.indexOf(v) === i);

    rawResults.push({
      id: pathway.id,
      pvalue,
      data: {
        pathway_id:               pathway.id,
        pathway_name:             pathway.name,
        database:                 pathway.database,
        overlap_genes:            overlapDisplay,
        overlap:                  k,
        pathway_size_in_universe: K,
        query_size:               n,
        universe_size:            N,
        pvalue,
        odds_ratio:               oddsRatio,
      },
    });
  }

  if (rawResults.length === 0) return [];

  // ── BH FDR correction ─────────────────────────────────────────
  const corrected = bhCorrection(rawResults.map(r => ({ id: r.id, pvalue: r.pvalue })));
  const padjMap   = new Map(corrected.map(c => [c.id, c.padj]));

  // ── Assemble final results ────────────────────────────────────
  const results: EnrichedPathway[] = rawResults.map(r => {
    const padj = padjMap.get(r.id) ?? 1;

    const tier: EnrichedPathway["significance_tier"] =
      padj < 0.001 ? "***" :
      padj < 0.01  ? "**"  :
      padj < 0.05  ? "*"   : "NS";

    const significance: EnrichedPathway["significance"] =
      padj < 0.01  ? "high"   :
      padj < 0.05  ? "medium" : "low";

    // Enrichment score: −log10(padj) capped at 10 for display bar
    const enrichmentScore = Math.min(10, padj > 0 ? -Math.log10(padj) : 10);

    return {
      ...r.data,
      padj,
      significance_tier: tier,
      significance,
      enrichment_score:  enrichmentScore,
    };
  });

  // Sort by padj ascending, then by overlap size descending
  return results
    .sort((a, b) => a.padj - b.padj || b.overlap - a.overlap)
    .filter(r => r.padj < 1); // remove completely non-overlapping
}

// ─────────────────────────────────────────────────────────────
// Convert enriched pathways to the RnaPathway wire format
// (the shape stored in the analysis results and shown in the UI)
// ─────────────────────────────────────────────────────────────

export function enrichedToRnaPathway(ep: EnrichedPathway) {
  return {
    pathway_id:             ep.pathway_id,
    pathway_name:           ep.pathway_name,
    database:               ep.database,
    gene_count:             ep.pathway_size_in_universe,
    significant_gene_count: ep.overlap,
    enrichment_score:       ep.enrichment_score,
    significance:           ep.significance,
    genes:                  ep.overlap_genes,
    significant_genes:      ep.overlap_genes,
    description:            buildDescription(ep),
    // Statistical fields stored for display
    pvalue:                 ep.pvalue,
    padj:                   ep.padj,
    odds_ratio:             ep.odds_ratio,
    significance_tier:      ep.significance_tier,
  };
}

function buildDescription(ep: EnrichedPathway): string {
  const padjStr = ep.padj < 0.001
    ? ep.padj.toExponential(2)
    : ep.padj.toFixed(4);
  const orStr   = ep.odds_ratio.toFixed(1);
  return (
    `${ep.overlap} of your ${ep.query_size} significant genes overlap with ` +
    `${ep.pathway_size_in_universe} pathway members in the universe ` +
    `(Fisher's exact FDR=${padjStr}, OR=${orStr}×).`
  );
}
