/**
 * FASTQ Parser
 * Parses raw sequencer output (FASTQ format)   Illumina, Oxford Nanopore, PacBio.
 * Calculates QC metrics, quality scores, and validates file structure.
 *
 * FASTQ format (4 lines per read):
 *   Line 1: @<instrument>:<run>:<flowcell>:<lane>:<tile>:<x>:<y> <read>:<filtered>:<control>:<index>
 *   Line 2: Raw sequence (ACGTN)
 *   Line 3: + (optionally with header repeat)
 *   Line 4: Quality scores (Phred+33 encoded ASCII)
 */

export interface FastqRead {
  id:           string;         // Full header line (without @)
  instrument:   string;
  run:          string;
  flowcell:     string;
  lane:         string;
  tile:         string;
  xCoord:       string;
  yCoord:       string;
  sequence:     string;        // ACGTN only
  quality:      string;        // Raw Phred+33 ASCII
  length:       number;
  avgQuality:   number;        // Mean Phred score
  readNumber:   number;        // 1 or 2 (paired-end)
  isFiltered:   boolean;
  indexSequence:string | null;
}

export interface FastqParseResult {
  reads:        FastqRead[];
  totalReads:   number;
  totalBases:   number;
  avgReadLength:number;
  avgQuality:   number;
  q30Percentage:number;        // % bases with Q >= 30
  gcContent:    number;        // GC% (0-100)
  format:       'illumina' | 'nanopore' | 'pacbio' | 'generic';
  warnings:     string[];
}

// ─────────────────────────────────────────────────────────────
// Phred score helpers
// ─────────────────────────────────────────────────────────────

/** Decode Phred+33 ASCII quality string to numeric scores */
function decodeQuality(qual: string): number[] {
  return Array.from(qual).map(c => c.charCodeAt(0) - 33);
}

/** Calculate average Phred score from a quality string */
function avgPhred(qual: string): number {
  if (!qual) return 0;
  let sum = 0;
  for (let i = 0; i < qual.length; i++) {
    sum += qual.charCodeAt(i) - 33;
  }
  return Math.round((sum / qual.length) * 10) / 10;
}

/** Count Q30 bases (Phred >= 30) */
function countQ30(qual: string): number {
  let count = 0;
  for (let i = 0; i < qual.length; i++) {
    if (qual.charCodeAt(i) - 33 >= 30) count++;
  }
  return count;
}

/** Calculate GC content of a sequence */
function gcContent(seq: string): number {
  if (!seq) return 0;
  let gc = 0;
  for (const b of seq) {
    if (b === 'G' || b === 'C' || b === 'g' || b === 'c') gc++;
  }
  return Math.round((gc / seq.length) * 1000) / 10;
}

// ─────────────────────────────────────────────────────────────
// Header parser   Illumina format
// ─────────────────────────────────────────────────────────────

interface IlluminaHeader {
  instrument:    string;
  run:           string;
  flowcell:      string;
  lane:          string;
  tile:          string;
  xCoord:        string;
  yCoord:        string;
  readNumber:    number;
  isFiltered:    boolean;
  control:       string;
  indexSequence: string | null;
}

function parseIlluminaHeader(header: string): IlluminaHeader | null {
  // @EAS139:136:FC706VJ:2:2104:15343:197393 1:Y:18:ATCACG
  // @<instrument>:<run>:<flowcell>:<lane>:<tile>:<x>:<y> <read>:<filtered>:<control>:<index>
  const parts = header.split(':');
  if (parts.length < 7) return null;

  // Space-separated section after the 7th colon part
  const lastPart = parts[6] || '';
  const spaceParts = lastPart.split(/\s+/);
  const readInfo = spaceParts[1] || '1:Y:0:';

  const [readNum, filtered, control, index] = readInfo.split(':');

  return {
    instrument:     parts[0] || '',
    run:             parts[1] || '',
    flowcell:        parts[2] || '',
    lane:            parts[3] || '',
    tile:            parts[4] || '',
    xCoord:          parts[5] || '',
    yCoord:          spaceParts[0] || parts[6] || '',
    readNumber:      parseInt(readNum) || 1,
    isFiltered:      filtered === 'Y',
    control:         control || '0',
    indexSequence:   index || null,
  };
}

