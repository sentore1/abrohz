"use strict";
/**
 * Generate a large synthetic DNA test file from the local ClinVar database.
 *
 * Usage:
 *   npm run generate:testfile
 *   npm run generate:testfile -- --count 500000 --format vcf --out my-file.vcf
 *
 * Options:
 *   --count   Number of variants (default: 1000000)
 *   --format  Output format: txt (23andMe) | vcf | csv  (default: txt)
 *   --out     Output filename (default: auto-named in test-files/)
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const pg_1 = require("pg");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// ── CLI args ───────────────────────────────────────────────────
const args = process.argv.slice(2);
const getArg = (flag, def) => {
    const i = args.indexOf(flag);
    return i !== -1 && args[i + 1] ? args[i + 1] : def;
};
// Support both --count 1000000 and positional: ts-node script.ts 1000000 txt
const COUNT = parseInt(getArg('--count', args[0] || '1000000'));
const FORMAT = (getArg('--format', args[1] || 'txt'));
const OUTDIR = path_1.default.join(__dirname, '..', '..', '..', 'test-files');
const defaultName = `synthetic-${(COUNT / 1000).toFixed(0)}k-variants.${FORMAT}`;
const OUTFILE = getArg('--out', path_1.default.join(OUTDIR, defaultName));
// Fake but realistic genotype generator based on alleles
function makeGenotype(ref, alt) {
    const r = (ref || '').replace(/[^ATCG]/gi, '').substring(0, 1).toUpperCase();
    const a = (alt || '').replace(/[^ATCG]/gi, '').substring(0, 1).toUpperCase();
    // If we have valid single bases, generate a realistic diploid genotype
    if (r && a && r !== a) {
        const rand = Math.random();
        if (rand < 0.25)
            return r + r; // hom ref
        if (rand < 0.50)
            return a + a; // hom alt
        return r + a; // het (most common)
    }
    if (r && !a)
        return r + r; // only ref known → hom ref
    if (!r && a)
        return a + a; // only alt known → hom alt
    // No allele info — pick a random sensible default
    const bases = ['AA', 'AC', 'AG', 'AT', 'CC', 'CG', 'CT', 'GG', 'GT', 'TT'];
    return bases[Math.floor(Math.random() * bases.length)];
}
// VCF genotype from bases
function basesToGt(genotype, ref, alt) {
    const r = (ref[0] || 'A').toUpperCase();
    const a = (alt[0] || 'G').toUpperCase();
    const g = genotype.toUpperCase();
    if (g === r + r)
        return '0/0';
    if (g === a + a)
        return '1/1';
    return '0/1';
}
async function main() {
    // Ensure output directory exists
    if (!fs_1.default.existsSync(OUTDIR))
        fs_1.default.mkdirSync(OUTDIR, { recursive: true });
    const pool = new pg_1.Pool({
        host: process.env.PG_HOST || 'localhost',
        port: parseInt(process.env.PG_PORT || '5432'),
        database: process.env.PG_DATABASE || 'variants',
        user: process.env.PG_USER || 'postgres',
        password: process.env.PG_PASSWORD || '',
    });
    console.log(`\n🧬 4DNA Test File Generator`);
    console.log(`   Target variants : ${COUNT.toLocaleString()}`);
    console.log(`   Format          : ${FORMAT}`);
    console.log(`   Output          : ${OUTFILE}`);
    console.log(`\nConnecting to database...`);
    // Check how many variants are available
    const countResult = await pool.query('SELECT COUNT(*) AS n FROM variant_lookup');
    const available = parseInt(countResult.rows[0].n);
    const actual = Math.min(COUNT, available);
    console.log(`   DB variants     : ${available.toLocaleString()}`);
    console.log(`   Will generate   : ${actual.toLocaleString()}`);
    if (actual < COUNT) {
        console.warn(`⚠️  Requested ${COUNT.toLocaleString()} but only ${available.toLocaleString()} available — using all.`);
    }
    console.log(`\nQuerying database (this may take 10-30 seconds)...`);
    const start = Date.now();
    // Stream in batches to keep memory manageable
    const BATCH = 100000;
    const stream = fs_1.default.createWriteStream(OUTFILE, { encoding: 'utf8' });
    // ── Write file header ──────────────────────────────────────
    if (FORMAT === 'txt') {
        stream.write(`# 4DNA Synthetic Test File — Generated ${new Date().toISOString()}\n`);
        stream.write(`# Source: Local ClinVar database (${actual.toLocaleString()} variants)\n`);
        stream.write(`rsid\tchromosome\tposition\tgenotype\n`);
    }
    else if (FORMAT === 'vcf') {
        stream.write(`##fileformat=VCFv4.2\n`);
        stream.write(`##source=4DNA-TestGenerator\n`);
        stream.write(`##reference=GRCh37\n`);
        stream.write(`##FILTER=<ID=PASS,Description="All filters passed">\n`);
        stream.write(`##FORMAT=<ID=GT,Number=1,Type=String,Description="Genotype">\n`);
        stream.write(`#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\tSYNTHETIC_SAMPLE\n`);
    }
    else {
        stream.write(`RSID,CHROMOSOME,POSITION,RESULT\n`);
    }
    let written = 0;
    let offset = 0;
    while (written < actual) {
        const limit = Math.min(BATCH, actual - written);
        const result = await pool.query(`
      SELECT
        get_rsid(rsid_num, rsid_prefix) AS rsid,
        chromosome,
        position,
        ref_allele,
        alt_allele
      FROM variant_lookup
      WHERE position IS NOT NULL
        AND chromosome NOT IN ('', 'na', 'NA')
        AND rsid_prefix = 'rs'
      ORDER BY rsid_num
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
        for (const row of result.rows) {
            const rsid = row.rsid || '';
            const chrom = row.chromosome || '1';
            const pos = row.position || 1;
            const ref = (row.ref_allele || 'A').substring(0, 1).toUpperCase();
            const alt = (row.alt_allele || 'G').substring(0, 1).toUpperCase();
            const genotype = makeGenotype(ref, alt);
            if (!rsid || rsid === 'rs0')
                continue;
            if (FORMAT === 'txt') {
                stream.write(`${rsid}\t${chrom}\t${pos}\t${genotype}\n`);
            }
            else if (FORMAT === 'vcf') {
                const gt = basesToGt(genotype, ref, alt);
                stream.write(`${chrom}\t${pos}\t${rsid}\t${ref}\t${alt}\t99\tPASS\t.\tGT\t${gt}\n`);
            }
            else {
                stream.write(`${rsid},${chrom},${pos},${genotype}\n`);
            }
            written++;
        }
        offset += result.rows.length;
        if (result.rows.length === 0)
            break;
        // Progress
        const pct = Math.round((written / actual) * 100);
        process.stdout.write(`\r  Progress: ${written.toLocaleString()} / ${actual.toLocaleString()} (${pct}%)`);
    }
    stream.end();
    await new Promise(resolve => stream.on('finish', () => resolve()));
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    const sizeKB = Math.round(fs_1.default.statSync(OUTFILE).size / 1024);
    const sizeMB = (sizeKB / 1024).toFixed(1);
    console.log(`\n\n✅ Done!`);
    console.log(`   Variants written : ${written.toLocaleString()}`);
    console.log(`   File size        : ${sizeMB} MB (${sizeKB.toLocaleString()} KB)`);
    console.log(`   Time             : ${elapsed}s`);
    console.log(`   Output           : ${OUTFILE}`);
    console.log(`\nUpload this file at http://localhost:3000/dashboard → Upload tab\n`);
    await pool.end();
}
main().catch(err => {
    console.error('\n❌ Generator failed:', err.message);
    process.exit(1);
});
//# sourceMappingURL=generate-test-file.js.map