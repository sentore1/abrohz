/**
 * Debug script to see the RAW results structure
 */

let Client;
try {
  Client = require('./contabo-api/node_modules/pg').Client;
} catch {
  Client = require('pg').Client;
}

async function checkRawResults() {
  const client = new Client({
    host: 'localhost',
    port: 5433,
    database: 'postgres',
    user: 'postgres',
    password: 'password',
  });

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL\n');

    const result = await client.query(`
      SELECT 
        id,
        status,
        created_at,
        updated_at,
        results
      FROM dna_analyses 
      ORDER BY created_at DESC 
      LIMIT 1
    `);

    if (result.rows.length === 0) {
      console.log('❌ No analysis found');
      return;
    }

    const analysis = result.rows[0];
    const results = analysis.results;

    console.log('📊 Analysis ID:', analysis.id);
    console.log('Status:', analysis.status);
    console.log('\n🔍 Results Structure:');
    console.log('================================');
    console.log('Top-level keys:', Object.keys(results));
    console.log('\n📈 Batch Info:');
    console.log(JSON.stringify(results.batch_info, null, 2));
    console.log('\n📊 Stats:');
    console.log(JSON.stringify(results.stats, null, 2));
    console.log('\n📋 Progress:');
    console.log(JSON.stringify(results.progress, null, 2));
    
    // Check each section
    const sections = [
      'health_insights',
      'drug_response', 
      'fitness_recommendations',
      'nutrition_advice',
      'longevity_aging',
      'reproductive_health',
      'exercise_genomics',
      'environmental_sensitivity',
      'food_sensitivities'
    ];
    
    console.log('\n🧬 Health Sections:');
    console.log('================================');
    for (const section of sections) {
      if (results[section]) {
        const count = Object.keys(results[section]).length;
        console.log(`  ${section}: ${count} variants`);
        if (count > 0) {
          const firstKey = Object.keys(results[section])[0];
          console.log(`    First variant (${firstKey}):`, JSON.stringify(results[section][firstKey], null, 2).substring(0, 200));
        }
      } else {
        console.log(`  ${section}: MISSING`);
      }
    }
    
    // Check if there's original_genetic_data
    if (results.original_genetic_data) {
      const count = Object.keys(results.original_genetic_data).length;
      console.log(`\n📝 original_genetic_data: ${count} entries`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

checkRawResults();
