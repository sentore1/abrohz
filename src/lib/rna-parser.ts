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
  /** Fold-change if the file includes a comparison column */
  fold_change?: number;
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

function parseTpmTable(lines: string[], delim: string): RawGeneEntry[] {
  // Generic: first col = gene id, then TPM/FPKM/count columns
  // Auto-detect which column to use
  const genes: RawGeneEntry[] = [];
  let header: string[] = [];
  let tpmIdx = -1, fpkmIdx = -1, cntIdx = -1, nameIdx = -1;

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
      continue;
    }

    const gene_id = cleanGeneId(cols[0] || "");
    if (!gene_id || gene_id.toLowerCase() === "gene_id") continue;

    genes.push({
      gene_id,
      gene_name:  nameIdx > 0 ? cols[nameIdx]?.trim().replace(/"/g, "") || undefined : undefined,
      tpm:        tpmIdx  > 0 ? safeFloat(cols[tpmIdx])  : undefined,
      fpkm:       fpkmIdx > 0 ? safeFloat(cols[fpkmIdx]) : undefined,
      raw_count:  cntIdx  > 0 ? safeFloat(cols[cntIdx])  : undefined,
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
 * Classify expression level based on TPM (preferred) or raw count.
 * Thresholds follow common RNA-Seq conventions:
 *   TPM < 0.1   → silenced
 *   TPM 0.1–1   → low
 *   TPM 1–100   → normal
 *   TPM > 100   → high
 */
export function classifyExpression(gene: RawGeneEntry): "high" | "normal" | "low" | "silenced" | "unknown" {
  const val = gene.tpm ?? gene.fpkm;
  if (val !== undefined) {
    if (val < 0.1)   return "silenced";
    if (val < 1)     return "low";
    if (val <= 100)  return "normal";
    return "high";
  }
  // Fall back to raw_count with looser thresholds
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

  for (const g of genes) {
    const level = classifyExpression(g);
    if (level === "high")     upregulated++;
    else if (level === "low") downregulated++;
    else if (level === "silenced") silenced++;
    else if (level === "normal")   normal++;
  }

  return { total_genes: genes.length, upregulated, downregulated, silenced, normal };
}

// ─────────────────────────────────────────────────────────────
// Select top genes for AI analysis (token-budget aware)
// ─────────────────────────────────────────────────────────────

export function selectTopGenesForAI(
  genes: RawGeneEntry[],
  maxGenes = 150
): RawGeneEntry[] {
  // Sort: high expression first, then by absolute TPM/count
  const sorted = [...genes].sort((a, b) => {
    const aVal = a.tpm ?? a.fpkm ?? a.raw_count ?? 0;
    const bVal = b.tpm ?? b.fpkm ?? b.raw_count ?? 0;
    const aLevel = classifyExpression(a);
    const bLevel = classifyExpression(b);
    // Prioritise non-normal genes
    const priority = { high: 0, low: 1, silenced: 2, normal: 3, unknown: 4 };
    const pDiff = (priority[aLevel] ?? 4) - (priority[bLevel] ?? 4);
    if (pDiff !== 0) return pDiff;
    return bVal - aVal;
  });
  return sorted.slice(0, maxGenes);
}
