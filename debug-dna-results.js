// Debug script to check DNA analysis results in database
// Run with: node debug-dna-results.js

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hxasxwcbatbhjzqhauxl.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5Mzg4OTMsImV4cCI6MjA1ODUxNDg5M30.ibRLha4AxqfkgoWTOo0aSpMsYAVX_weT9r_O-mBLjjE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDnaResults() {
  console.log('Checking DNA analysis results...\n');
  
  // Get all DNA analyses
  const { data, error } = await supabase
    .from('dna_analyses')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching data:', error);
    return;
  }
  
  if (!data || data.length === 0) {
    console.log('❌ No DNA analyses found in database');
    return;
  }
  
  console.log(`✅ Found ${data.length} DNA analysis record(s)\n`);
  
  data.forEach((analysis, index) => {
    console.log(`\n=== Analysis #${index + 1} ===`);
    console.log(`ID: ${analysis.id}`);
    console.log(`User ID: ${analysis.user_id}`);
    console.log(`Status: ${analysis.status}`);
    console.log(`Created: ${analysis.created_at}`);
    console.log(`Updated: ${analysis.updated_at}`);
    console.log(`Has Results: ${!!analysis.results}`);
    
    if (analysis.results) {
      const resultKeys = Object.keys(analysis.results);
      console.log(`Result Keys (${resultKeys.length}):`, resultKeys);
      
      // Check each section
      resultKeys.forEach(key => {
        const section = analysis.results[key];
        if (typeof section === 'object' && section !== null) {
          const variantCount = Object.keys(section).length;
          console.log(`  - ${key}: ${variantCount} items`);
        }
      });
    } else {
      console.log('⚠️  No results object found');
    }
  });
}

checkDnaResults().catch(console.error);
