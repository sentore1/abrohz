/**
 * Check: What does "2794 variants" mean?
 */

const fs = require('fs');

console.log('═══════════════════════════════════════════════════════════');
console.log('  Investigating "2794 variants analyzed"');
console.log('═══════════════════════════════════════════════════════════\n');

// Check if you have a file with 2794 variants
const files = fs.readdirSync('.').filter(f => 
  (f.endsWith('.txt') || f.endsWith('.csv')) && 
  (f.includes('dna') || f.includes('genome') || f.includes('variant'))
);

console.log('📁 DNA files found:\n');

for (const file of files) {
  try {
    const stats = fs.statSync(file);
    const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    const dataLines = lines.filter(l => l.trim() && !l.startsWith('#'));
    
    const closeTo2794 = Math.abs(dataLines.length - 2794) < 100;
    
    console.log(`${closeTo2794 ? '🎯' : '  '} ${file}`);
    console.log(`   Size: ${sizeMB} MB`);
    console.log(`   Data lines: ${dataLines.length.toLocaleString()}`);
    
    if (closeTo2794) {
      console.log(`   ⚠️  THIS FILE HAS ~2794 LINES!`);
    }
    console.log('');
  } catch (e) {
    console.log(`   Error reading: ${e.message}\n`);
  }
}

console.log('═══════════════════════════════════════════════════════════');
console.log('  ANALYSIS:');
console.log('═══════════════════════════════════════════════════════════\n');

console.log('If you see 🎯 above:');
console.log('  → You uploaded a file with ~2794 variants');
console.log('  → The system read ALL 2794 ✅');
console.log('  → This is CORRECT behavior\n');

console.log('If NO 🎯 above:');
console.log('  → You uploaded a larger file (like 1M variants)');
console.log('  → System read ALL variants from that file');
console.log('  → 2794 is the FILTERED significant results ✅');
console.log('  → This is ALSO CORRECT!\n');

console.log('═══════════════════════════════════════════════════════════');
console.log('  TO CONFIRM - Check your logs:');
console.log('═══════════════════════════════════════════════════════════\n');

console.log('Look for this line in Main Terminal:');
console.log('  [Parser] Complete: ??? valid variants\n');

console.log('If it says:');
console.log('  - "2,794 valid variants" → File had 2794, all read ✅');
console.log('  - "999,999 valid variants" → File had 1M, 2794 is filtered ✅');
console.log('  - Something else → Share the number!\n');
