"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Check dna_analyses in local PostgreSQL
 * Usage: npm run check:analyses
 */
const postgres_1 = require("../db/postgres");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
async function check() {
    console.log('\n=== Local dna_analyses Inspection ===\n');
    // Count
    const [{ n }] = await (0, postgres_1.query)('SELECT COUNT(*)::int AS n FROM dna_analyses');
    console.log(`Total rows: ${n}`);
    if (n === 0) {
        console.log('No analyses yet.\n');
        process.exit(0);
    }
    // Latest 5
    const rows = await (0, postgres_1.query)(`
    SELECT id, user_id, status, created_at, updated_at,
           pg_column_size(results) AS results_bytes
    FROM dna_analyses
    ORDER BY created_at DESC
    LIMIT 5
  `);
    console.log('\nLatest 5 analyses:');
    rows.forEach((r, i) => {
        const kb = ((r.results_bytes || 0) / 1024).toFixed(1);
        console.log(`${i + 1}. ${r.id}`);
        console.log(`   status  : ${r.status}`);
        console.log(`   created : ${r.created_at}`);
        console.log(`   size    : ${kb} KB`);
    });
    // Inspect latest completed
    const [detail] = await (0, postgres_1.query)(`
    SELECT * FROM dna_analyses
    WHERE status = 'completed'
    ORDER BY created_at DESC
    LIMIT 1
  `);
    if (!detail) {
        const [latest] = await (0, postgres_1.query)(`SELECT * FROM dna_analyses ORDER BY created_at DESC LIMIT 1`);
        if (latest) {
            console.log(`\nLatest (status: ${latest.status}):`);
            const r = latest.results;
            if (r?.progress) {
                console.log(`  Progress: ${r.progress.pct}%   ${r.progress.message}`);
            }
        }
        process.exit(0);
    }
    const r = detail.results;
    console.log(`\n=== Latest Completed: ${detail.id} ===`);
    // Batch info
    if (r.batch_info) {
        console.log('\nBatch Info:');
        console.log(`  total_variants  : ${(r.batch_info.total_variants || 0).toLocaleString()}`);
        console.log(`  db_coverage_pct : ${r.batch_info.db_coverage_pct}%`);
        console.log(`  used_local_db   : ${r.batch_info.used_local_db}`);
    }
    // Section counts
    const sections = [
        'health_insights', 'fitness_recommendations', 'nutrition_advice',
        'drug_response', 'reproductive_health', 'exercise_genomics',
        'environmental_sensitivity', 'longevity_aging', 'food_sensitivities',
    ];
    console.log('\nSection variant counts (after filtering):');
    let total = 0;
    for (const s of sections) {
        const count = r[s] ? Object.keys(r[s]).length : 0;
        total += count;
        const bar = '█'.repeat(Math.min(Math.ceil(count / 5), 30));
        console.log(`  ${s.padEnd(28)} : ${String(count).padStart(5)} ${bar}`);
    }
    console.log(`\n  TOTAL INSIGHTS STORED: ${total.toLocaleString()}`);
    // Risk level breakdown of health_insights
    if (r.health_insights) {
        const byRisk = {};
        for (const v of Object.values(r.health_insights)) {
            const risk = v.risk_level || 'unknown';
            byRisk[risk] = (byRisk[risk] || 0) + 1;
        }
        console.log('\nHealth insights risk breakdown:');
        for (const [risk, count] of Object.entries(byRisk).sort(([, a], [, b]) => b - a)) {
            console.log(`  ${risk.padEnd(10)}: ${count}`);
        }
    }
    // Sample drug variants
    if (r.drug_response && Object.keys(r.drug_response).length > 0) {
        console.log('\nSample drug variants:');
        Object.entries(r.drug_response).slice(0, 3).forEach(([rsid, v]) => {
            console.log(`  ${rsid} (${v.genotype})   ${v.gene || '?'}   ${(v.insight || '').substring(0, 70)}...`);
        });
    }
    // Row size
    const [{ sz }] = await (0, postgres_1.query)(`
    SELECT pg_column_size(results) AS sz FROM dna_analyses WHERE id = $1
  `, [detail.id]);
    const mb = (sz / 1024 / 1024).toFixed(2);
    console.log(`\nRow size: ${mb} MB`);
    if (parseFloat(mb) < 5)
        console.log('  ✅ Healthy size');
    else
        console.log('  ⚠️  Large row');
    console.log('\n=====================================\n');
    process.exit(0);
}
check().catch(e => { console.error(e.message); process.exit(1); });
//# sourceMappingURL=check-local-analyses.js.map