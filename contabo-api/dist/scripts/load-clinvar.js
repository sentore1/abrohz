"use strict";
/**
 * ClinVar Data Loader   COPY-based (fast)
 * Downloads and loads ClinVar variant_summary.txt into PostgreSQL
 *
 * Usage: npm run load:clinvar
 *
 * Downloads from:
 * https://ftp.ncbi.nlm.nih.gov/pub/clinvar/tab_delimited/variant_summary.txt.gz
 *
 * File size: ~500MB compressed, ~2GB+ uncompressed
 * Variants: ~5-7M rows
 * Load time: ~2-4 minutes on NVMe (vs 30+ min with batched INSERTs)
 *
 * Strategy: stream file → parse → write TSV to pg COPY stdin pipe
 * COPY is the fastest Postgres bulk-load method   no per-row overhead.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const zlib_1 = __importDefault(require("zlib"));
const readline_1 = __importDefault(require("readline"));
const pg_1 = require("pg");
const pg_copy_streams_1 = __importDefault(require("pg-copy-streams"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// ClinVar significance → significance_types id
const SIGNIFICANCE_MAP = {
    'pathogenic': 1,
    'likely pathogenic': 2,
    'uncertain significance': 3,
    'likely benign': 4,
    'benign': 5,
    'risk factor': 6,
    'protective': 7,
    'association': 8,
    'conflicting interpretations of pathogenicity': 9,
    'not provided': 10,
    'other': 11,
};
const RISK_MAP = {
    'pathogenic': 1, // high
    'likely pathogenic': 2, // medium
    'risk factor': 2, // medium
    'uncertain significance': 4, // unknown
    'likely benign': 3, // low
    'benign': 3, // low
};
const SOURCE_ID = 1; // clinvar
// Escape a value for Postgres COPY text format (tab-delimited)
function copyEscape(val) {
    if (val === null || val === undefined || val === '')
        return '\\N'; // NULL
    // Escape backslash, tab, newline, carriage return
    return String(val)
        .replace(/\\/g, '\\\\')
        .replace(/\t/g, '\\t')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r');
}
function parseRsNum(raw) {
    if (!raw || raw === '-1' || raw === '.' || raw.toLowerCase() === 'na')
        return null;
    const clean = raw.replace(/^rs/i, '');
    try {
        const n = BigInt(clean);
        return n > BigInt(0) ? n : null;
    }
    catch {
        return null;
    }
}
async function loadClinVar() {
    const dataPath = process.env.CLINVAR_DATA_PATH ||
        path_1.default.join(__dirname, '..', '..', 'data', 'variant_summary.txt');
    const gzPath = dataPath + '.gz';
    const filePath = fs_1.default.existsSync(dataPath) ? dataPath
        : fs_1.default.existsSync(gzPath) ? gzPath
            : null;
    if (!filePath) {
        console.log('ClinVar data file not found.');
        console.log('Please download it first:');
        console.log('');
        console.log('  Option 1   Manual download:');
        console.log('  https://ftp.ncbi.nlm.nih.gov/pub/clinvar/tab_delimited/variant_summary.txt.gz');
        console.log(`  Save to: ${dataPath}.gz`);
        console.log('');
        console.log('  Option 2   PowerShell:');
        console.log('  Invoke-WebRequest -Uri "https://ftp.ncbi.nlm.nih.gov/pub/clinvar/tab_delimited/variant_summary.txt.gz" -OutFile "data/variant_summary.txt.gz"');
        process.exit(1);
    }
    console.log(`Loading ClinVar from: ${filePath}`);
    const pool = new pg_1.Pool({
        host: process.env.PG_HOST || 'localhost',
        port: parseInt(process.env.PG_PORT || '5432'),
        database: process.env.PG_DATABASE || 'variants',
        user: process.env.PG_USER || 'postgres',
        password: process.env.PG_PASSWORD || '',
    });
    const client = await pool.connect();
    const start = Date.now();
    try {
        console.log('Clearing existing ClinVar data...');
        // TRUNCATE + re-insert is faster than DELETE for large tables, and avoids
        // duplicate key conflicts if a previous load partially committed.
        // We delete only ClinVar rows to preserve PharmGKB / other sources.
        await client.query('DELETE FROM variant_lookup WHERE source_id = $1', [SOURCE_ID]);
        // Also ensure no duplicate rsIDs slip through from the source file itself
        // by using a deduplication set in memory (rsid_num seen tracker)
        // Disable indexes during load for faster inserts, re-enable after
        console.log('Disabling indexes temporarily...');
        await client.query('UPDATE pg_index SET indisready = false WHERE indrelid = \'variant_lookup\'::regclass AND NOT indisprimary');
        // Start COPY command   streams TSV rows directly into Postgres
        // Columns must match exactly what we write below
        const copyStream = client.query(pg_copy_streams_1.default.from(`COPY variant_lookup (
          rsid_num, rsid_prefix, chromosome, position,
          ref_allele, alt_allele, gene_symbol,
          significance_id, risk_id, primary_condition,
          allele_freq_int, source_id, last_updated
        ) FROM STDIN WITH (FORMAT text, DELIMITER E'\\t', NULL '\\N')`));
        let lineCount = 0;
        let insertCount = 0;
        let skipCount = 0;
        const today = new Date().toISOString().split('T')[0];
        // Track seen rsid_nums to deduplicate within the file itself
        // ClinVar has duplicate rsIDs across assemblies (GRCh37 + GRCh38)
        const seen = new Set();
        // Set up read stream   handle .gz and plain text
        const fileStream = fs_1.default.createReadStream(filePath);
        const readStream = filePath.endsWith('.gz')
            ? fileStream.pipe(zlib_1.default.createGunzip())
            : fileStream;
        const rl = readline_1.default.createInterface({ input: readStream, crlfDelay: Infinity });
        await new Promise((resolve, reject) => {
            copyStream.on('error', (err) => {
                rl.close(); // stop feeding data immediately
                reject(err);
            });
            rl.on('line', (line) => {
                lineCount++;
                // First line is header   skip
                if (lineCount === 1) {
                    console.log('Headers detected, starting load...');
                    return;
                }
                if (lineCount % 100000 === 0) {
                    console.log(`  Processed ${lineCount.toLocaleString()} lines, inserted ${insertCount.toLocaleString()}...`);
                }
                const cols = line.split('\t');
                if (cols.length < 10) {
                    skipCount++;
                    return;
                }
                // ClinVar variant_summary.txt column layout:
                // 0:AlleleID  1:Type      2:Name       3:GeneID    4:GeneSymbol
                // 5:HGNC_ID   6:ClinicalSignificance   7:ClinSigSimple
                // 8:LastEvaluated  9:RS#(dbSNP)  10:nsv/esv  11:RCVaccession
                // 12:PhenotypeIDS  13:PhenotypeList  14:Origin  15:OriginSimple
                // 16:Assembly  17:ChromosomeAccession  18:Chromosome
                // 19:Start  20:Stop  21:ReferenceAllele  22:AlternateAllele
                const rsRaw = cols[9]?.trim() || '';
                const sigRaw = cols[6]?.trim().toLowerCase() || '';
                const gene = (cols[4]?.trim() || '').substring(0, 30);
                const chrom = (cols[18]?.trim() || '').replace(/^chr/i, '');
                const posRaw = cols[19]?.trim() || '';
                const ref = (cols[21]?.trim() || '').substring(0, 10);
                const alt = (cols[22]?.trim() || '').substring(0, 10);
                const phenotype = (cols[13]?.trim() || '').substring(0, 200);
                // Skip if no valid rsID
                const rsNum = parseRsNum(rsRaw);
                if (!rsNum || rsNum <= BigInt(0)) {
                    skipCount++;
                    return;
                }
                // Only include human variants with a valid chromosome
                if (!chrom || chrom.toLowerCase() === 'na' || chrom.length > 5) {
                    skipCount++;
                    return;
                }
                // Deduplicate: ClinVar lists each variant once per assembly (GRCh37 + GRCh38)
                // Keep only the first occurrence (typically GRCh38)
                const key = rsNum.toString();
                if (seen.has(key)) {
                    skipCount++;
                    return;
                }
                seen.add(key);
                const position = parseInt(posRaw) || null;
                const sigId = SIGNIFICANCE_MAP[sigRaw] || 11;
                const riskId = RISK_MAP[sigRaw] || 4;
                // Build one TSV row   must match COPY column order above
                const row = [
                    rsNum.toString(), // rsid_num
                    'rs', // rsid_prefix
                    copyEscape(chrom), // chromosome
                    position !== null ? String(position) : '\\N', // position
                    copyEscape(ref || null), // ref_allele
                    copyEscape(alt || null), // alt_allele
                    copyEscape(gene || null), // gene_symbol
                    String(sigId), // significance_id
                    String(riskId), // risk_id
                    copyEscape(phenotype || null), // primary_condition
                    '\\N', // allele_freq_int (filled later from gnomAD)
                    String(SOURCE_ID), // source_id
                    today, // last_updated
                ].join('\t') + '\n';
                const canContinue = copyStream.write(row);
                insertCount++;
                // Handle backpressure   pause readline if copy stream buffer is full
                if (!canContinue) {
                    rl.pause();
                    copyStream.once('drain', () => rl.resume());
                }
            });
            rl.on('close', () => {
                copyStream.end();
            });
            rl.on('error', reject);
            copyStream.on('finish', resolve);
        });
        // Re-enable and rebuild indexes
        console.log('\nRebuilding indexes (this takes a few minutes)...');
        await client.query('UPDATE pg_index SET indisready = true WHERE indrelid = \'variant_lookup\'::regclass AND NOT indisprimary');
        await client.query('REINDEX TABLE variant_lookup');
        const elapsed = Math.round((Date.now() - start) / 1000);
        console.log(`\n✅ ClinVar load complete:`);
        console.log(`   Lines processed:   ${lineCount.toLocaleString()}`);
        console.log(`   Variants inserted: ${insertCount.toLocaleString()}`);
        console.log(`   Lines skipped:     ${skipCount.toLocaleString()}`);
        console.log(`   Time:              ${elapsed}s`);
        console.log(`\nNext step: npm run load:pharmgkb`);
    }
    catch (err) {
        console.error('Load failed:', err.message);
        // Try to restore indexes even on failure
        try {
            await client.query('UPDATE pg_index SET indisready = true WHERE indrelid = \'variant_lookup\'::regclass AND NOT indisprimary');
        }
        catch (_) { }
        process.exit(1);
    }
    finally {
        client.release();
        await pool.end();
    }
}
loadClinVar();
//# sourceMappingURL=load-clinvar.js.map