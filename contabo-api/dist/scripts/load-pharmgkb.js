"use strict";
/**
 * PharmGKB Drug Response Data Loader
 * Loads pharmacogenomics variant data into PostgreSQL
 *
 * Usage: npm run load:pharmgkb
 *
 * Download from: https://api.pharmgkb.org/v1/download/file/data/variants.zip
 * Extract variants.tsv to data/pharmgkb_variants.tsv
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const readline_1 = __importDefault(require("readline"));
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const SOURCE_ID = 4; // pharmgkb
async function loadPharmGKB() {
    // Support both the extracted file and the variantAnnotations folder
    const dataDir = path_1.default.join(__dirname, '..', '..', 'data', 'pharmgkb');
    const dataPath = path_1.default.join(dataDir, 'var_drug_ann.tsv');
    const altPath = process.env.PHARMGKB_DATA_PATH ||
        path_1.default.join(__dirname, '..', '..', 'data', 'pharmgkb_variants.tsv');
    const filePath = fs_1.default.existsSync(dataPath) ? dataPath
        : fs_1.default.existsSync(altPath) ? altPath
            : null;
    if (!filePath) {
        console.log('PharmGKB data file not found.');
        console.log('Expected at: ' + dataPath);
        console.log('Or extract variantAnnotations.zip to data/pharmgkb/');
        process.exit(1);
    }
    console.log(`Loading PharmGKB from: ${filePath}`);
    const pool = new pg_1.Pool({
        host: process.env.PG_HOST || 'localhost',
        port: parseInt(process.env.PG_PORT || '5432'),
        database: process.env.PG_DATABASE || 'variants',
        user: process.env.PG_USER || 'postgres',
        password: process.env.PG_PASSWORD || '',
    });
    const client = await pool.connect();
    const start = Date.now();
    let insertCount = 0;
    let updateCount = 0;
    try {
        const fileStream = fs_1.default.createReadStream(dataPath);
        const rl = readline_1.default.createInterface({ input: fileStream, crlfDelay: Infinity });
        let lineCount = 0;
        let headers = [];
        await client.query('BEGIN');
        for await (const line of rl) {
            lineCount++;
            if (lineCount === 1) {
                headers = line.split('\t').map(h => h.trim());
                console.log('PharmGKB headers:', headers.slice(0, 6).join(', '));
                continue;
            }
            const cols = line.split('\t');
            if (cols.length < 4)
                continue;
            // Real PharmGKB var_drug_ann.tsv columns:
            // 0: Variant Annotation ID
            // 1: Variant/Haplotypes  ← rsID or haplotype like "CYP2D6*4"
            // 2: Gene
            // 3: Drug(s)
            // 4: PMID
            // 5: Phenotype Category
            // 6: Significance
            const variantRaw = cols[1]?.trim() || '';
            const gene = (cols[2]?.trim() || '').substring(0, 30);
            const drugs = cols[3]?.trim() || '';
            const significance = cols[6]?.trim() || '';
            // Only process entries with a real rsID
            if (!variantRaw || !variantRaw.match(/^rs\d+/i))
                continue;
            // Handle comma-separated rsIDs in one cell
            const rsids = variantRaw.split(',').map(s => s.trim())
                .filter(s => s.match(/^rs\d+/i));
            for (const rsRaw of rsids) {
                const rsNum = BigInt(rsRaw.replace(/^rs/i, ''));
                const drugList = drugs.split(';').map((d) => d.trim()).filter(Boolean);
                const result = await client.query(`
          UPDATE variant_lookup
          SET drug_response = $1,
              gene_symbol = COALESCE(NULLIF(gene_symbol, ''), $2)
          WHERE rsid_num = $3 AND rsid_prefix = 'rs'
          RETURNING rsid_num
        `, [
                    JSON.stringify({ drugs: drugList, significance }),
                    gene ? gene.substring(0, 30) : null,
                    rsNum,
                ]);
                if (result.rowCount && result.rowCount > 0) {
                    updateCount++;
                }
                else {
                    await client.query(`
            INSERT INTO variant_lookup
              (rsid_num, rsid_prefix, chromosome, gene_symbol, drug_response, source_id, last_updated)
            VALUES ($1, 'rs', '?', $2, $3, $4, $5)
            ON CONFLICT (rsid_num, rsid_prefix) DO UPDATE SET
              drug_response = EXCLUDED.drug_response
          `, [
                        rsNum,
                        gene ? gene.substring(0, 30) : null,
                        JSON.stringify({ drugs: drugList, significance }),
                        SOURCE_ID,
                        new Date().toISOString().split('T')[0],
                    ]);
                    insertCount++;
                }
            }
        }
        await client.query('COMMIT');
        const elapsed = Math.round((Date.now() - start) / 1000);
        console.log(`\n✅ PharmGKB load complete:`);
        console.log(`   Updated existing: ${updateCount.toLocaleString()}`);
        console.log(`   New insertions:   ${insertCount.toLocaleString()}`);
        console.log(`   Time:             ${elapsed}s`);
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('PharmGKB load failed:', err.message);
        process.exit(1);
    }
    finally {
        client.release();
        await pool.end();
    }
}
loadPharmGKB();
//# sourceMappingURL=load-pharmgkb.js.map