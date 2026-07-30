/**
 * Debug script to test the DNA file parser logic
 * Run this to see exactly what the parser is detecting
 */

const fs = require('fs');

const testFile = 'test-dna-1000-variants.txt';

if (!fs.existsSync(testFile)) {
  console.error(`❌ File not found: ${testFile}`);
  console.log('Run: node test-large-file-upload.js 1000');
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════');
console.log('  DNA File Parser Debug');
console.log('═══════════════════════════════════════════════════════════\n');

const fileContent = fs.readFileSync(testFile, 'utf-8');

console.log(`File size: ${(fileContent.length / 1024).toFixed(2)} KB`);
console.log(`Total characters: ${fileContent.length.toLocaleString()}\n`);

// Simulate the parser logic
const allLines = fileContent.split("\n");
console.log(`Total lines after split: ${allLines.length.toLocaleString()}`);

// Filter comment lines
const dataAndHeaderLines = [];
let commentLines = 0;
for (const line of allLines) {
  const trimmed = line.trim();
  if (trimmed.length > 0 && !trimmed.startsWith("#")) {
    dataAndHeaderLines.push(line);
  } else if (trimmed.startsWith("#")) {
    commentLines++;
  }
}

console.log(`Comment lines (filtered): ${commentLines}`);
console.log(`Data + header lines: ${dataAndHeaderLines.length}\n`);

if (dataAndHeaderLines.length < 2) {
  console.error('❌ Not enough data lines!');
  process.exit(1);
}

console.log('First 5 data/header lines:');
for (let i = 0; i < Math.min(5, dataAndHeaderLines.length); i++) {
  console.log(`  [${i}]: ${dataAndHeaderLines[i].substring(0, 60)}${dataAndHeaderLines[i].length > 60 ? '...' : ''}`);
}
console.log('');

// Check delimiter
let delimiter = "\t";
let header = dataAndHeaderLines[0].split(delimiter);
console.log(`Testing TAB delimiter: ${header.length} columns`);

if (header.length < 3) {
  delimiter = ",";
  header = dataAndHeaderLines[0].split(delimiter);
  console.log(`Testing COMMA delimiter: ${header.length} columns`);
}

if (header.length < 3) {
  delimiter = /\s+/;
  header = dataAndHeaderLines[0].split(delimiter);
  console.log(`Testing WHITESPACE delimiter: ${header.length} columns`);
}

console.log(`\nDetected delimiter: ${delimiter === "\t" ? "TAB" : delimiter === "," ? "COMMA" : "WHITESPACE"}`);
console.log(`Header columns (${header.length}): ${header.join(' | ')}\n`);

// Check if headerless
const firstCol = dataAndHeaderLines[0].trim().split(typeof delimiter === "string" ? delimiter : /\s+/)[0];
const isHeaderless = /^rs\d+$/i.test(firstCol);

console.log(`First column: "${firstCol}"`);
console.log(`Is headerless (first col matches rs\\d+): ${isHeaderless}\n`);

let rsidIdx, chromIdx, posIdx, genotypeIdx;

if (isHeaderless) {
  console.log('✓ Detected as HEADERLESS file');
  console.log('  Using positional columns:');
  rsidIdx = 0;
  chromIdx = 1;
  posIdx = 2;
  genotypeIdx = 3;
  console.log(`  rsid=0, chromosome=1, position=2, genotype=3\n`);
} else {
  console.log('✓ Detected as HEADED file');
  console.log('  Column detection would run here\n');
}

// Test parsing first 10 lines
console.log('Testing parse of first 10 data lines:\n');
const startIdx = isHeaderless ? 0 : 1;
let validCount = 0;
let skippedCount = 0;

for (let i = startIdx; i < Math.min(startIdx + 10, dataAndHeaderLines.length); i++) {
  const line = dataAndHeaderLines[i];
  if (!line.trim()) {
    console.log(`  [${i}] SKIP: empty line`);
    skippedCount++;
    continue;
  }
  
  const cols = typeof delimiter === "string" ? line.split(delimiter) : line.split(delimiter);
  const max = Math.max(rsidIdx, chromIdx, genotypeIdx);
  
  if (cols.length <= max) {
    console.log(`  [${i}] SKIP: not enough columns (${cols.length} <= ${max})`);
    skippedCount++;
    continue;
  }
  
  const rsid = cols[rsidIdx]?.trim();
  const chrom = cols[chromIdx]?.trim().replace(/^chr/i, "").replace(/[^0-9XYxy]/g, "");
  const posStr = posIdx !== -1 ? cols[posIdx]?.trim() : "";
  const genotype = cols[genotypeIdx]?.trim();
  
  if (!rsid || !chrom || !genotype) {
    console.log(`  [${i}] SKIP: missing required field (rsid=${rsid}, chrom=${chrom}, genotype=${genotype})`);
    skippedCount++;
    continue;
  }
  
  const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, "");
  if (!cleanRsid) {
    console.log(`  [${i}] SKIP: cleanRsid empty after cleaning`);
    skippedCount++;
    continue;
  }
  
  if (["--", "00", "..", "NN"].includes(genotype)) {
    console.log(`  [${i}] SKIP: invalid genotype "${genotype}"`);
    skippedCount++;
    continue;
  }
  
  const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, "").toUpperCase().replace(/[/-]/g, "");
  if (!cleanGenotype) {
    console.log(`  [${i}] SKIP: cleanGenotype empty after cleaning`);
    skippedCount++;
    continue;
  }
  
  console.log(`  [${i}] ✓ VALID: ${cleanRsid} | chr${chrom} | pos:${posStr} | ${cleanGenotype}`);
  validCount++;
}

console.log(`\nParse test results:`);
console.log(`  Valid: ${validCount}`);
console.log(`  Skipped: ${skippedCount}`);
console.log(`  Expected total variants: ${dataAndHeaderLines.length - (isHeaderless ? 0 : 1)}\n`);

if (validCount === 0) {
  console.log('❌ ERROR: No valid variants parsed!');
  console.log('\nDebugging tips:');
  console.log('  1. Check delimiter detection');
  console.log('  2. Check column indices');
  console.log('  3. Check data format in file');
} else if (validCount < 10) {
  console.log('⚠️  WARNING: Very few variants parsed');
} else {
  console.log('✅ Parser logic appears to be working correctly');
}
