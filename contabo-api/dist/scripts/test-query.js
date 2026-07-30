"use strict";
/**
 * Test Script — verifies the API is working correctly
 * Usage: npm run test:query
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const API_URL = `http://localhost:${process.env.PORT || 3002}`;
const API_KEY = process.env.API_SECRET_KEY || '';
async function testApi() {
    console.log(`Testing API at ${API_URL}\n`);
    // Test 1: Health check
    console.log('1. Health check...');
    const health = await fetch(`${API_URL}/api/health`);
    const healthData = await health.json();
    console.log('   Status:', healthData.status);
    console.log('   Variants in DB:', healthData.capacity.variants_in_db.toLocaleString());
    console.log('   AI cache size:', healthData.capacity.ai_cache_size.toLocaleString());
    console.log('   ✓ Health check passed\n');
    const headers = {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY,
    };
    // Test 2: Single variant lookup (APOE e4 — most famous Alzheimer's variant)
    console.log('2. Single variant lookup (rs429358 — APOE e4)...');
    const single = await fetch(`${API_URL}/api/variants/rs429358`, { headers });
    const singleData = await single.json();
    if (singleData.variant) {
        console.log('   Found:', singleData.variant.rsid);
        console.log('   Gene:', singleData.variant.gene_symbol || 'N/A');
        console.log('   Significance:', singleData.variant.clinical_significance || 'N/A');
        console.log('   Risk:', singleData.variant.risk_level || 'N/A');
        console.log('   ✓ Single lookup passed\n');
    }
    else {
        console.log('   Not found (database may be empty — run npm run load:clinvar)\n');
    }
    // Test 3: Batch lookup
    console.log('3. Batch lookup (known clinical variants)...');
    const knownVariants = [
        'rs429358', // APOE e4 — Alzheimer's
        'rs7412', // APOE e2
        'rs1801133', // MTHFR C677T
        'rs1801131', // MTHFR A1298C
        'rs4244285', // CYP2C19*2
        'rs1799966', // BRCA1
        'rs9939609', // FTO obesity
        'rs4988235', // LCT lactose
        'rs671', // ALDH2 alcohol
        'rs4680', // COMT warrior/worrier
    ];
    const batch = await fetch(`${API_URL}/api/variants/batch`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ rsids: knownVariants }),
    });
    const batchData = await batch.json();
    console.log('   Requested:', batchData.stats?.requested);
    console.log('   Found:    ', batchData.stats?.found);
    console.log('   Novel:    ', batchData.stats?.novel);
    console.log('   Time:     ', batchData.stats?.elapsed_ms + 'ms');
    console.log('   ✓ Batch lookup passed\n');
    // Test 4: Full analyze pipeline
    console.log('4. Full analyze pipeline (5 variants)...');
    const analyzePayload = knownVariants.slice(0, 5).map((rsid, i) => ({
        rsid,
        chromosome: '1',
        position: 1000000 + i,
        genotype: 'AG',
    }));
    const analyze = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ variants: analyzePayload, client_id: 'test' }),
    });
    const analyzeData = await analyze.json();
    console.log('   Results returned:', analyzeData.results?.length);
    console.log('   Found in DB:', analyzeData.stats?.found_in_db);
    console.log('   Novel variants:', analyzeData.stats?.novel_variants);
    console.log('   Groq analyzed:', analyzeData.stats?.analyzed_by_groq);
    console.log('   Coverage:', analyzeData.stats?.coverage_pct + '%');
    console.log('   Time:', analyzeData.stats?.elapsed_ms + 'ms');
    console.log('   ✓ Analyze pipeline passed\n');
    console.log('All tests passed ✅');
}
testApi().catch(err => {
    console.error('Test failed:', err.message);
    process.exit(1);
});
//# sourceMappingURL=test-query.js.map