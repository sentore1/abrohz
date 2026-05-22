// Check AI analysis quality and coverage
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://hxasxwcbatbhjzqhauxl.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4YXN4d2NiYXRiaGp6cWhhdXhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5Mzg4OTMsImV4cCI6MjA1ODUxNDg5M30.ibRLha4AxqfkgoWTOo0aSpMsYAVX_weT9r_O-mBLjjE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAIAnalysis() {
  console.log('🔍 Checking AI Analysis Results...\n');
  
  const { data, error } = await supabase
    .from('dna_analyses')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1);
  
  if (error) {
    console.error('❌ Database error:', error);
    return;
  }
  
  if (!data || data.length === 0) {
    console.log('❌ No DNA analyses found in database');
    console.log('\n📝 TO FIX:');
    console.log('1. Go to: http://localhost:3000/dashboard');
    console.log('2. Upload a DNA file (or use sample-dna-data.txt)');
    console.log('3. Wait for processing to complete');
    console.log('4. Run this script again\n');
    return;
  }
  
  const analysis = data[0];
  console.log('✅ Found DNA analysis record\n');
  console.log('═══════════════════════════════════════');
  console.log(`📊 ANALYSIS OVERVIEW`);
  console.log('═══════════════════════════════════════');
  console.log(`ID: ${analysis.id}`);
  console.log(`User ID: ${analysis.user_id}`);
  console.log(`Status: ${analysis.status}`);
  console.log(`Created: ${new Date(analysis.created_at).toLocaleString()}`);
  console.log(`Updated: ${new Date(analysis.updated_at).toLocaleString()}`);
  
  if (!analysis.results) {
    console.log('\n⚠️  No results object found');
    console.log('Status:', analysis.status);
    if (analysis.status === 'processing') {
      console.log('⏳ Analysis is still processing. Please wait...');
    }
    return;
  }
  
  const results = analysis.results;
  
  console.log('\n═══════════════════════════════════════');
  console.log('🧬 AI ANALYSIS RESULTS');
  console.log('═══════════════════════════════════════\n');
  
  // Check all 9 categories
  const categories = [
    { key: 'health_insights', name: 'Health Insights' },
    { key: 'fitness_recommendations', name: 'Fitness Recommendations' },
    { key: 'nutrition_advice', name: 'Nutrition Advice' },
    { key: 'drug_response', name: 'Drug Response (Pharmacogenomics)' },
    { key: 'reproductive_health', name: 'Reproductive Health' },
    { key: 'exercise_genomics', name: 'Exercise Genomics' },
    { key: 'environmental_sensitivity', name: 'Environmental Sensitivity' },
    { key: 'longevity_aging', name: 'Longevity & Aging' },
    { key: 'food_sensitivities', name: 'Food Sensitivities' }
  ];
  
  let totalVariantsAnalyzed = 0;
  let categoriesWithData = 0;
  let sampleInsights = [];
  
  categories.forEach(category => {
    const categoryData = results[category.key];
    
    if (categoryData && typeof categoryData === 'object') {
      const variantCount = Object.keys(categoryData).length;
      totalVariantsAnalyzed += variantCount;
      
      if (variantCount > 0) {
        categoriesWithData++;
        console.log(`✅ ${category.name}: ${variantCount} variants`);
        
        // Show sample insights
        const variants = Object.entries(categoryData).slice(0, 2);
        variants.forEach(([rsId, variant]) => {
          if (variant && variant.insight) {
            console.log(`   └─ ${rsId} (${variant.genotype}): ${variant.insight.substring(0, 80)}...`);
            sampleInsights.push({ rsId, category: category.name, variant });
          }
        });
      } else {
        console.log(`⚪ ${category.name}: 0 variants (empty)`);
      }
    } else {
      console.log(`❌ ${category.name}: Missing or invalid`);
    }
  });
  
  console.log('\n═══════════════════════════════════════');
  console.log('📈 ANALYSIS SUMMARY');
  console.log('═══════════════════════════════════════');
  console.log(`Total Variants Analyzed: ${totalVariantsAnalyzed}`);
  console.log(`Categories with Data: ${categoriesWithData}/9`);
  console.log(`Coverage: ${Math.round((categoriesWithData / 9) * 100)}%`);
  
  if (results.batch_info) {
    console.log(`\nBatch Info:`);
    console.log(`  - Total Batches: ${results.batch_info.total_batches || 'N/A'}`);
    console.log(`  - Variants with Insights: ${results.batch_info.variants_with_insights || 'N/A'}`);
    console.log(`  - Success Rate: ${results.batch_info.success_rate || 'N/A'}`);
  }
  
  // Quality assessment
  console.log('\n═══════════════════════════════════════');
  console.log('🎯 QUALITY ASSESSMENT');
  console.log('═══════════════════════════════════════');
  
  if (totalVariantsAnalyzed === 0) {
    console.log('❌ POOR: No variants analyzed by AI');
    console.log('   Issue: AI did not return any variant insights');
    console.log('   Check: OpenAI API logs for errors');
  } else if (totalVariantsAnalyzed < 5) {
    console.log('⚠️  LOW: Very few variants analyzed');
    console.log(`   Only ${totalVariantsAnalyzed} variants have insights`);
    console.log('   Expected: At least 70% of uploaded variants');
  } else if (categoriesWithData < 5) {
    console.log('⚠️  MODERATE: Limited category coverage');
    console.log(`   Only ${categoriesWithData}/9 categories have data`);
    console.log('   Expected: All 9 categories should have data');
  } else {
    console.log('✅ GOOD: AI analysis is working properly');
    console.log(`   ${totalVariantsAnalyzed} variants analyzed across ${categoriesWithData} categories`);
  }
  
  // Show detailed sample
  if (sampleInsights.length > 0) {
    console.log('\n═══════════════════════════════════════');
    console.log('🔬 SAMPLE INSIGHTS (First 3)');
    console.log('═══════════════════════════════════════\n');
    
    sampleInsights.slice(0, 3).forEach(({ rsId, category, variant }) => {
      console.log(`${rsId} - ${category}`);
      console.log(`Genotype: ${variant.genotype}`);
      console.log(`Insight: ${variant.insight}`);
      if (variant.risk_level) console.log(`Risk Level: ${variant.risk_level}`);
      if (variant.recommendations) console.log(`Recommendations: ${variant.recommendations.join(', ')}`);
      console.log('');
    });
  }
  
  // Recommendations
  console.log('═══════════════════════════════════════');
  console.log('💡 RECOMMENDATIONS');
  console.log('═══════════════════════════════════════');
  
  if (totalVariantsAnalyzed === 0) {
    console.log('1. Check OpenAI API key in .env.local');
    console.log('2. Check server logs for API errors');
    console.log('3. Try uploading a new file');
  } else if (totalVariantsAnalyzed < 10) {
    console.log('1. Upload a larger DNA file for better analysis');
    console.log('2. Check if batch processing completed successfully');
    console.log('3. Review server logs for any warnings');
  } else {
    console.log('✅ Everything looks good!');
    console.log('View results at: http://localhost:3000/dashboard/results');
  }
  
  console.log('\n');
}

checkAIAnalysis().catch(console.error);