function detectFormat(header: string): 'illumina' | 'nanopore' | 'pacbio' | 'generic' {
  // Illumina: @INSTRUMENT:RUN:FLOWCELL:LANE:TILE:X:Y READ:FILTERED:CONTROL:INDEX
  if (/^@\w+:\d+:\w+:\d+:\d+:\d+:\d+\s/.test(header)) return 'illumina';
  // Nanopore: @read_id runid=... sampleid=... read=... ch=... start_time=...
  if (/runid=|start_time=/i.test(header)) return 'nanopore';
  // PacBio: @m<movie_id>/<hole_number>/<zmw>/<subread>
  if (/^@m\d/.test(header) || /\/\d+\/\d+\/[cs]/.test(header)) return 'pacbio';
  return 'generic';
}

// ─────────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────────

const VALID_BASES = /^[ACGTNacgtn]+$/;

export interface FastqValidationResult {
  valid:       boolean;
  totalReads:  number;
  validReads:   number;
  invalidReads: number;
  errors:      string[];
  qcMetrics:   {
    avgReadLength: number;
    avgQuality:    number;
    q30Percentage: number;
    gcContent:     number;
    totalBases:    number;
  };
}

/**
 * Validate a FASTQ file content   checks structure, sequence validity,
 * quality encoding, and computes QC metrics.
 * @param content Raw FASTQ file content
 * @param maxReads Maximum reads to parse (default 100000 for QC check)
 */
export function validateFastq(content: string, maxReads = 100000): FastqValidationResult {
  const errors: string[] = [];
  const lines = content.split('\n');
  let validReads = 0;
  let invalidReads = 0;
  let totalBases = 0;
  let totalQualitySum = 0;
  let totalQ30Bases = 0;
  let totalGc = 0;

  let i = 0;
  while (i + 3 < lines.length && validReads + invalidReads < maxReads) {
    const line1 = (lines[i] || '').trim();
    const line2 = (lines[i + 1] || '').trim();
    const line3 = (lines[i + 2] || '').trim();
    const line4 = (lines[i + 3] || '').trim();

    // Line 1 must start with @
    if (!line1.startsWith('@')) {
      errors.push(`Line ${i + 1}: Expected '@' header, got: ${line1.substring(0, 50)}`);
      invalidReads++;
      i += 4;
      continue;
    }

    // Line 3 must start with +
    if (!line3.startsWith('+')) {
      errors.push(`Line ${i + 3}: Expected '+' separator, got: ${line3.substring(0, 50)}`);
      invalidReads++;
      i += 4;
      continue;
    }

    // Sequence must be valid bases
    if (!VALID_BASES.test(line2)) {
      errors.push(`Line ${i + 2}: Invalid bases in sequence (non-ACGTN chars)`);
      invalidReads++;
      i += 4;
      continue;
    }

    // Quality length must match sequence length
    if (line4.length !== line2.length) {
      errors.push(`Line ${i + 4}: Quality length (${line4.length}) != sequence length (${line2.length})`);
      invalidReads++;
      i += 4;
      continue;
    }

    // Valid read   accumulate QC
    validReads++;
    totalBases += line2.length;
    const avgQ = avgPhred(line4);
    totalQualitySum += avgQ * line2.length;
    totalQ30Bases += countQ30(line4);
    totalGc += gcContent(line2) * line2.length;

    i += 4;
  }

  const totalReadsCount = validReads + invalidReads;
  const valid = invalidReads === 0 || (invalidReads / Math.max(totalReadsCount, 1)) < 0.01;
  const avgReadLength = validReads > 0 ? Math.round(totalBases / validReads) : 0;

  return {
    valid,
    totalReads: totalReadsCount,
    validReads,
    invalidReads,
    errors: errors.slice(0, 20), // cap error messages
    qcMetrics: {
      avgReadLength,
      avgQuality:    totalBases > 0 ? Math.round((totalQualitySum / totalBases) * 10) / 10 : 0,
      q30Percentage: totalBases > 0 ? Math.round((totalQ30Bases / totalBases) * 1000) / 10 : 0,
      gcContent:     totalBases > 0 ? Math.round((totalGc / totalBases) * 10) / 10 : 0,
      totalBases,
    },
  };
}

