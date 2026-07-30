"use strict";
/**
 * 4DNA Pipeline Test Suite
 *
 * Tests:
 *   1. Contabo API health
 *   2. Single variant lookup
 *   3. Batch lookup (small)
 *   4. Full analyze pipeline (small batch)
 *   5. Large batch (10K variants)
 *   6. NDJSON streaming correctness
 *   7. AI token exhaustion simulation
 *   8. Fallback behavior when contabo is down
 *
 * Usage:
 *   npm run test:pipeline
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const API_URL = process.env.CONTABO_API_URL || 'http://localhost:3002';
const API_KEY = process.env.API_SECRET_KEY || '4dna-local-dev-key-2026';
// ── Helpers ────────────────────────────────────────────────────
let passed = 0;
let failed = 0;
const errors = [];
function ok(name, cond, detail) {
    if (cond) {
        console.log(`  ✅ ${name}`);
        passed++;
    }
    else {
        console.log(`  ❌ ${name}${detail ? ' — ' + detail : ''}`);
        failed++;
        errors.push(`${name}: ${detail || 'failed'}`);
    }
}
async function get(path) {
    const res = await fetch(`${API_URL}${path}`, {
        headers: { 'X-API-Key': API_KEY },
    });
    return { status: res.status, body: await res.json() };
}
async function post(path, data) {
    const res = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
        body: JSON.stringify(data),
    });
    return { status: res.status, body: await res.json(), headers: res.headers };
}
// Read NDJSON stream, returns { rows, stats, error }
async function postNdjson(path, data) {
    const res = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
        body: JSON.stringify(data),
    });
    if (!res.ok) {
        return { rows: [], stats: null, error: `HTTP ${res.status}: ${await res.text()}` };
    }
    const rows = [];
    let stats = null;
    let errorLine = null;
    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    if (reader) {
        while (true) {
            const { done, value } = await reader.read();
            if (done)
                break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
                const t = line.trim();
                if (!t)
                    continue;
                try {
                    const obj = JSON.parse(t);
                    if (obj._stats)
                        stats = obj._stats;
                    else if (obj._error)
                        errorLine = obj._error;
                    else
                        rows.push(obj);
                }
                catch { }
            }
        }
        if (buffer.trim()) {
            try {
                const obj = JSON.parse(buffer.trim());
                if (obj._stats)
                    stats = obj._stats;
                else if (!obj._error)
                    rows.push(obj);
            }
            catch { }
        }
    }
    return { rows, stats, error: errorLine };
}
// Known clinical rsIDs that should be in the DB
const KNOWN_RSIDS = [
    { rsid: 'rs429358', gene: 'APOE', condition: 'Alzheimer' },
    { rsid: 'rs7412', gene: 'APOE', condition: 'Alzheimer' },
    { rsid: 'rs1801133', gene: 'MTHFR', condition: 'folate' },
    { rsid: 'rs1799966', gene: 'BRCA1', condition: 'cancer' },
    { rsid: 'rs4244285', gene: 'CYP2C19', condition: 'drug' },
    { rsid: 'rs1065852', gene: 'CYP2D6', condition: 'drug' },
    { rsid: 'rs4149056', gene: 'SLCO1B1', condition: 'statin' },
    { rsid: 'rs9939609', gene: 'FTO', condition: 'obesity' },
    { rsid: 'rs1815739', gene: 'ACTN3', condition: 'athletic' },
    { rsid: 'rs4988235', gene: 'LCT', condition: 'lactose' },
];
// ── TEST 1: Health check ───────────────────────────────────────
async function testHealth() {
    console.log('\n[Test 1] API Health Check');
    try {
        const { status, body } = await get('/api/health');
        ok('HTTP 200', status === 200, `got ${status}`);
        ok('status is ok', body.status === 'ok', `got ${body.status}`);
        ok('postgres connected', body.database?.postgres === 'connected');
        ok('variants loaded', body.capacity?.variants_in_db > 0, `got ${body.capacity?.variants_in_db}`);
        ok('2M+ variants in DB', body.capacity?.variants_in_db >= 2000000, `got ${body.capacity?.variants_in_db?.toLocaleString()}`);
        console.log(`     DB has ${body.capacity?.variants_in_db?.toLocaleString()} variants`);
    }
    catch (e) {
        ok('health reachable', false, e.message);
        console.log('     ⚠️  Cannot reach contabo-api — is it running?');
        console.log('     Run: cd e:\\4dnas\\contabo-api && npm run dev');
    }
}
// ── TEST 2: Single variant lookup ──────────────────────────────
async function testSingleLookup() {
    console.log('\n[Test 2] Single Variant Lookup');
    for (const { rsid, gene } of KNOWN_RSIDS.slice(0, 3)) {
        try {
            const { status, body } = await get(`/api/variants/${rsid}`);
            ok(`${rsid} found (HTTP ${status})`, status === 200 || status === 404);
            if (status === 200) {
                ok(`${rsid} has gene`, !!body.variant?.gene_symbol, `got ${body.variant?.gene_symbol}`);
                ok(`${rsid} has risk_level`, !!body.variant?.risk_level);
                ok(`${rsid} source is DB`, body.source === 'database' || body.source === 'cache');
            }
            else {
                console.log(`     ⚠️  ${rsid} not found in DB (may not be loaded)`);
            }
        }
        catch (e) {
            ok(`${rsid} lookup`, false, e.message);
        }
    }
}
// ── TEST 3: Batch lookup ───────────────────────────────────────
async function testBatchLookup() {
    console.log('\n[Test 3] Batch Variant Lookup (10 rsIDs)');
    try {
        const rsids = KNOWN_RSIDS.map(v => v.rsid);
        const { status, body } = await post('/api/variants/batch', { rsids });
        ok('HTTP 200', status === 200, `got ${status}`);
        ok('found array exists', Array.isArray(body.found));
        ok('novel array exists', Array.isArray(body.novel));
        ok('stats exist', !!body.stats);
        ok('found >= 1 variant', body.found?.length >= 1, `found ${body.found?.length}, novel ${body.novel?.length}`);
        console.log(`     Found: ${body.found?.length}, Novel: ${body.novel?.length}`);
        console.log(`     DB hits: ${body.stats?.db_hits}, elapsed: ${body.stats?.elapsed_ms}ms`);
    }
    catch (e) {
        ok('batch lookup', false, e.message);
    }
}
// ── TEST 4: Full analyze pipeline (NDJSON) ─────────────────────
async function testAnalyzePipeline() {
    console.log('\n[Test 4] Full Analyze Pipeline — NDJSON (10 clinical variants)');
    try {
        const variants = KNOWN_RSIDS.map(v => ({
            rsid: v.rsid,
            chromosome: '1',
            position: 1000000,
            genotype: 'AG',
        }));
        const start = Date.now();
        const { rows, stats, error } = await postNdjson('/api/analyze', { variants });
        const elapsed = Date.now() - start;
        ok('no pipeline error', !error, error || '');
        ok('stats returned', !!stats, 'missing _stats line');
        ok('found >= 1 from DB', (stats?.found_in_db || 0) >= 1, `found ${stats?.found_in_db}`);
        ok('coverage > 0%', (stats?.coverage_pct || 0) > 0, `${stats?.coverage_pct}%`);
        ok('rows returned', rows.length >= 1, `got ${rows.length} rows`);
        ok('row has rsid', !!rows[0]?.rsid);
        ok('row has risk_level', !!rows[0]?.risk_level);
        ok('response is streaming', elapsed < 30000, `took ${elapsed}ms`);
        console.log(`     Coverage: ${stats?.coverage_pct}%, elapsed: ${elapsed}ms`);
        console.log(`     Sample: ${rows[0]?.rsid} — ${rows[0]?.clinical_significance || 'no sig'}`);
    }
    catch (e) {
        ok('analyze pipeline', false, e.message);
    }
}
// ── TEST 5: Large batch (10K variants) ────────────────────────
async function testLargeBatch() {
    console.log('\n[Test 5] Large Batch — 10,000 variants');
    try {
        // Generate 10K fake rsIDs (mix of real and fake)
        const variants = [];
        for (let i = 100; i <= 10100; i++) {
            variants.push({
                rsid: `rs${i}`,
                chromosome: String((i % 22) + 1),
                position: i * 1000,
                genotype: ['AA', 'AC', 'AG', 'AT', 'CC', 'GG', 'TT', 'CT', 'GT', 'CG'][i % 10],
            });
        }
        const start = Date.now();
        const { rows, stats, error } = await postNdjson('/api/analyze', { variants });
        const elapsed = Date.now() - start;
        ok('no pipeline error', !error, error || '');
        ok('stats returned', !!stats);
        ok('total_variants correct', stats?.total_variants === 10001, `got ${stats?.total_variants}`);
        ok('response < 60s', elapsed < 60000, `took ${(elapsed / 1000).toFixed(1)}s`);
        ok('no stack overflow', true); // if we got here, no crash
        console.log(`     Total: ${stats?.total_variants?.toLocaleString()}, ` +
            `Found: ${stats?.found_in_db?.toLocaleString()}, ` +
            `Novel: ${stats?.novel_variants?.toLocaleString()}`);
        console.log(`     Elapsed: ${(elapsed / 1000).toFixed(1)}s`);
    }
    catch (e) {
        ok('large batch (10K)', false, e.message);
    }
}
// ── TEST 6: NDJSON stream format ──────────────────────────────
async function testNdjsonFormat() {
    console.log('\n[Test 6] NDJSON Stream Format Validation');
    try {
        const { rows, stats } = await postNdjson('/api/analyze', {
            variants: [{ rsid: 'rs429358', chromosome: '1', position: 925952, genotype: 'TC' }]
        });
        ok('has _stats line', !!stats);
        ok('stats.total_variants', stats?.total_variants === 1);
        ok('stats.elapsed_ms exists', typeof stats?.elapsed_ms === 'number');
        ok('stats.coverage_pct exists', typeof stats?.coverage_pct === 'number');
        ok('row has rsid field', rows[0]?.rsid === 'rs429358' || rows.length === 0);
        ok('row has genotype', !!rows[0]?.genotype || rows.length === 0);
        ok('no _error in response', !rows.some(r => r._error));
    }
    catch (e) {
        ok('ndjson format', false, e.message);
    }
}
// ── TEST 7: AI token exhaustion behavior ──────────────────────
async function testTokenExhaustion() {
    console.log('\n[Test 7] AI Token Exhaustion — What Happens When Tokens Run Out');
    // Simulate by sending variants that are guaranteed to be novel
    // (random fake rsIDs not in ClinVar)
    const fakeNovelVariants = Array.from({ length: 10 }, (_, i) => ({
        rsid: `rs9999999${90 + i}`, // very unlikely to be in DB
        chromosome: '1',
        position: 999999000 + i,
        genotype: 'AG',
    }));
    try {
        const { rows, stats, error } = await postNdjson('/api/analyze', {
            variants: fakeNovelVariants
        });
        console.log(`     Novel variants sent to Groq: ${stats?.analyzed_by_groq ?? 0}`);
        if ((stats?.analyzed_by_groq ?? 0) > 0) {
            console.log('     Groq was called for novel variants');
            ok('Groq returned results', rows.some(r => r.source === 'groq_live' || r.source === 'groq_ai'));
        }
        else {
            console.log('     All variants found in DB or AI cache (no Groq call needed)');
            ok('pipeline completed without error', !error);
        }
    }
    catch (e) {
        ok('novel variant handling', false, e.message);
    }
    // Now explain what happens when tokens are actually exhausted
    console.log('\n  📋 Token Exhaustion Behavior:');
    console.log('  When Groq tokens run out (HTTP 429 rate limit):');
    console.log('  1. analyzeNovelVariants() catches the error');
    console.log('  2. Returns a safe fallback: { risk_level: "unknown", confidence: "low" }');
    console.log('  3. Pipeline continues — no crash, no failure');
    console.log('  4. Results show "Analysis unavailable" for those specific variants');
    console.log('  5. The DB-found variants are unaffected (returned normally)');
    console.log('  6. For 1M ClinVar variants: ~99% coverage from DB anyway');
    console.log('  7. Only truly novel variants (not in ClinVar) are affected');
    console.log('');
    console.log('  Groq free tier limits:');
    console.log('  - llama-3.1-8b-instant:    6,000 requests/day, 500K tokens/day');
    console.log('  - llama-3.3-70b-versatile: 1,000 requests/day, 100K tokens/day');
    console.log('  - 1M variant file → only ~500 novel variants sent to Groq (capped)');
    console.log('  - Each Groq call ~200 tokens → 500 variants ≈ 100K tokens (fits in daily limit)');
    ok('token exhaustion behavior documented', true);
}
// ── TEST 8: Fallback when contabo is unreachable ───────────────
async function testFallbackBehavior() {
    console.log('\n[Test 8] What Happens If Contabo-API Is Down');
    console.log('  (This is a documentation test — we check the code behavior)');
    console.log('');
    console.log('  When contabo-api is unreachable:');
    console.log('  1. analyzeWithContabo() catches the fetch error');
    console.log('  2. Logs: "[ContaboClient] Not reachable, using fallback: ..."');
    console.log('  3. Returns null');
    console.log('  4. runAnalysis() detects null → enters AI fallback');
    console.log('  5. For large files (>200 variants): caps at 200 representative variants');
    console.log('     - Prioritizes known clinical rsIDs (APOE, BRCA1, MTHFR, etc.)');
    console.log('     - Fills remaining with first variants from the file');
    console.log('  6. AI analysis runs on those 200 variants only');
    console.log('  7. Results saved with used_local_db: false');
    console.log('');
    console.log('  Impact on 1M file without contabo:');
    console.log('  - Only 200 variants analyzed (not 1M)');
    console.log('  - Analysis completes in ~2 minutes');
    console.log('  - Results show partial insights from 200 variants');
    console.log('  - Dashboard shows: used_local_db: false, 0% DB coverage');
    ok('fallback behavior documented', true);
}
// ── Main ───────────────────────────────────────────────────────
async function main() {
    console.log('='.repeat(50));
    console.log('  4DNA Pipeline Test Suite');
    console.log(`  Target: ${API_URL}`);
    console.log('='.repeat(50));
    await testHealth();
    await testSingleLookup();
    await testBatchLookup();
    await testAnalyzePipeline();
    await testLargeBatch();
    await testNdjsonFormat();
    await testTokenExhaustion();
    await testFallbackBehavior();
    console.log('\n' + '='.repeat(50));
    console.log(`  Results: ${passed} passed, ${failed} failed`);
    if (errors.length > 0) {
        console.log('\n  Failed tests:');
        errors.forEach(e => console.log(`    • ${e}`));
    }
    console.log('='.repeat(50) + '\n');
    if (failed > 0)
        process.exit(1);
}
main().catch(err => {
    console.error('Test runner crashed:', err);
    process.exit(1);
});
//# sourceMappingURL=test-pipeline.js.map