/**
 * Debug script to check the latest analysis results
 * Run this after uploading the 1M file to see what's actually stored
 * 
 * Run from root: node debug-1m-results.js
 */

// Try to load pg from contabo-api
let Client;
try {
  Client = require('./contabo-api/node_modules/pg').Client;
} catch {
  try {
    Client = require('pg').Client;
  } catch {
    console.error('❌ pg module not found. Installing...');
    console.error('Run: npm install pg');
    process.exit(1);
  }
}

async function checkLatestAnalysis() {
  const client = new Client({
    host: 'localhost',
    port: 5433,
    database: 'postgres',
    user: 'postgres',
    password: 'password',
  });

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL');

    // Get latest analysis
    const result = await client.query(`
      SELECT 
        id,
        status,
        created_at,
        updated_at,
        jsonb_pretty(results->'batch_info') as batch_info,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'health_insights')) as health_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'drug_response')) as drug_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'fitness_recommendations')) as fitness_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'nutrition_advice')) as nutrition_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'longevity_aging')) as longevity_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'reproductive_health')) as reproductive_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'exercise_genomics')) as exercise_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'environmental_sensitivity')) as environmental_count,
        (SELECT COUNT(*) FROM jsonb_object_keys(results->'food_sensitivities')) as food_count
      FROM dna_analyses 
      ORDER BY created_at DESC 
      LIMIT 1
    `);

    if (result.rows.length === 0) {
      console.log('❌ No analysis found in database');
      return;
    }

    const analysis = result.rows[0];
    console.log('\n📊 Latest Analysis:');
    console.log('==================');
    console.log(`ID: ${analysis.id}`);
    console.log(`Status: ${analysis.status}`);
    console.log(`Created: ${analysis.created_at}`);
    console.log(`Updated: ${analysis.updated_at}`);
    console.log('\n📈 Batch Info:');
    console.log(analysis.batch_info);
    console.log('\n🧬 Results by Category:');
    console.log(`  Health Insights: ${analysis.health_count}`);
    console.log(`  Drug Response: ${analysis.drug_count}`);
    console.log(`  Fitness: ${analysis.fitness_count}`);
    console.log(`  Nutrition: ${analysis.nutrition_count}`);
    console.log(`  Longevity: ${analysis.longevity_count}`);
    console.log(`  Reproductive: ${analysis.reproductive_count}`);
    console.log(`  Exercise: ${analysis.exercise_count}`);
    console.log(`  Environmental: ${analysis.environmental_count}`);
    console.log(`  Food: ${analysis.food_count}`);
    
    const totalVariants = parseInt(analysis.health_count) + parseInt(analysis.drug_count) + 
                          parseInt(analysis.fitness_count) + parseInt(analysis.nutrition_count) +
                          parseInt(analysis.longevity_count) + parseInt(analysis.reproductive_count) +
                          parseInt(analysis.exercise_count) + parseInt(analysis.environmental_count) +
                          parseInt(analysis.food_count);
    
    console.log(`\n✨ TOTAL STORED VARIANTS: ${totalVariants.toLocaleString()}`);
    
    if (totalVariants === 0) {
      console.log('\n❌ PROBLEM: No variants stored!');
      console.log('\nChecking raw results structure...');
      
      const rawResult = await client.query(`
        SELECT 
          results->'progress' as progress,
          jsonb_object_keys(results) as result_keys
        FROM dna_analyses 
        WHERE id = $1
      `, [analysis.id]);
      
      console.log('\nResult keys:', rawResult.rows.map(r => r.result_keys));
      console.log('\nProgress:', rawResult.rows[0]?.progress);
    } else {
      console.log('\n✅ Results are being stored correctly!');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await client.end();
  }
}

checkLatestAnalysis();
