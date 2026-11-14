/**
 * RNA Analyses storage — local PostgreSQL (same pattern as analyses.ts)
 *
 * Routes:
 *   POST   /api/rna-analyses              — create new RNA analysis record
 *   GET    /api/rna-analyses/:userId      — get latest RNA analysis for user
 *   GET    /api/rna-analyses/:userId/progress/:id — lightweight progress poll
 *   PATCH  /api/rna-analyses/:id         — update RNA analysis (progress / results)
 *   POST   /api/rna-analyses/:id/expression — batch insert expression rows into ClickHouse
 *   DELETE /api/rna-analyses/user/:userId — clean up all RNA analyses for a user
 */
import { Router, Request, Response } from 'express';
import { query } from '../db/postgres';
import { insertRnaExpression, type RnaExpressionRow } from '../db/clickhouse-rna';

const router = Router();

// ── POST /api/rna-analyses ────────────────────────────────────
router.post('/', async (req: Request, res: Response) => {
  const { user_id, status = 'processing', results = null, progress = null } = req.body;

  if (!user_id) {
    return res.status(400).json({ error: 'user_id is required' });
  }

  try {
    const rows = await query(`
      INSERT INTO rna_analyses (user_id, status, results, progress, created_at, updated_at)
      VALUES ($1, $2, $3, $4, NOW(), NOW())
      RETURNING id, user_id, status, created_at, updated_at
    `, [user_id, status, results ? JSON.stringify(results) : null, progress ? JSON.stringify(progress) : null]);

    return res.status(201).json(rows[0]);
  } catch (err: any) {
    console.error('[RNA Analyses] Create error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── GET /api/rna-analyses/:userId ─────────────────────────────
router.get('/:userId', async (req: Request, res: Response) => {
  const { userId } = req.params;
  const limit = parseInt(req.query.limit as string || '1');

  try {
    const rows = await query(`
      SELECT id, user_id, status, results, progress, created_at, updated_at
      FROM rna_analyses
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `, [userId, limit]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No RNA analysis found for user' });
    }

    return res.json(limit === 1 ? rows[0] : rows);
  } catch (err: any) {
    console.error('[RNA Analyses] Get error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── GET /api/rna-analyses/:userId/progress/:id ────────────────
router.get('/:userId/progress/:id', async (req: Request, res: Response) => {
  const { userId, id } = req.params;

  try {
    const rows = await query(`
      SELECT id, status, progress, updated_at
      FROM rna_analyses
      WHERE id = $1 AND user_id = $2
    `, [id, userId]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'RNA analysis not found' });
    }

    return res.json(rows[0]);
  } catch (err: any) {
    console.error('[RNA Analyses] Progress error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── PATCH /api/rna-analyses/:id ───────────────────────────────
router.patch('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, results, progress } = req.body;

  if (!status && !results && !progress) {
    return res.status(400).json({ error: 'status, results, or progress required' });
  }

  try {
    // Build update dynamically, merging JSONB where needed
    if (status && results && progress) {
      const rows = await query(`
        UPDATE rna_analyses
        SET status = $1,
            results = COALESCE(results, '{}'::jsonb) || $2::jsonb,
            progress = $3::jsonb,
            updated_at = NOW()
        WHERE id = $4
        RETURNING id, status, updated_at
      `, [status, JSON.stringify(results), JSON.stringify(progress), id]);
      return rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Not found' });
    }

    if (status && results) {
      const rows = await query(`
        UPDATE rna_analyses
        SET status = $1,
            results = COALESCE(results, '{}'::jsonb) || $2::jsonb,
            updated_at = NOW()
        WHERE id = $3
        RETURNING id, status, updated_at
      `, [status, JSON.stringify(results), id]);
      return rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Not found' });
    }

    if (status && progress) {
      const rows = await query(`
        UPDATE rna_analyses
        SET status = $1, progress = $2::jsonb, updated_at = NOW()
        WHERE id = $3
        RETURNING id, status, updated_at
      `, [status, JSON.stringify(progress), id]);
      return rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Not found' });
    }

    if (results) {
      const rows = await query(`
        UPDATE rna_analyses
        SET results = COALESCE(results, '{}'::jsonb) || $1::jsonb, updated_at = NOW()
        WHERE id = $2
        RETURNING id, status, updated_at
      `, [JSON.stringify(results), id]);
      return rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Not found' });
    }

    if (progress) {
      const rows = await query(`
        UPDATE rna_analyses
        SET progress = $1::jsonb, updated_at = NOW()
        WHERE id = $2
        RETURNING id, status, updated_at
      `, [JSON.stringify(progress), id]);
      return rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Not found' });
    }

    // status only
    const rows = await query(`
      UPDATE rna_analyses SET status = $1, updated_at = NOW()
      WHERE id = $2 RETURNING id, status, updated_at
    `, [status, id]);
    return rows.length ? res.json(rows[0]) : res.status(404).json({ error: 'Not found' });

  } catch (err: any) {
    console.error('[RNA Analyses] Update error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── DELETE /api/rna-analyses/user/:userId ─────────────────────
router.delete('/user/:userId', async (req: Request, res: Response) => {
  const { userId } = req.params;

  try {
    const rows = await query(`
      DELETE FROM rna_analyses WHERE user_id = $1 RETURNING id
    `, [userId]);

    return res.json({ deleted: rows.length });
  } catch (err: any) {
    console.error('[RNA Analyses] Delete error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── POST /api/rna-analyses/:id/expression ─────────────────────
// Batch insert gene expression rows into ClickHouse for population analytics
router.post('/:id/expression', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { user_id, sample_id, genes } = req.body;

  if (!user_id || !genes || !Array.isArray(genes)) {
    return res.status(400).json({ error: 'user_id and genes array required' });
  }

  try {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const rows: RnaExpressionRow[] = genes.map((g: any) => ({
      user_id,
      sample_id:       sample_id || id,
      analysis_id:     id,
      gene_id:         g.gene_id || '',
      gene_name:       g.gene_name || g.gene_id || '',
      chromosome:      g.chromosome || '',
      tpm:             g.tpm ?? null,
      fpkm:            g.fpkm ?? null,
      raw_count:       g.raw_count ?? null,
      fold_change:     g.fold_change ?? null,
      expression_level: g.expression_level || 'unknown',
      tissue_type:     g.tissue_type || 'blood',
      upload_date:     now,
      analysis_date:   now,
    }));

    await insertRnaExpression(rows);

    return res.json({ inserted: rows.length });
  } catch (err: any) {
    console.error('[RNA Analyses] Expression insert error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// ── GET /api/rna-analyses/stats/overview ──────────────────────
// Admin overview of RNA analyses across all users
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const totalRows = await query(`
      SELECT count(*) AS total FROM rna_analyses
    `);

    const completedRows = await query(`
      SELECT count(*) AS total FROM rna_analyses WHERE status = 'completed'
    `);

    const processingRows = await query(`
      SELECT count(*) AS total FROM rna_analyses WHERE status = 'processing'
    `);

    // Sum of total_genes across all completed analyses
    const genesRows = await query(`
      SELECT COALESCE(SUM((results->'summary'->>'total_genes')::int), 0) AS total_genes
      FROM rna_analyses WHERE status = 'completed'
    `);

    return res.json({
      total_analyses:   totalRows[0]?.total || 0,
      completed:        completedRows[0]?.total || 0,
      processing:       processingRows[0]?.total || 0,
      total_genes_processed: genesRows[0]?.total_genes || 0,
    });
  } catch (err: any) {
    console.error('[RNA Analyses] Stats error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

export default router;
