"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Creates the dna_analyses table in local PostgreSQL
 * Usage: npm run setup:analyses
 */
const postgres_1 = require("../db/postgres");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
async function setup() {
    console.log('Creating dna_analyses table in local PostgreSQL...');
    await (0, postgres_1.query)(`
    CREATE TABLE IF NOT EXISTS dna_analyses (
      id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID          NOT NULL,
      status      VARCHAR(20)   NOT NULL DEFAULT 'processing',
      results     JSONB,
      created_at  TIMESTAMPTZ   DEFAULT NOW(),
      updated_at  TIMESTAMPTZ   DEFAULT NOW()
    )
  `);
    await (0, postgres_1.query)(`
    CREATE INDEX IF NOT EXISTS idx_dna_analyses_user
      ON dna_analyses(user_id, created_at DESC)
  `);
    await (0, postgres_1.query)(`
    CREATE INDEX IF NOT EXISTS idx_dna_analyses_status
      ON dna_analyses(status)
  `);
    // Verify
    const rows = await (0, postgres_1.query)(`
    SELECT COUNT(*) AS n FROM dna_analyses
  `);
    console.log('✅ dna_analyses table ready   current rows:', rows[0].n);
    process.exit(0);
}
setup().catch(err => {
    console.error('❌ Setup failed:', err.message);
    process.exit(1);
});
//# sourceMappingURL=setup-analyses-table.js.map