// ─────────────────────────────────────────────────────────────
// Full parser
// ─────────────────────────────────────────────────────────────

/**
 * Parse a FASTQ file into structured reads with QC metrics.
 * @param content Raw FASTQ file content
 * @param maxReads Maximum reads to parse (default 1000000)
 */
export function parseFastq(content: string, maxReads = 1_000_000): FastqParseResult {
  const warnings: string[] = [];
  const lines = content.split('\n');
  const reads: FastqRead[] = [];
  let totalBases = 0;
  let totalQualitySum = 0;
  let totalQ30Bases = 0;
  let totalGc = 0;

  let format: 'illumina' | 'nanopore' | 'pacbio' | 'generic' = 'generic';
  let detected = false;

  let i = 0;
  while (i + 3 < lines.length && reads.length < maxReads) {
    const line1 = (lines[i] || '').trim();
    const line2 = (lines[i + 1] || '').trim();
    const line3 = (lines[i + 2] || '').trim();
    const line4 = (lines[i + 3] || '').trim();

    if (!line1.startsWith('@') || !line3.startsWith('+')) {
      i += 4;
      continue;
    }

    // Detect format from first read header
    if (!detected) {
      format = detectFormat(line1);
      detected = true;
    }

    const header = line1.substring(1); // strip @
    const illuminaHdr = parseIlluminaHeader(line1);

    const read: FastqRead = {
      id:         header,
      instrument: illuminaHdr?.instrument || '',
      run:        illuminaHdr?.run || '',
      flowcell:   illuminaHdr?.flowcell || '',
      lane:       illuminaHdr?.lane || '',
      tile:       illuminaHdr?.tile || '',
      xCoord:     illuminaHdr?.xCoord || '',
      yCoord:     illuminaHdr?.yCoord || '',
      sequence:   line2,
      quality:    line4,
      length:     line2.length,
      avgQuality: avgPhred(line4),
      readNumber: illuminaHdr?.readNumber || 1,
      isFiltered: illuminaHdr?.isFiltered || false,
      indexSequence: illuminaHdr?.indexSequence || null,
    };

    reads.push(read);
    totalBases += line2.length;
    totalQualitySum += read.avgQuality * line2.length;
    totalQ30Bases += countQ30(line4);
    totalGc += gcContent(line2) * line2.length;

    i += 4;
  }

  const avgReadLength = reads.length > 0 ? Math.round(totalBases / reads.length) : 0;

  if (reads.length === 0) {
    warnings.push('No valid FASTQ reads could be parsed from this file.');
  }
  if (reads.length >= maxReads) {
    warnings.push(`Reached max reads limit (${maxReads.toLocaleString()}). File may contain more reads.`);
  }

  return {
    reads,
    totalReads: reads.length,
    totalBases,
    avgReadLength,
    avgQuality:    totalBases > 0 ? Math.round((totalQualitySum / totalBases) * 10) / 10 : 0,
    q30Percentage: totalBases > 0 ? Math.round((totalQ30Bases / totalBases) * 1000) / 10 : 0,
    gcContent:     totalBases > 0 ? Math.round((totalGc / totalBases) * 10) / 10 : 0,
    format,
    warnings,
  };
}
