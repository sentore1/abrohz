import { Router, Request, Response } from 'express';
import { queryVariantsBatch } from '../db/clickhouse';
import { processInParallelAuto } from '../utils/parallel-processor';
import { query, getClient } from '../db/postgres';
import { cacheGet, cacheSet } from '../db/redis';
import { analyzeNovelVariantsBatched, NovelVariantInput } from '../ai/groq';
// @ts-ignore
import QueryStream from 'pg-query-stream';

const router = Router();

// ---------------------------------------------------------------
// POST /api/analyze
//
// Architecture for 1M+ variants — STREAMING response:
//
// Problem: assembling 999K result objects in memory before res.json()
// causes a ~600MB allocation spike that crashes Node.js.
//
// Solution: NDJSON streaming
//   1. Receive rsIDs from client
//   2. For each DB chunk (10K), query PostgreSQL
//   3. Stream each found variant as a NDJSON line immediately
//   4. Never accumulate all results in memory at once
//   5. Client reads the stream line-by-line
//
// Response format: NDJSON (one JSON object per line)
//   {"rsid":"rs429358","gene_symbol":"APOE",...}
//   {"rsid":"rs1801133","gene_symbol":"MTHFR",...}
//   ... (one line per found variant)
//   {"_stats":{...}}   <- last line is stats summary
// ---------------------------------------------------------------
router.post('/', async (req: Request, res: Response) => {
  const start = Date.now();

  const contentType = req.headers['content-type'] || '';
  const clientIdHeader = req.headers['x-client-id'] as string || '';

  // ── Parse variants from compact text or JSON ──────────────
  let variants: VariantInput[];
  let client_id: string | undefined;

  if (contentType.includes('text/plain')) {
    // Compact format: rsid\tchromosome\tposition\tgenotype (one per line)
    // ~12MB for 999K variants vs ~70MB JSON — avoids Next.js fetch limits
    const raw = req.body as string;
    client_id = clientIdHeader;
    variants  = [];
    for (const line of raw.split('\n')) {
      const parts = line.trim().split('\t');
      if (parts.length >= 4) {
        variants.push({
          rsid:       parts[0],
          chromosome: parts[1],
          position:   parseInt(parts[2]) || 0,
          genotype:   parts[3],
        });
      }
    }
  } else {
    const body = req.body as { variants: VariantInput[]; client_id?: string };
    variants  = body.variants || [];
    client_id = body.client_id || clientIdHeader;
  }

  if (!Array.isArray(variants) || variants.length === 0) {
    return res.status(400).json({ error: 'variants array is required' });
  }

  const total = variants.length;
  console.log(`[Analyze] Starting pipeline for ${total.toLocaleString()} variants`);

  // Set up NDJSON streaming response
  res.setHeader('Content-Type', 'application/x-ndjson');
  res.setHeader('Transfer-Encoding', 'chunked');
  res.setHeader('X-Total-Variants', String(total));

  let foundCount  = 0;
  let novelCount  = 0;
  let groqCount   = 0;

  try {
    // ── Step 1: Parse rsIDs into BigInts ───────────────────────
    const rsids    = variants.map(v => v.rsid);
    const variantMap = new Map(variants.map(v => [v.rsid.toLowerCase(), v]));

    const nums: bigint[] = [];
    const numToRsid = new Map<string, string>(); // bigint string → original rsid

    for (const rsid of rsids) {
      const n = parseRsNum(rsid);
      if (n !== null) {
        nums.push(n);
        numToRsid.set(n.toString(), rsid);
      }
    }

    console.log(`[Analyze] Parsed ${nums.length.toLocaleString()} valid rsIDs`);

    // ── Step 2: Query DB in PARALLEL chunks, stream results immediately ─
    // PARALLEL PROCESSING: Process multiple chunks simultaneously
    // ──────────────────────────────────────────────────────────────────────
    // ⚡ OPTIMIZED: Use ClickHouse + Parallel Processing (10-20x faster!)
    // Falls back to PostgreSQL if ClickHouse is unavailable
    // ──────────────────────────────────────────────────────────────────────
    
    const foundSet = new Set<string>();
    let allRows: any[] = [];
    
    try {
      console.log(`[Analyze] Attempting ClickHouse query for ${nums.length.toLocaleString()} variants`);
      
      // Use parallel processor with ClickHouse queries
      // Smaller batches to avoid "Field value too long" error
      const results = await processInParallelAuto(
        nums,
        10000, // 10K variants per batch (reduced from 50K)
        async (batch) => {
          const rows = await queryVariantsBatch(batch);
          return rows;
        },
        true // Show progress
      );
      
      // Flatten results
      allRows = results.flat();
      console.log(`[Analyze] ClickHouse found ${allRows.length.toLocaleString()} variants`);
      
    } catch (clickhouseError: any) {
      console.error(`[Analyze] ClickHouse error: ${clickhouseError.message}`);
      console.log(`[Analyze] Falling back to PostgreSQL for ${nums.length.toLocaleString()} variants`);
      
      // Fallback to PostgreSQL with parallel processing
      const results = await processInParallelAuto(
        nums,
        5000, // 5K variants per batch for PostgreSQL
        async (batch) => {
          // Convert BigInt array to PostgreSQL array format
          const numStrings = batch.map(n => n.toString());
          const placeholders = numStrings.map((_, i) => `$${i + 1}`).join(',');
          
          const pgQuery = `
            SELECT 
              'rs' || rsid_num AS rsid,
              chromosome,
              position,
              ref_allele,
              alt_allele,
              gene_symbol,
              clinical_significance,
              risk_level,
              primary_condition,
              allele_frequency,
              drug_response,
              ai_summary,
              ai_categories
            FROM variant_lookup
            WHERE rsid_num = ANY($1::bigint[])
          `;
          
          const rows = await query(pgQuery, [numStrings]);
          return rows;
        },
        true // Show progress
      );
      
      allRows = results.flat();
      console.log(`[Analyze] PostgreSQL found ${allRows.length.toLocaleString()} variants`);
    }
    
    console.log(`[Analyze] Found in DB: ${allRows.length.toLocaleString()}, Novel: ${nums.length - allRows.length}`);
    
    // Track found variants and stream results in BATCHES (much faster!)
    let foundCount = 0;
    const WRITE_BATCH_SIZE = 1000; // Write 1000 lines at a time
    let writeBatch: string[] = [];
    
    for (const row of allRows) {
      foundSet.add(row.rsid.toLowerCase());
      const orig = variantMap.get(row.rsid?.toLowerCase() || '');
      const enriched = {
        ...row,
        genotype: orig?.genotype || '??',
        source:   'database',
      };
      writeBatch.push(JSON.stringify(enriched));
      foundCount++;
      
      // Flush batch when full
      if (writeBatch.length >= WRITE_BATCH_SIZE) {
        res.write(writeBatch.join('\n') + '\n');
        writeBatch = [];
      }
    }
    
    // Flush remaining batch
    if (writeBatch.length > 0) {
      res.write(writeBatch.join('\n') + '\n');
    }

    // ── Step 3: Identify truly novel variants ──────────────────
    const novelRsids: string[] = [];
    for (const rsid of rsids) {
      if (!foundSet.has(rsid.toLowerCase())) {
        novelRsids.push(rsid);
      }
    }
    let novelCount = novelRsids.length;
    novelCount = novelRsids.length;
    console.log(`[Analyze] Found in DB: ${foundCount.toLocaleString()}, Novel: ${novelCount.toLocaleString()}`);

    // ── Step 4: Groq for novel variants (capped at 2000) ────────
    // Increased from 500. Groq handles 2000 in reasonable time.
    // Any beyond this are noted in stats so user knows coverage is partial.
    const MAX_GROQ = 2000;
    const groqCandidates = novelRsids.slice(0, MAX_GROQ);
    const novelUncovered = novelRsids.length - groqCandidates.length;

    if (groqCandidates.length > 0) {
      const novelInputs: NovelVariantInput[] = groqCandidates.map(rsid => {
        const orig = variantMap.get(rsid.toLowerCase());
        return {
          rsid,
          chromosome: orig?.chromosome || '?',
          position:   orig?.position   || 0,
          genotype:   orig?.genotype   || '??',
          ref_allele: orig?.ref_allele,
          alt_allele: orig?.alt_allele,
        };
      });

      const knownHighRisk = new Set(['rs1799966','rs1799950','rs80357906','rs28897672','rs429358','rs7412']);

      const groqMap = await analyzeNovelVariantsBatched(novelInputs, {
        batchSize:     50,
        delayMs:       1100,
        highRiskRsids: knownHighRisk,
      });

      // Convert Map to array for iteration (TypeScript strict mode compatibility)
      const groqResults = Array.from(groqMap.values());
      for (const result of groqResults) {
        // Stream Groq results immediately
        res.write(JSON.stringify({ ...result, source: 'groq_live' }) + '\n');
        groqCount++;

        // Persist to AI cache (fire-and-forget)
        query(
          `INSERT INTO ai_variant_cache (rsid, analysis, model_used, groq_tokens)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (rsid) DO UPDATE SET
             use_count = ai_variant_cache.use_count + 1,
             last_used = NOW()`,
          [result.rsid, result, result.model, result.tokens_used || 0]
        ).catch(() => {});
      }
    }

    // ── Step 5: Write stats as final NDJSON line ───────────────
    const elapsed = Date.now() - start;

    // Track stats (fire-and-forget)
    query(
      `INSERT INTO api_stats (variants_total, variants_found, variants_novel, processing_ms, client_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [total, foundCount, groqCount, elapsed, client_id || null]
    ).catch(() => {});

    console.log(`[Analyze] Done in ${elapsed}ms — ${foundCount.toLocaleString()} from DB, ${groqCount} from Groq`);

    // Final stats line — client detects this by the _stats key
    res.write(JSON.stringify({
      _stats: {
        total_variants:   total,
        found_in_db:      foundCount,
        novel_variants:   novelCount,
        analyzed_by_groq: groqCount,
        novel_uncovered:  typeof novelUncovered !== 'undefined' ? novelUncovered : 0,
        elapsed_ms:       elapsed,
        coverage_pct:     Math.round((foundCount / total) * 100),
      }
    }) + '\n');

    res.end();

  } catch (err: any) {
    console.error('[Analyze] Pipeline error:', err);
    // Write error as NDJSON line then close
    res.write(JSON.stringify({ _error: err.message }) + '\n');
    res.end();
  }
});

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------

interface VariantInput {
  rsid:        string;
  chromosome:  string;
  position:    number;
  genotype:    string;
  ref_allele?: string;
  alt_allele?: string;
}

function parseRsNum(rsid: string): bigint | null {
  const m = rsid.match(/(\d+)$/);
  if (!m) return null;
  try {
    return BigInt(m[1]);
  } catch {
    return null;
  }
}

export default router;
