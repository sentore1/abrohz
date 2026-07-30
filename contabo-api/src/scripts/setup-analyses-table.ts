/**
 * Creates the dna_analyses table in local PostgreSQL
 * Usage: npm run setup:analyses
 */
import { query } from '../db/postgres';
import dotenv from 'dotenv';
dotenv.config();

async function setup() {
  console.log('Creating dna_analyses table in local PostgreSQL...');

  await query(`
    CREATE TABLE IF NOT EXISTS dna_analyses (
      id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID          NOT NULL,
      status      VARCHAR(20)   NOT NULL DEFAULT 'processing',
      results     JSONB,
      created_at  TIMESTAMPTZ   DEFAULT NOW(),
      updated_at  TIMESTAMPTZ   DEFAULT NOW()
    )
  `);

  await query(`
    CREATE INDEX IF NOT EXISTS idx_dna_analyses_user
      ON dna_analyses(user_id, created_at DESC)
  `);

  await query(`
    CREATE INDEX IF NOT EXISTS idx_dna_analyses_status
      ON dna_analyses(status)
  `);

  // Verify
  const rows = await query(`
    SELECT COUNT(*) AS n FROM dna_analyses
  `);

  console.log('✅ dna_analyses table ready — current rows:', rows[0].n);
  process.exit(0);
}

setup().catch(err => {
  console.error('❌ Setup failed:', err.message);
  process.exit(1);
});
