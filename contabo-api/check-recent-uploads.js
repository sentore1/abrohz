const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'variants',
  user: 'postgres',
  password: '',
});

async function checkRecentUploads() {
  try {
    const result = await pool.query(`
      SELECT 
        id, 
        created_at, 
        (results->'batch_info'->>'total_variants')::int as total_uploaded,
        status
      FROM dna_analyses 
      WHERE status = 'completed' 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    console.log('\n📊 Recent Uploads:\n');
    console.log('═══════════════════════════════════════════════════════════════════\n');
    
    for (const row of result.rows) {
      console.log(`ID: ${row.id.substring(0, 12)}...`);
      console.log(`Date: ${new Date(row.created_at).toLocaleString()}`);
      console.log(`Uploaded: ${row.total_uploaded?.toLocaleString() || 'unknown'} variants`);
      console.log(`Status: ${row.status}`);
      
      // Get section counts
      const sections = await pool.query(`
        SELECT
          jsonb_object_keys(results->'health_insights') as keys
        FROM dna_analyses
        WHERE id = $1
        LIMIT 1
      `, [row.id]);
      
      // Count variants in each section
      const counts = await pool.query(`
        SELECT
          (SELECT COUNT(*) FROM jsonb_object_keys(results->'health_insights')) as health,
          (SELECT COUNT(*) FROM jsonb_object_keys(results->'drug_response')) as drug,
          (SELECT COUNT(*) FROM jsonb_object_keys(results->'fitness_recommendations')) as fitness,
          (SELECT COUNT(*) FROM jsonb_object_keys(results->'nutrition_advice')) as nutrition
        FROM dna_analyses
        WHERE id = $1
      `, [row.id]);
      
      if (counts.rows[0]) {
        const total = Object.values(counts.rows[0]).reduce((sum, val) => sum + parseInt(val || 0), 0);
        console.log(`Displayed: ${total} variants\n`);
        console.log(`  Health: ${counts.rows[0].health}`);
        console.log(`  Drug: ${counts.rows[0].drug}`);
        console.log(`  Fitness: ${counts.rows[0].fitness}`);
        console.log(`  Nutrition: ${counts.rows[0].nutrition}`);
      }
      
      console.log('\n───────────────────────────────────────────────────────────────────\n');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkRecentUploads();
