"use strict";
/**
 * Database Setup Script
 * Run once to create all tables and indexes
 * Usage: npm run db:setup
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
async function setupDatabase() {
    const pool = new pg_1.Pool({
        host: process.env.PG_HOST || 'localhost',
        port: parseInt(process.env.PG_PORT || '5432'),
        database: process.env.PG_DATABASE || 'variants',
        user: process.env.PG_USER || 'postgres',
        password: process.env.PG_PASSWORD || '',
    });
    console.log('Connecting to PostgreSQL...');
    try {
        const client = await pool.connect();
        console.log('Connected successfully');
        // Read and execute schema
        const schemaPath = path_1.default.join(__dirname, '..', 'db', 'schema.sql');
        const schema = fs_1.default.readFileSync(schemaPath, 'utf8');
        console.log('Creating schema...');
        await client.query(schema);
        console.log('Schema created successfully');
        // Verify tables exist
        const tables = await client.query(`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);
        console.log('\nTables created:');
        tables.rows.forEach(r => console.log(`  ✓ ${r.tablename}`));
        // Show storage estimate
        const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM variant_lookup)     AS variants,
        (SELECT COUNT(*) FROM ai_variant_cache)   AS ai_cache,
        (SELECT COUNT(*) FROM significance_types) AS sig_types,
        (SELECT COUNT(*) FROM risk_levels)        AS risk_levels
    `);
        console.log('\nInitial counts:');
        const row = counts.rows[0];
        console.log(`  variant_lookup:    ${row.variants}`);
        console.log(`  ai_variant_cache:  ${row.ai_cache}`);
        console.log(`  significance_types: ${row.sig_types}`);
        console.log(`  risk_levels:        ${row.risk_levels}`);
        client.release();
        console.log('\nDatabase setup complete. Ready to load variant data.');
        console.log('Next step: npm run load:clinvar');
    }
    catch (err) {
        console.error('Setup failed:', err.message);
        console.error('\nMake sure PostgreSQL is running and the database exists.');
        console.error('To create the database:');
        console.error('  psql -U postgres -c "CREATE DATABASE variants;"');
        process.exit(1);
    }
    finally {
        await pool.end();
    }
}
setupDatabase();
//# sourceMappingURL=setup-db.js.map