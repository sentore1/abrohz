/**
 * RNA-Seq File Parser
 * Supports: count matrix (TSV/CSV), TPM/FPKM tables, Salmon .sf quant files,
 *           RSEM .genes.results, featureCounts output, GEO Series Matrix
 * Also handles .gz compressed files automatically.
 */

// ─────────────────────────────────────────────────────────────
// .gz decompression — works in Node.js (server-side only)
// ─────────────────────────────────────────────────────────────

function decompressGzip(buffer: Buffer): string {
  try {
    const { gunzipSync } = require('zlib');
    return gunzipSync(buffer).toString('utf-8');
  } catch (err: any) {
    throw new Error(`Failed to decompress .gz file: ${err.message}`);
  }
}

function isGzipped(data: string | Buffer): boolean {
  if (typeof data === 'string') return false;
  // Gzip magic bytes: 0x1f 0x8b
  return data.length >= 2 && data[0] === 0x1f && data[1] === 0x8b;
}

export interface RawGeneEntry {
  gene_id:    string;
  gene_name?: string;
  tpm?:       number;
  fpkm?:      number;
  raw_count?: number;
  /** Linear fold-change if the file includes a comparison column */
  fold_change?: number;
  /** log₂ fold-change — the standard DE unit (DESeq2 / edgeR "logFC" column) */
  log2fc?:    number;
  /** Nominal p-value from differential expression test */
  pvalue?:    number;
  /** BH-adjusted p-value (padj / FDR) — primary significance filter */
  padj?:      number;
  /** Wald / likelihood-ratio test statistic (optional, for display) */
  stat?:      number;
}

export interface RnaParseResult {
  genes:         RawGeneEntry[];
  total_genes:   number;
  format_detected: string;
  sample_name?:  string;
  warnings:      string[];
}

// ─────────────────────────────────────────────────────────────
// Format detection
// ─────────────────────────────────────────────────────────────

function detectFormat(firstLines: string[]): string {
  const header = firstLines.find(l => l.trim() && !l.startsWith("!") && !l.startsWith("#")) || "";
  const lower  = header.toLowerCase();

  // DESeq2 results table: baseMean + log2FoldChange + padj are canonical columns
  if (lower.includes("log2foldchange") || lower.includes("log2fc")) {
    return "deseq2";
  }
  // edgeR topTags: logFC + logCPM + PValue + FDR
  if (lower.includes("logfc") && (lower.includes("fdr") || lower.includes("pvalue") || lower.includes("p.value"))) {
    return "edger";
  }
  if (lower.includes("num_reads") || lower.includes("tpm") && lower.includes("fpkm") && lower.includes("effective_length")) {
    return "rsem";
  }
  if (lower.includes("num_reads") && lower.includes("eff_length")) {
    return "salmon_sf";
  }
  if (lower.includes("featurecounts") || (lower.includes("geneid") && lower.includes("length") && lower.includes("chr"))) {
    return "featurecounts";
  }
  if (firstLines.some(l => l.startsWith("!Series_title") || l.startsWith("!series_matrix_table_begin"))) {
    return "geo_series_matrix";
  }
  if (lower.includes("tpm") || lower.includes("fpkm") || lower.includes("rpkm")) {
    return "tpm_table";
  }
  return "count_matrix";
}

// ─────────────────────────────────────────────────────────────
// Delimiter detection
// ─────────────────────────────────────────────────────────────

function detectDelimiter(line: string): string {
  const tabCount   = (line.match(/\t/g)   || []).length;
  const commaCount = (line.match(/,/g)    || []).length;
  const semiCount  = (line.match(/;/g)    || []).length;
  if (tabCount >= commaCount && tabCount >= semiCount) return "\t";
  if (commaCount >= semiCount) return ",";
  return ";";
}

// ─────────────────────────────────────────────────────────────
// Parse helpers
// ─────────────────────────────────────────────────────────────

