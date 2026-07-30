const { Pool } = require('pg');

const pgPool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'variants',
  user: 'postgres',
  password: '',
});

async function test() {
  try {
    console.log('Testing basic query...');
    const result = await pgPool.query('SELECT COUNT(*) as total FROM variant_lookup');
    console.log('✅ Count query works:', result.rows[0].total);
    
    console.log('\nTesting SELECT with LIMIT 1...');
    const result2 = await pgPool.query('SELECT rsid_num, chromosome FROM variant_lookup LIMIT 1');
    console.log('✅ SELECT works:', result2.rows[0]);
    
    console.log('\nTesting SELECT with all columns LIMIT 1...');
    const result3 = await pgPool.query('SELECT * FROM variant_lookup LIMIT 1');
    console.log('✅ Full SELECT works');
    console.log('Columns:', Object.keys(result3.rows[0]));
    
    console.log('\nTesting batch SELECT...');
    const result4 = await pgPool.query(`
      SELECT 
        rsid_num,
        COALESCE(chromosome, '') as chromosome,
        COALESCE(position, 0) as position
      FROM variant_lookup
      ORDER BY rsid_num
      LIMIT 100
    `);
    console.log('✅ Batch SELECT works, got', result4.rows.length, 'rows');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Detail:', error.detail);
    console.error('Position:', error.position);
  } finally {
    await pgPool.end();
  }
}

test();
