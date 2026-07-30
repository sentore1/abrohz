const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5433/postgres'
});

async function checkResults() {
  await client.connect();
  
  const result = await client.query(`
    SELECT 
      id,
      status,
      created_at,
      jsonb_pretty(results->'batch_info') as batch_info,
      jsonb_object_keys(results) as sections
    FROM dna_analyses 
    WHERE user_id = 'e979455a-9388-403e-89f7-86fc20e1ee19'
    ORDER BY created_at DESC 
    LIMIT 1
  `);
  
  console.log('\n=== LATEST ANALYSIS ===');
  console.log('ID:', result.rows[0]?.id);
  console.log('Status:', result.rows[0]?.status);
  console.log('Created:', result.rows[0]?.created_at);
  console.log('\nBatch Info:', result.rows[0]?.batch_info);
  
  // Get section counts
  const sections = await client.query(`
    SELECT 
      id,
      jsonb_object_keys(results->'health_insights') as health_count,
      jsonb_object_keys(results->'drug_response') as drug_count
    FROM dna_analyses 
    WHERE user_id = 'e979455a-9388-403e-89f7-86fc20e1ee19'
    ORDER BY created_at DESC 
    LIMIT 1
  `);
  
  console.log('\nSections:', sections.rows.length > 0 ? 'Found' : 'Empty');
  
  await client.end();
}

checkResults().catch(console.error);