function safeFloat(val: string | undefined): number | undefined {
  if (!val || val.trim() === "" || val === "NA" || val === "null" || val === "NaN") return undefined;
  const n = parseFloat(val.trim());
  return isNaN(n) ? undefined : n;
}

function cleanGeneId(raw: string): string {
  // Strip version suffix e.g. ENSG00000139618.15 → ENSG00000139618
  return raw.trim().replace(/\.\d+$/, "").replace(/[^a-zA-Z0-9_.-]/g, "");
}

// ─────────────────────────────────────────────────────────────
// Format-specific parsers
// ─────────────────────────────────────────────────────────────

function parseSalmonSf(lines: string[], delim: string): RawGeneEntry[] {
  // Columns: Name  Length  EffectiveLength  TPM  NumReads
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim);
    if (!header.length) { header = cols.map(c => c.toLowerCase()); continue; }
    const nameIdx = header.indexOf("name");
    const tpmIdx  = header.indexOf("tpm");
    const readIdx = header.indexOf("numreads");
    if (nameIdx === -1) continue;
    const gene_id = cleanGeneId(cols[nameIdx] || "");
    if (!gene_id) continue;
    genes.push({
      gene_id,
      tpm:       safeFloat(cols[tpmIdx]),
      raw_count: safeFloat(cols[readIdx]),
    });
  }
  return genes;
}

function parseRsem(lines: string[], delim: string): RawGeneEntry[] {
  // Columns: gene_id  transcript_id(s)  length  effective_length  expected_count  TPM  FPKM
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim);
    if (!header.length) { header = cols.map(c => c.toLowerCase()); continue; }
    const idIdx  = header.findIndex(h => h === "gene_id" || h === "geneid");
    const tpmIdx = header.indexOf("tpm");
    const fpkmIdx= header.indexOf("fpkm");
    const cntIdx = header.findIndex(h => h === "expected_count" || h === "count");
    if (idIdx === -1) continue;
    const gene_id = cleanGeneId(cols[idIdx] || "");
    if (!gene_id) continue;
    genes.push({
      gene_id,
      tpm:       safeFloat(cols[tpmIdx]),
      fpkm:      safeFloat(cols[fpkmIdx]),
      raw_count: safeFloat(cols[cntIdx]),
    });
  }
  return genes;
}

function parseFeatureCounts(lines: string[], delim: string): RawGeneEntry[] {
  // Columns: Geneid  Chr  Start  End  Strand  Length  <SampleName>
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim);
    if (!header.length) { header = cols.map(c => c.toLowerCase()); continue; }
    const idIdx  = header.findIndex(h => h === "geneid" || h === "gene_id");
    // Last column is the count
    const cntIdx = cols.length - 1;
    if (idIdx === -1) continue;
    const gene_id = cleanGeneId(cols[idIdx] || "");
    if (!gene_id) continue;
    genes.push({
      gene_id,
      raw_count: safeFloat(cols[cntIdx]),
    });
  }
  return genes;
}

