/**
 * Diagnostic: Check Why Large Files Show Few Variants
 * 
 * This checks the database to see what was actually saved
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5432'),
  database: process.env.PG_DATABASE || 'variants',
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || '',
});

async function checkFilteringIssue() {
  console.log('🔍 Checking Filtering Issue for Large Files\n');
  
  try {
    // Get recent analyses
    const analyses = await pool.query(`
      SELECT 
        id,
        user_id,
        status,
        created_at,
        (results->>'batch_info')::jsonb->'total_variants' as total_variants,
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'health_insights')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'drug_response')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'fitness_recommendations')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'nutrition_advice')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'exercise_genomics')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'longevity_aging')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'reproductive_health')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'environmental_sensitivity')::jsonb)
        ) +
        (
          SELECT COUNT(*)
          FROM jsonb_each((results->>'food_sensitivities')::jsonb)
        ) as total_displayed
      FROM dna_analyses
      WHERE status = 'completed'
      ORDER BY created_at DESC
      LIMIT 5
    `);
    
    console.log('📊 Recent Analyses:\n');
    console.log('═══════════════════════════════════════════════════════════════════\n');
    
    for (const row of analyses.rows) {
      console.log(`Analysis ID: ${row.id}`);
      console.log(`Created: ${new Date(row.created_at).toLocaleString()}`);
      console.log(`Status: ${row.status}`);
      console.log(`Total Variants Uploaded: ${row.total_variants || 'unknown'}`);
      console.log(`Total Variants Displayed: ${row.total_displayed || 0}`);
      
      // Get detailed breakdown
      const details = await pool.query(`
        SELECT
          (SELECT COUNT(*) FROM jsonb_each((results->>'health_insights')::jsonb)) as health,
          (SELECT COUNT(*) FROM jsonb_each((results->>'drug_response')::jsonb)) as drug,
          (SELECT COUNT(*) FROM jsonb_each((results->>'fitness_recommendations')::jsonb)) as fitness,
          (SELECT COUNT(*) FROM jsonb_each((results->>'nutrition_advice')::jsonb)) as nutrition,
          (SELECT COUNT(*) FROM jsonb_each((results->>'exercise_genomics')::jsonb)) as exercise,
          (SELECT COUNT(*) FROM jsonb_each((results->>'longevity_aging')::jsonb)) as longevity,
          (SELECT COUNT(*) FROM jsonb_each((results->>'reproductive_health')::jsonb)) as reproductive,
          (SELECT COUNT(*) FROM jsonb_each((results->>'environmental_sensitivity')::jsonb)) as environmental,
          (SELECT COUNT(*) FROM jsonb_each((results->>'food_sensitivities')::jsonb)) as food
        FROM dna_analyses
        WHERE id = $1
      `, [row.id]);
      
      const d = details.rows[0];
      console.log(`\nBreakdown by Section:`);
      console.log(`  ├─ Health Insights: ${d.health}`);
      console.log(`  ├─ Drug Response: ${d.drug}`);
      console.log(`  ├─ Fitness: ${d.fitness}`);
      console.log(`  ├─ Nutrition: ${d.nutrition}`);
      console.log(`  ├─ Exercise: ${d.exercise}`);
      console.log(`  ├─ Longevity: ${d.longevity}`);
      console.log(`  ├─ Reproductive: ${d.reproductive}`);
      console.log(`  ├─ Environmental: ${d.environmental}`);
      console.log(`  └─ Food: ${d.food}`);
      console.log('\n═══════════════════════════════════════════════════════════════════\n');
    }
    
    // Check if there's a pattern
    console.log('\n📈 Analysis:');
    
    const large = analyses.rows.filter(r => parseInt(r.total_variants) >= 900000);
    const small = analyses.rows.filter(r => parseInt(r.total_variants) < 900000 && parseInt(r.total_variants) > 0);
    
    if (large.length > 0) {
      const avgLarge = large.reduce((sum, r) => sum + parseInt(r.total_displayed || 0), 0) / large.length;
      console.log(`Large files (900K+ variants): Average ${avgLarge.toFixed(0)} variants displayed`);
    }
    
    if (small.length > 0) {
      const avgSmall = small.reduce((sum, r) => sum + parseInt(r.total_displayed || 0), 0) / small.length;
      console.log(`Small files (<900K variants): Average ${avgSmall.toFixed(0)} variants displayed`);
    }
    
    if (large.length > 0 && small.length > 0) {
      const avgLarge = large.reduce((sum, r) => sum + parseInt(r.total_displayed || 0), 0) / large.length;
      const avgSmall = small.reduce((sum, r) => sum + parseInt(r.total_displayed || 0), 0) / small.length;
      
      if (avgLarge < avgSmall / 2) {
        console.log('\n⚠️  WARNING: Large files showing significantly fewer variants!');
        console.log('This suggests a filtering issue or data quality problem.');
      } else {
        console.log('\n✅ Pattern looks normal - variation is expected based on genetic content.');
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkFilteringIssue();
