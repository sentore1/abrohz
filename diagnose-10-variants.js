/**
 * EMERGENCY DIAGNOSTIC: Why only 10 variants?
 * 
 * This script will help us figure out what's wrong.
 */

const fs = require('fs');
const path = require('path');

console.log('═══════════════════════════════════════════════════════════');
console.log('  EMERGENCY DIAGNOSTIC: Why Only 10 Variants?');
console.log('═══════════════════════════════════════════════════════════\n');

// Check all test files
console.log('📁 Checking test files in current directory:\n');

const files = fs.readdirSync('.').filter(f => 
  f.startsWith('test-dna') && f.endsWith('.txt')
);

if (files.length === 0) {
  console.log('❌ No test DNA files found!');
  console.log('   Generate one with: node test-large-file-upload.js 1000\n');
  process.exit(1);
}

for (const file of files) {
  const stats = fs.statSync(file);
  const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');
  const dataLines = lines.filter(l => l.trim() && !l.startsWith('#'));
  
  console.log(`File: ${file}`);
  console.log(`  Size: ${sizeMB} MB`);
  console.log(`  Total lines: ${lines.length.toLocaleString()}`);
  console.log(`  Data lines: ${dataLines.length.toLocaleString()}`);
  
  // Check first few data lines
  if (dataLines.length > 0) {
    console.log(`  First data line: ${dataLines[0].substring(0, 60)}...`);
    if (dataLines.length > 10) {
      console.log(`  Line 10: ${dataLines[9].substring(0, 60)}...`);
      console.log(`  Line 20: ${dataLines[19]?.substring(0, 60) || 'N/A'}...`);
    }
  }
  console.log('');
}

// Now check recent uploads - look at browser localStorage or database
console.log('\n═══════════════════════════════════════════════════════════');
console.log('  WHAT TO CHECK NEXT:');
console.log('═══════════════════════════════════════════════════════════\n');

console.log('1. Look at your BROWSER CONSOLE (F12) after upload');
console.log('   - Are there any JavaScript errors?');
console.log('   - What does it say about variant count?\n');

console.log('2. Look at MAIN TERMINAL logs (npm run dev)');
console.log('   - Copy the EXACT line: [Parser] Complete: ???');
console.log('   - Copy the EXACT line: [ContaboClient] Sending ???\n');

console.log('3. Look at CONTABO TERMINAL logs (cd contabo-api && npm run dev)');
console.log('   - Copy the EXACT line: [Analyze] Parsed ???');
console.log('   - Copy the EXACT line: [Analyze] Progress: ???\n');

console.log('4. Look at BROWSER display');
console.log('   - What does "Total Variants" show?');
console.log('   - What does "Found in Database" show?\n');

console.log('═══════════════════════════════════════════════════════════');
console.log('  POSSIBLE CAUSES FOR "ONLY 10 VARIANTS":');
console.log('═══════════════════════════════════════════════════════════\n');

console.log('A. You uploaded a 10-variant test file (not 1M file)');
console.log('   → Check which file you selected in upload dialog\n');

console.log('B. The file only has 10 valid data lines');
console.log('   → Check file content above ↑\n');

console.log('C. Parser is stopping after 10 lines (BUG)');
console.log('   → Check [Parser] Complete log line\n');

console.log('D. Database connection issue');
console.log('   → Check [Analyze] Parsed log line\n');

console.log('E. Browser/UI is truncating display');
console.log('   → Check if "Total Variants" shows correct number\n');

console.log('═══════════════════════════════════════════════════════════\n');

console.log('NEXT STEP: Run upload and share these EXACT lines:\n');
console.log('  1. [Parser] Complete: ???');
console.log('  2. [Analyze] Parsed: ???');
console.log('  3. Browser "Total Variants": ???');
console.log('  4. Browser "Displayed": ???\n');
