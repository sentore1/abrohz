import { Router, Request, Response } from 'express';
import { cacheGet, cacheSet, cacheMGet } from '../db/redis';
import { queryVariantsBatch, queryVariantsByGene } from '../db/clickhouse';
import { processInParallelAuto, chunkArray } from '../utils/parallel-processor';

const router = Router();

// ---------------------------------------------------------------
// POST /api/variants/batch
// Main endpoint — looks up many rsIDs at once
// Called by 4DNA's analyze-dna route
// ---------------------------------------------------------------
router.post('/batch', async (req: Request, res: Response) => {
  const start = Date.now();

  const { rsids } = req.body as { rsids: string[] };

  if (!Array.isArray(rsids) || rsids.length === 0) {
    return res.status(400).json({ error: 'rsids array is required' });
  }

  if (rsids.length > 50000) {
    return res.status(400).json({ error: 'Maximum 50,000 rsIDs per request' });
  }

  try {
    // Step 1: Check Redis cache for all rsIDs at once (microseconds)
    const cacheKeys = rsids.map(id => `v:${id}`);
    const cached    = await cacheMGet(cacheKeys);

    const found: any[]  = [];
    const cacheMisses: string[] = [];

    cached.forEach((val, i) => {
      if (val) {
        found.push(JSON.parse(val));
      } else {
        cacheMisses.push(rsids[i]);
      }
    });

    // Step 2: Query ClickHouse for cache misses (PARALLEL + MUCH FASTER!)
    let dbResults: any[] = [];

    if (cacheMisses.length > 0) {
      // Parse rsIDs into numeric parts for the compressed lookup
      const parsed = cacheMisses.map(id => parseRsId(id)).filter(Boolean) as ParsedRsId[];

      if (parsed.length > 0) {
        const nums = parsed.map(p => p.num);

        // Use parallel processing for large batches (>10K variants)
        if (nums.length > 10000) {
          console.log(`[Parallel] Processing ${nums.length.toLocaleString()} variants in parallel...`);
          
          // Process in parallel batches
          const results = await processInParallelAuto(
            nums,
            50000, // 50K variants per batch
            async (batch) => {
              return await queryVariantsBatch(batch);
            },
            true // Show progress
          );

          // Flatten results
          dbResults = results.flat();
        } else {
          // Small batches - process normally
          dbResults = await queryVariantsBatch(nums);
        }

        // Cache each result for 24 hours
        const cachePromises = dbResults.map(row => 
          cacheSet(`v:${row.rsid}`, JSON.stringify(row), 86400)
        );
        await Promise.all(cachePromises);

        found.push(...dbResults);
      }
    }

    // Step 3: Identify novel variants (not found anywhere)
    const foundSet = new Set(found.map((v: any) => v.rsid?.toLowerCase()));
    const novel    = rsids.filter(id => !foundSet.has(id.toLowerCase()));

    const elapsed = Date.now() - start;

    return res.json({
      found,
      novel,
      stats: {
        requested:    rsids.length,
        found:        found.length,
        novel:        novel.length,
        cache_hits:   rsids.length - cacheMisses.length,
        db_hits:      dbResults.length,
        elapsed_ms:   elapsed,
      },
    });

  } catch (err: any) {
    console.error('Batch lookup error:', err);
    return res.status(500).json({ error: 'Database query failed', detail: err.message });
  }
});

// ---------------------------------------------------------------
// GET /api/variants/:rsid
// Single variant lookup
// ---------------------------------------------------------------
router.get('/:rsid', async (req: Request, res: Response) => {
  const { rsid } = req.params;

  // Check cache first
  const cached = await cacheGet(`v:${rsid}`);
  if (cached) {
    return res.json({ source: 'cache', variant: JSON.parse(cached) });
  }

  const parsed = parseRsId(rsid);
  if (!parsed) {
    return res.status(400).json({ error: 'Invalid rsID format' });
  }

  try {
    // Use ClickHouse for single variant lookup (faster!)
    const results = await queryVariantsBatch([parsed.num]);

    if (results.length === 0) {
      return res.status(404).json({ found: false, rsid, novel: true });
    }

    const variant = results[0];
    await cacheSet(`v:${rsid}`, JSON.stringify(variant), 86400);

    return res.json({ source: 'database', variant });

  } catch (err: any) {
    console.error('Single lookup error:', err);
    return res.status(500).json({ error: 'Database query failed' });
  }
});

// ---------------------------------------------------------------
// GET /api/variants/gene/:symbol
// All variants for a gene (useful for gene-level reporting)
// ---------------------------------------------------------------
router.get('/gene/:symbol', async (req: Request, res: Response) => {
  const { symbol } = req.params;

  try {
    // Use ClickHouse for gene lookup (faster!)
    const variants = await queryVariantsByGene(symbol, 1000);

    return res.json({ gene: symbol, variants, count: variants.length });

  } catch (err: any) {
    console.error('Gene lookup error:', err);
    return res.status(500).json({ error: 'Database query failed' });
  }
});

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------

interface ParsedRsId {
  prefix: string;
  num:    bigint;
}

interface VariantRow {
  rsid:                 string;
  chromosome:           string;
  position:             number;
  ref_allele:           string;
  alt_allele:           string;
  gene_symbol:          string;
  clinical_significance:string;
  risk_level:           string;
  primary_condition:    string;
  allele_frequency:     number;
  drug_response:        any;
  ai_summary:           string;
  ai_categories:        string;
  data_source:          string;
}

function parseRsId(rsid: string): ParsedRsId | null {
  if (!rsid) return null;
  const clean = rsid.trim().toLowerCase();

  // rs429358 → prefix='rs', num=429358
  const rsMatch = clean.match(/^(rs)(\d+)$/);
  if (rsMatch) return { prefix: 'rs', num: BigInt(rsMatch[2]) };

  // i1234567 → prefix='i', num=1234567 (Illumina format)
  const iMatch = clean.match(/^(i)(\d+)$/);
  if (iMatch) return { prefix: 'i', num: BigInt(iMatch[2]) };

  // Bare number
  const numMatch = clean.match(/^(\d+)$/);
  if (numMatch) return { prefix: 'rs', num: BigInt(numMatch[1]) };

  return null;
}

export default router;