function parseGeoSeriesMatrix(lines: string[]): { genes: RawGeneEntry[]; sample_name: string } {
  // GEO series matrix: metadata lines start with !, data block between
  // !series_matrix_table_begin and !series_matrix_table_end
  const genes: RawGeneEntry[] = [];
  let inTable    = false;
  let header: string[] = [];
  let sample_name = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("!Sample_title")) {
      sample_name = trimmed.split("\t")[1]?.replace(/"/g, "").trim() || "";
    }
    if (trimmed === "!series_matrix_table_begin") { inTable = true; continue; }
    if (trimmed === "!series_matrix_table_end")   { inTable = false; continue; }
    if (!inTable || !trimmed || trimmed.startsWith("!")) continue;

    const cols = trimmed.split("\t").map(c => c.replace(/"/g, ""));
    if (!header.length) { header = cols; continue; }

    const gene_id = cleanGeneId(cols[0] || "");
    if (!gene_id) continue;
    // Use first sample column value as raw_count / expression proxy
    const val = safeFloat(cols[1]);
    genes.push({ gene_id, raw_count: val });
  }
  return { genes, sample_name };
}

/**
 * DESeq2 results table (output of results() or lfcShrink()).
 * Canonical columns: gene_id  baseMean  log2FoldChange  lfcSE  stat  pvalue  padj
 * First column may be unnamed (row names) or labelled gene_id / gene / id.
 */
function parseDeseq2(lines: string[], delim: string): RawGeneEntry[] {
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim).map(c => c.replace(/"/g, "").trim());

    if (!header.length) {
      header = cols.map(c => c.toLowerCase());
      continue;
    }

    const idIdx   = header.findIndex(h => h === "" || h === "gene_id" || h === "gene" || h === "id" || h === "geneid");
    const l2fcIdx = header.findIndex(h => h === "log2foldchange" || h === "log2fc" || h === "lfc");
    const padjIdx = header.findIndex(h => h === "padj" || h === "adj.pvalue" || h === "fdr" || h === "bh");
    const pvalIdx = header.findIndex(h => h === "pvalue" || h === "p.value" || h === "pval");
    const statIdx = header.findIndex(h => h === "stat" || h === "statistic");
    const cntIdx  = header.findIndex(h => h === "basemean");
    const nameIdx = header.findIndex(h => h === "gene_name" || h === "symbol" || h === "hgnc_symbol");

    const resolvedIdIdx = idIdx !== -1 ? idIdx : 0;
    const gene_id = cleanGeneId(cols[resolvedIdIdx] || "");
    if (!gene_id) continue;

    const log2fc = safeFloat(cols[l2fcIdx]);
    const padj   = safeFloat(cols[padjIdx]);
    genes.push({
      gene_id,
      gene_name:  nameIdx > 0 ? cols[nameIdx]?.trim() || undefined : undefined,
      raw_count:  cntIdx  > 0 ? safeFloat(cols[cntIdx])  : undefined,
      log2fc,
      fold_change: log2fc !== undefined ? Math.pow(2, Math.abs(log2fc)) * (log2fc < 0 ? -1 : 1) : undefined,
      pvalue: pvalIdx > 0 ? safeFloat(cols[pvalIdx]) : undefined,
      padj,
      stat:  statIdx > 0 ? safeFloat(cols[statIdx])  : undefined,
    });
  }
  return genes;
}

/**
 * edgeR topTags output (also handles limma-voom which uses the same layout).
 * Canonical columns: gene_id  logFC  logCPM  LR/F  PValue  FDR
 */
function parseEdger(lines: string[], delim: string): RawGeneEntry[] {
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim).map(c => c.replace(/"/g, "").trim());

    if (!header.length) {
      header = cols.map(c => c.toLowerCase());
      continue;
    }

    const idIdx   = header.findIndex(h => h === "" || h === "gene_id" || h === "gene" || h === "id" || h === "genes");
    const l2fcIdx = header.findIndex(h => h === "logfc" || h === "log2fc");
    const padjIdx = header.findIndex(h => h === "fdr" || h === "padj" || h === "adj.pvalue");
    const pvalIdx = header.findIndex(h => h === "pvalue" || h === "p.value" || h === "pval");
    const cpmIdx  = header.findIndex(h => h === "logcpm" || h === "cpm");
    const nameIdx = header.findIndex(h => h === "gene_name" || h === "symbol");

    const resolvedIdIdx = idIdx !== -1 ? idIdx : 0;
    const gene_id = cleanGeneId(cols[resolvedIdIdx] || "");
    if (!gene_id) continue;

    const log2fc = safeFloat(cols[l2fcIdx]);
    genes.push({
      gene_id,
      gene_name: nameIdx > 0 ? cols[nameIdx]?.trim() || undefined : undefined,
      tpm:   cpmIdx > 0 ? safeFloat(cols[cpmIdx]) : undefined,
      log2fc,
      fold_change: log2fc !== undefined ? Math.pow(2, Math.abs(log2fc)) * (log2fc < 0 ? -1 : 1) : undefined,
      pvalue: pvalIdx > 0 ? safeFloat(cols[pvalIdx]) : undefined,
      padj:   padjIdx > 0 ? safeFloat(cols[padjIdx]) : undefined,
    });
  }
  return genes;
}

function parseTpmTable(lines: string[], delim: string): RawGeneEntry[] {
  // Generic: first col = gene id, then TPM/FPKM/count columns
  // Auto-detect which column to use
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];
  let tpmIdx = -1, fpkmIdx = -1, cntIdx = -1, nameIdx = -1, l2fcIdx = -1, padjIdx = -1, pvalIdx = -1;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim);

    if (!header.length) {
      header = cols.map(c => c.toLowerCase().replace(/"/g, "").trim());
      tpmIdx  = header.findIndex(h => h.includes("tpm"));
      fpkmIdx = header.findIndex(h => h.includes("fpkm") || h.includes("rpkm"));
      cntIdx  = header.findIndex(h => h.includes("count") || h.includes("reads") || h.includes("expected"));
      nameIdx = header.findIndex(h => h.includes("gene_name") || h.includes("symbol") || h.includes("name"));
      l2fcIdx = header.findIndex(h => h === "log2foldchange" || h === "log2fc" || h === "logfc" || h === "lfc");
      padjIdx = header.findIndex(h => h === "padj" || h === "fdr" || h === "adj.pvalue");
      pvalIdx = header.findIndex(h => h === "pvalue" || h === "p.value" || h === "pval");
      continue;
    }

    const gene_id = cleanGeneId(cols[0] || "");
    if (!gene_id || gene_id.toLowerCase() === "gene_id") continue;

    const log2fc = l2fcIdx > 0 ? safeFloat(cols[l2fcIdx]) : undefined;
    genes.push({
      gene_id,
      gene_name:  nameIdx > 0 ? cols[nameIdx]?.trim().replace(/"/g, "") || undefined : undefined,
      tpm:        tpmIdx  > 0 ? safeFloat(cols[tpmIdx])  : undefined,
      fpkm:       fpkmIdx > 0 ? safeFloat(cols[fpkmIdx]) : undefined,
      raw_count:  cntIdx  > 0 ? safeFloat(cols[cntIdx])  : undefined,
      log2fc,
      fold_change: log2fc !== undefined ? Math.pow(2, Math.abs(log2fc)) * (log2fc < 0 ? -1 : 1) : undefined,
      pvalue: pvalIdx > 0 ? safeFloat(cols[pvalIdx]) : undefined,
      padj:   padjIdx > 0 ? safeFloat(cols[padjIdx]) : undefined,
    });
  }
  return genes;
}

function parseCountMatrix(lines: string[], delim: string): RawGeneEntry[] {
  // Most generic: first col = gene id, remaining cols = sample counts
  // If multiple samples: use the first sample column
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const cols = trimmed.split(delim).map(c => c.replace(/"/g, "").trim());

    if (!header.length) {
      header = cols;
      continue;
    }

    const gene_id = cleanGeneId(cols[0] || "");
    if (!gene_id || gene_id.toLowerCase() === "gene_id") continue;

    // Use first numeric column after gene_id as raw_count
    let raw_count: number | undefined;
    for (let i = 1; i < cols.length; i++) {
      const v = safeFloat(cols[i]);
      if (v !== undefined) { raw_count = v; break; }
    }

    genes.push({ gene_id, raw_count });
  }
  return genes;
}

// ─────────────────────────────────────────────────────────────
// Expression level classification
// ─────────────────────────────────────────────────────────────

/**
 * Classify expression level.
 *
 * Priority order:
 * 1. DESeq2 / edgeR output: use |log2FC| + padj thresholds (most reliable).
 *    Standard cutoffs: |log2FC| ≥ 1 (2-fold) and padj < 0.05.
 * 2. TPM or FPKM from quantification tools.
 * 3. Raw counts as a fallback.
 */
export function classifyExpression(gene: RawGeneEntry): "high" | "normal" | "low" | "silenced" | "unknown" {
  // ── Path 1: DE-aware (log2FC + padj) ──────────────────────────
  if (gene.log2fc !== undefined) {
    const sig = gene.padj === undefined || gene.padj < 0.05;
    const absL2fc = Math.abs(gene.log2fc);
    if (sig) {
      if (absL2fc >= 1) return gene.log2fc > 0 ? "high" : "low";
      // Statistically significant but small change — still flag
      if (absL2fc >= 0.5) return gene.log2fc > 0 ? "high" : "low";
    }
    // Not significant — treat as normal regardless of fold-change noise
    return "normal";
  }

  // ── Path 2: TPM / FPKM thresholds ─────────────────────────────
  const val = gene.tpm ?? gene.fpkm;
  if (val !== undefined) {
    if (val < 0.1)   return "silenced";
    if (val < 1)     return "low";
    if (val <= 100)  return "normal";
    return "high";
  }

  // ── Path 3: Raw count fallback ─────────────────────────────────
  const cnt = gene.raw_count;
  if (cnt !== undefined) {
    if (cnt === 0)    return "silenced";
    if (cnt < 10)     return "low";
    if (cnt <= 1000)  return "normal";
    return "high";
  }

  return "unknown";
}

// ─────────────────────────────────────────────────────────────
// Main parse entry point
// ─────────────────────────────────────────────────────────────

export function parseRnaFile(fileContent: string | Buffer, fileName?: string): RnaParseResult {
  const warnings: string[] = [];

  // ── Handle .gz compressed files ──────────────────────────
  let textContent: string;
  if (Buffer.isBuffer(fileContent) && isGzipped(fileContent)) {
    try {
      textContent = decompressGzip(fileContent);
    } catch (err: any) {
      return { genes: [], total_genes: 0, format_detected: 'unknown', warnings: [err.message] };
    }
  } else {
    textContent = fileContent as string;
  }

  const lines = textContent.split("\n");
  const firstLines = lines.slice(0, 20);

  const format = detectFormat(firstLines);
  const delim  = detectDelimiter(
    firstLines.find(l => l.trim() && !l.startsWith("!") && !l.startsWith("#")) || "\t"
  );

  let genes: RawGeneEntry[] = [];
  let sample_name: string | undefined;

  try {
    switch (format) {
      case "salmon_sf":
        genes = parseSalmonSf(lines, delim);
        break;
      case "rsem":
        genes = parseRsem(lines, delim);
        break;
      case "deseq2":
        genes = parseDeseq2(lines, delim);
        break;
      case "edger":
        genes = parseEdger(lines, delim);
        break;
      case "featurecounts":
        genes = parseFeatureCounts(lines, delim);
        break;
      case "geo_series_matrix": {
        const result = parseGeoSeriesMatrix(lines);
        genes       = result.genes;
        sample_name = result.sample_name || undefined;
        break;
      }
      case "tpm_table":
        genes = parseTpmTable(lines, delim);
        break;
      default:
        genes = parseCountMatrix(lines, delim);
    }
  } catch (err: any) {
    warnings.push(`Parser error (${format}): ${err.message}. Falling back to count matrix parser.`);
    genes = parseCountMatrix(lines, delim);
  }

  // Deduplicate by gene_id (keep highest TPM/count)
  const seen = new Map<string, RawGeneEntry>();
  for (const g of genes) {
    if (!g.gene_id) continue;
    const existing = seen.get(g.gene_id);
    if (!existing) {
      seen.set(g.gene_id, g);
    } else {
      const newVal = g.tpm ?? g.raw_count ?? 0;
      const oldVal = existing.tpm ?? existing.raw_count ?? 0;
      if (newVal > oldVal) seen.set(g.gene_id, g);
    }
  }

  const deduped = Array.from(seen.values());

  if (deduped.length === 0) {
    warnings.push("No gene entries could be parsed from this file. Check the format.");
  }

  if (!sample_name && fileName) {
    sample_name = fileName.replace(/\.[^.]+$/, "").replace(/[_-]/g, " ");
  }

  return {
    genes:           deduped,
    total_genes:     deduped.length,
    format_detected: format,
    sample_name,
    warnings,
  };
}

// ─────────────────────────────────────────────────────────────
// Compute summary stats from parsed genes
// ─────────────────────────────────────────────────────────────

export function computeRnaSummary(genes: RawGeneEntry[]) {
  let upregulated   = 0;
  let downregulated = 0;
  let silenced      = 0;
  let normal        = 0;
  let significant   = 0; // padj < 0.05 (DE-tested genes only)

  for (const g of genes) {
    const level = classifyExpression(g);
    if (level === "high")          upregulated++;
    else if (level === "low")      downregulated++;
    else if (level === "silenced") silenced++;
    else if (level === "normal")   normal++;

    if (g.padj !== undefined && g.padj < 0.05) significant++;
  }

  return { total_genes: genes.length, upregulated, downregulated, silenced, normal, significant };
}

// ─────────────────────────────────────────────────────────────
// Select top genes for AI analysis (token-budget aware)
// ─────────────────────────────────────────────────────────────

/**
 * Strategy:
 *  - DE files (padj available): send ALL statistically significant genes
 *    (padj < 0.05) with no cap, then pad with up to `expressionOnlyFallback`
 *    of the most informative non-significant genes so the AI still has
 *    context about the broader expression landscape.
 *  - Expression-only files (no padj): fall back to the original top-N by
 *    TPM/count signal, capped at `expressionOnlyCap`.
 */
export function selectTopGenesForAI(
  genes: RawGeneEntry[],
  expressionOnlyCap    = 150,
  expressionOnlyFallback = 50,  // extra non-sig genes appended to DE selections
): RawGeneEntry[] {
  const hasDe = genes.some(g => g.padj !== undefined);

  if (hasDe) {
    // ── DE mode: all significant genes + top non-significant padding ──
    const sigGenes = genes
      .filter(g => g.padj !== undefined && g.padj < 0.05)
      .sort((a, b) => Math.abs(b.log2fc ?? 0) - Math.abs(a.log2fc ?? 0));

    const sigIds = new Set(sigGenes.map(g => g.gene_id));

    // Top non-significant genes by |log2FC| as context padding
    const nonsigGenes = genes
      .filter(g => !sigIds.has(g.gene_id))
      .sort((a, b) => Math.abs(b.log2fc ?? b.tpm ?? b.raw_count ?? 0) -
                      Math.abs(a.log2fc ?? a.tpm ?? a.raw_count ?? 0))
      .slice(0, expressionOnlyFallback);

    return [...sigGenes, ...nonsigGenes];
  }

  // ── Expression-only mode: top-N by signal ──────────────────────
  const priority = { high: 0, low: 1, silenced: 2, normal: 3, unknown: 4 };
  return [...genes]
    .sort((a, b) => {
      const aLevel = classifyExpression(a);
      const bLevel = classifyExpression(b);
      const pDiff = (priority[aLevel] ?? 4) - (priority[bLevel] ?? 4);
      if (pDiff !== 0) return pDiff;
      const aVal = a.tpm ?? a.fpkm ?? a.raw_count ?? 0;
      const bVal = b.tpm ?? b.fpkm ?? b.raw_count ?? 0;
      return bVal - aVal;
    })
    .slice(0, expressionOnlyCap);
}
