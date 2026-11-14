/**
 * dbSNP Integration
 * Verifies genetic variants against NCBI dbSNP database
 * Provides gene information, location, and population frequencies
 */

// ─────────────────────────────────────────────────────────────
// Retry helper with exponential backoff (same pattern as ClinVar)
// ─────────────────────────────────────────────────────────────

async function fetchWithRetry(url: string, maxRetries = 3, baseDelayMs = 1000): Promise<Response> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 429) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        console.warn(`[dbSNP] Rate limited. Waiting ${delay}ms (retry ${attempt + 1}/${maxRetries})`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      if (res.status >= 500) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      return res;
    } catch (err: any) {
      lastError = err;
      if (attempt < maxRetries - 1) {
        await new Promise(r => setTimeout(r, baseDelayMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError || new Error('Max retries exceeded');
}

export interface DbSNPResult {
  rsid: string;
  gene: string | null;
  geneId: string | null;
  chromosome: string | null;
  position: number | null;
  alleles: string[];
  ancestralAllele: string | null;
  maf: number | null; // Minor allele frequency
  mafAllele: string | null;
  clinicalSignificance: string[];
  verified: boolean;
  error?: string;
}

/**
 * Query dbSNP for a single variant
 */
export async function queryDbSNP(rsid: string): Promise<DbSNPResult | null> {
  try {
    console.log(`[dbSNP] Querying ${rsid}...`);
    
    // Remove 'rs' prefix if present
    const rsNumber = rsid.replace(/^rs/i, '');
    
    const url = `https://api.ncbi.nlm.nih.gov/variation/v0/refsnp/${rsNumber}`;
    
    const response = await fetchWithRetry(url);
    
    if (!response.ok) {
      if (response.status === 404) {
        console.log(`[dbSNP] ${rsid} not found in database`);
        return null;
      }
      console.error(`[dbSNP] Query failed for ${rsid}: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    const primaryData = data.primary_snapshot_data;
    
    if (!primaryData) {
      console.error(`[dbSNP] No primary data for ${rsid}`);
      return null;
    }
    
    // Extract gene information
    let gene: string | null = null;
    let geneId: string | null = null;
    
    const alleleAnnotations = primaryData.allele_annotations || [];
    if (alleleAnnotations.length > 0) {
      const assemblyAnnotation = alleleAnnotations[0].assembly_annotation || [];
      if (assemblyAnnotation.length > 0) {
        const genes = assemblyAnnotation[0].genes || [];
        if (genes.length > 0) {
          gene = genes[0].name || null;
          geneId = genes[0].id ? String(genes[0].id) : null;
        }
      }
    }
    
    // Extract position information
    let chromosome: string | null = null;
    let position: number | null = null;
    
    const placements = primaryData.placements_with_allele || [];
    if (placements.length > 0) {
      const placement = placements[0];
      
      // Extract chromosome
      const seqId = placement.seq_id || '';
      if (seqId.startsWith('NC_')) {
        // Parse chromosome from RefSeq ID (e.g., NC_000001.11 = chr1)
        const match = seqId.match(/NC_0+(\d+|X|Y)/);
        if (match) {
          chromosome = match[1];
        }
      }
      
      // Extract position
      const alleles = placement.alleles || [];
      if (alleles.length > 0 && alleles[0].allele?.spdi) {
        position = alleles[0].allele.spdi.position || null;
      }
    }
    
    // Extract alleles
    const alleles: string[] = [];
    const variantType = primaryData.variant_type || '';
    
    if (alleleAnnotations.length > 0) {
      alleleAnnotations.forEach((annotation: any) => {
        const frequencyData = annotation.frequency || [];
        frequencyData.forEach((freq: any) => {
          if (freq.allele && !alleles.includes(freq.allele)) {
            alleles.push(freq.allele);
          }
        });
      });
    }
    
    // Extract ancestral allele
    const ancestralAllele = primaryData.ancestral_allele || null;
    
    // Extract minor allele frequency (MAF)
    let maf: number | null = null;
    let mafAllele: string | null = null;
    
    if (alleleAnnotations.length > 0) {
      const frequencies = alleleAnnotations[0].frequency || [];
      if (frequencies.length > 0) {
        // Find the minor allele (lowest frequency that's not 0)
        let minFreq = 1;
        frequencies.forEach((freq: any) => {
          const alleleFreq = freq.allele_count && freq.total_count
            ? freq.allele_count / freq.total_count
            : null;
          
          if (alleleFreq && alleleFreq > 0 && alleleFreq < minFreq) {
            minFreq = alleleFreq;
            maf = alleleFreq;
            mafAllele = freq.allele || null;
          }
        });
      }
    }
    
    // Extract clinical significance
    const clinicalSignificance: string[] = [];
    const clinicalAssertions = primaryData.clinical_assertions || [];
    clinicalAssertions.forEach((assertion: any) => {
      if (assertion.clinical_significance) {
        clinicalSignificance.push(assertion.clinical_significance);
      }
    });
    
    const dbsnpResult: DbSNPResult = {
      rsid,
      gene,
      geneId,
      chromosome,
      position,
      alleles,
      ancestralAllele,
      maf,
      mafAllele,
      clinicalSignificance,
      verified: true
    };
    
    console.log(`[dbSNP] ✓ ${rsid}: ${gene || 'Unknown gene'} (chr${chromosome}:${position})`);
    return dbsnpResult;
    
  } catch (error) {
    console.error(`[dbSNP] Error querying ${rsid}:`, error);
    return {
      rsid,
      gene: null,
      geneId: null,
      chromosome: null,
      position: null,
      alleles: [],
      ancestralAllele: null,
      maf: null,
      mafAllele: null,
      clinicalSignificance: [],
      verified: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Query dbSNP for multiple variants with PARALLEL processing and rate limiting
 */
export async function queryDbSNPBatch(
  rsids: string[],
  onProgress?: (current: number, total: number) => void
): Promise<Map<string, DbSNPResult>> {
  const results = new Map<string, DbSNPResult>();
  
  console.log(`[dbSNP] Starting batch query for ${rsids.length} variants`);
  
  // OPTIMIZED: Process 3 variants in parallel
  const PARALLEL_REQUESTS = 3;
  const DELAY_BETWEEN_BATCHES = 600; // 600ms for 3 requests = ~2 requests/second (safe)
  
  for (let i = 0; i < rsids.length; i += PARALLEL_REQUESTS) {
    const batch = rsids.slice(i, i + PARALLEL_REQUESTS);
    
    // Query all variants in this batch in parallel
    const batchResults = await Promise.all(
      batch.map(rsid => queryDbSNP(rsid))
    );
    
    // Store results
    batchResults.forEach((result, index) => {
      if (result) {
        results.set(batch[index], result);
      }
    });
    
    // Report progress
    if (onProgress) {
      onProgress(Math.min(i + PARALLEL_REQUESTS, rsids.length), rsids.length);
    }
    
    // Rate limiting between batches (not between individual requests)
    if (i + PARALLEL_REQUESTS < rsids.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES));
    }
  }
  
  console.log(`[dbSNP] Batch complete: ${results.size}/${rsids.length} variants found`);
  return results;
}

/**
 * Get population frequency category
 */
export function getFrequencyCategory(maf: number | null): 'common' | 'uncommon' | 'rare' | 'unknown' {
  if (maf === null) return 'unknown';
  if (maf >= 0.05) return 'common'; // >5%
  if (maf >= 0.01) return 'uncommon'; // 1-5%
  return 'rare'; // <1%
}

/**
 * Format chromosome for display
 */
export function formatChromosome(chromosome: string | null): string {
  if (!chromosome) return 'Unknown';
  return `chr${chromosome}`;
}

/**
 * Format position for display
 */
export function formatPosition(chromosome: string | null, position: number | null): string {
  if (!chromosome || !position) return 'Unknown';
  return `chr${chromosome}:${position.toLocaleString()}`;
}
