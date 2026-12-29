"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Check what's stored in Supabase dna_analyses table
 * Usage: npm run check:supabase
 */
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Load the Next.js .env.local
dotenv_1.default.config({ path: path_1.default.join(__dirname, '..', '..', '..', '.env.local') });
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
async function checkSupabase() {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
        console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
        process.exit(1);
    }
    const headers = {
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
    };
    console.log('\n=== Supabase Table Inspection ===\n');
    // ── 1. Count all analyses ──────────────────────────────────
    const countRes = await fetch(`${SUPABASE_URL}/rest/v1/dna_analyses?select=count`, { headers: { ...headers, 'Prefer': 'count=exact', 'Range-Unit': 'items' } });
    const countRange = countRes.headers.get('content-range') || '0';
    const total = countRange.split('/')[1] || '0';
    console.log(`Total analyses in DB: ${total}`);
    // ── 2. Latest 5 analyses ───────────────────────────────────
    const listRes = await fetch(`${SUPABASE_URL}/rest/v1/dna_analyses?select=id,user_id,status,created_at,updated_at&order=created_at.desc&limit=5`, { headers });
    const analyses = await listRes.json();
    if (!Array.isArray(analyses) || analyses.length === 0) {
        console.log('No analyses found.\n');
        return;
    }
    console.log(`\nLatest ${analyses.length} analyses:\n`);
    analyses.forEach((row, i) => {
        console.log(`${i + 1}. ${row.id}`);
        console.log(`   Status:  ${row.status}`);
        console.log(`   Created: ${row.created_at}`);
        console.log(`   Updated: ${row.updated_at}`);
    });
    // ── 3. Inspect the most recent completed analysis ──────────
    const latest = analyses.find((a) => a.status === 'completed') || analyses[0];
    const detailRes = await fetch(`${SUPABASE_URL}/rest/v1/dna_analyses?select=*&id=eq.${latest.id}`, { headers });
    const [detail] = await detailRes.json();
    if (!detail?.results) {
        console.log('\nNo results in latest analysis.\n');
        return;
    }
    const r = detail.results;
    console.log(`\n=== Latest Analysis: ${latest.id} ===`);
    console.log(`Status: ${detail.status}`);
    // Batch info
    if (r.batch_info) {
        console.log('\nBatch Info:');
        console.log(`  total_variants  : ${r.batch_info.total_variants?.toLocaleString()}`);
        console.log(`  total_raw_lines : ${r.batch_info.total_raw_lines?.toLocaleString()}`);
        console.log(`  db_coverage_pct : ${r.batch_info.db_coverage_pct}%`);
        console.log(`  used_local_db   : ${r.batch_info.used_local_db}`);
    }
    // Progress
    if (r.progress) {
        console.log('\nProgress:');
        console.log(`  phase   : ${r.progress.phase}`);
        console.log(`  pct     : ${r.progress.pct}%`);
        console.log(`  message : ${r.progress.message}`);
    }
    // Section counts
    const sections = [
        'health_insights', 'fitness_recommendations', 'nutrition_advice',
        'drug_response', 'reproductive_health', 'exercise_genomics',
        'environmental_sensitivity', 'longevity_aging', 'food_sensitivities',
    ];
    console.log('\nSection variant counts:');
    let totalInsights = 0;
    for (const s of sections) {
        const count = r[s] ? Object.keys(r[s]).length : 0;
        totalInsights += count;
        const bar = '█'.repeat(Math.min(count, 40)) + (count > 40 ? '...' : '');
        console.log(`  ${s.padEnd(28)} : ${String(count).padStart(6)} ${bar}`);
    }
    console.log(`\n  TOTAL INSIGHTS: ${totalInsights.toLocaleString()}`);
    // Sample variants from health_insights
    if (r.health_insights && Object.keys(r.health_insights).length > 0) {
        console.log('\nSample health variants (first 5):');
        Object.entries(r.health_insights).slice(0, 5).forEach(([rsid, v]) => {
            console.log(`  ${rsid} (${v.genotype})   risk: ${v.risk_level}   ${v.insight?.substring(0, 80)}...`);
        });
    }
    // Sample drug variants
    if (r.drug_response && Object.keys(r.drug_response).length > 0) {
        console.log('\nSample drug variants (first 3):');
        Object.entries(r.drug_response).slice(0, 3).forEach(([rsid, v]) => {
            console.log(`  ${rsid} (${v.genotype})   ${v.gene}   ${v.insight?.substring(0, 80)}...`);
        });
    }
    // Check original_genetic_data size
    if (r.original_genetic_data) {
        const ogSize = Object.keys(r.original_genetic_data).length;
        console.log(`\noriginal_genetic_data: ${ogSize.toLocaleString()} variants saved`);
        if (ogSize > 10000) {
            console.log('  ⚠️  Large   this is using significant Supabase storage');
        }
    }
    else {
        console.log('\noriginal_genetic_data: not saved (large file optimization ✅)');
    }
    // Estimate row size
    const rowJson = JSON.stringify(detail);
    const rowSizeKB = (rowJson.length / 1024).toFixed(1);
    const rowSizeMB = (rowJson.length / 1024 / 1024).toFixed(2);
    console.log(`\nRow size: ${rowSizeMB} MB (${rowSizeKB} KB)`);
    if (parseFloat(rowSizeMB) > 5) {
        console.log('  ⚠️  Row is large   may slow down Supabase queries');
    }
    else {
        console.log('  ✅ Row size is healthy');
    }
    console.log('\n=================================\n');
}
checkSupabase().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
//# sourceMappingURL=check-supabase.js.map