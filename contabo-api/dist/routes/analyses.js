"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * DNA Analyses storage   local PostgreSQL instead of Supabase
 *
 * Routes:
 *   POST   /api/analyses             create new analysis record
 *   GET    /api/analyses/:userId     get latest analysis for user
 *   PATCH  /api/analyses/:id         update analysis (progress / results)
 *   GET    /api/analyses/:userId/progress/:id   lightweight progress poll
 */
const express_1 = require("express");
const postgres_1 = require("../db/postgres");
const router = (0, express_1.Router)();
// ── POST /api/analyses ─────────────────────────────────────────
// Create a new pending analysis record
router.post('/', async (req, res) => {
    const { user_id, status = 'processing', results = null } = req.body;
    if (!user_id) {
        return res.status(400).json({ error: 'user_id is required' });
    }
    try {
        const rows = await (0, postgres_1.query)(`
      INSERT INTO dna_analyses (user_id, status, results, created_at, updated_at)
      VALUES ($1, $2, $3, NOW(), NOW())
      RETURNING id, user_id, status, created_at, updated_at
    `, [user_id, status, results ? JSON.stringify(results) : null]);
        return res.status(201).json(rows[0]);
    }
    catch (err) {
        console.error('[Analyses] Create error:', err.message);
        return res.status(500).json({ error: err.message });
    }
});
// ── GET /api/analyses/:userId ──────────────────────────────────
// Get latest completed analysis for a user
router.get('/:userId', async (req, res) => {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit || '1');
    try {
        const rows = await (0, postgres_1.query)(`
      SELECT id, user_id, status, results, created_at, updated_at
      FROM dna_analyses
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `, [userId, limit]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'No analysis found for user' });
        }
        return res.json(limit === 1 ? rows[0] : rows);
    }
    catch (err) {
        console.error('[Analyses] Get error:', err.message);
        return res.status(500).json({ error: err.message });
    }
});
// ── GET /api/analyses/:userId/progress/:id ─────────────────────
// Lightweight progress poll   returns only status + progress field
router.get('/:userId/progress/:id', async (req, res) => {
    const { userId, id } = req.params;
    try {
        const rows = await (0, postgres_1.query)(`
      SELECT id, status, results->'progress' AS progress, updated_at
      FROM dna_analyses
      WHERE id = $1 AND user_id = $2
    `, [id, userId]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Analysis not found' });
        }
        return res.json(rows[0]);
    }
    catch (err) {
        console.error('[Analyses] Progress error:', err.message);
        return res.status(500).json({ error: err.message });
    }
});
// ── PATCH /api/analyses/:id ────────────────────────────────────
// Update analysis results or status
router.patch('/:id', async (req, res) => {
    const { id } = req.params;
    const { status, results } = req.body;
    if (!status && !results) {
        return res.status(400).json({ error: 'status or results required' });
    }
    try {
        // Build dynamic update   merge results with existing using JSONB ||
        let sql;
        let params;
        if (status && results) {
            sql = `
        UPDATE dna_analyses
        SET status = $1,
            results = COALESCE(results, '{}'::jsonb) || $2::jsonb,
            updated_at = NOW()
        WHERE id = $3
        RETURNING id, status, updated_at
      `;
            params = [status, JSON.stringify(results), id];
        }
        else if (status) {
            sql = `
        UPDATE dna_analyses
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING id, status, updated_at
      `;
            params = [status, id];
        }
        else {
            // results only   merge with existing using JSONB operator
            sql = `
        UPDATE dna_analyses
        SET results = COALESCE(results, '{}'::jsonb) || $1::jsonb,
            updated_at = NOW()
        WHERE id = $2
        RETURNING id, status, updated_at
      `;
            params = [JSON.stringify(results), id];
        }
        const rows = await (0, postgres_1.query)(sql, params);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Analysis not found' });
        }
        return res.json(rows[0]);
    }
    catch (err) {
        console.error('[Analyses] Update error:', err.message);
        return res.status(500).json({ error: err.message });
    }
});
// ── DELETE /api/analyses/user/:userId ─────────────────────────
// Clean up all analyses for a user (admin use)
router.delete('/user/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const rows = await (0, postgres_1.query)(`
      DELETE FROM dna_analyses WHERE user_id = $1 RETURNING id
    `, [userId]);
        return res.json({ deleted: rows.length });
    }
    catch (err) {
        console.error('[Analyses] Delete error:', err.message);
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
//# sourceMappingURL=analyses.js.map