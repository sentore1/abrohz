/**
 * Test script to verify large DNA file uploads work correctly
 * 
 * Usage:
 *   node test-large-file-upload.js [variant-count]
 * 
 * Example:
 *   node test-large-file-upload.js 1000000
 */

const fs = require('fs');
const path = require('path');

// Configuration
const VARIANT_COUNT = parseInt(process.argv[2]) || 1000000;
const OUTPUT_FILE = `test-dna-${VARIANT_COUNT}-variants.txt`;

console.log('═══════════════════════════════════════════════════════════');
console.log('  Large DNA File Upload Test Generator');
console.log('═══════════════════════════════════════════════════════════\n');

console.log(`Generating ${VARIANT_COUNT.toLocaleString()} variant test file...`);
console.log(`Output: ${OUTPUT_FILE}\n`);

// Common chromosomes and their rough proportions
const chromosomes = [
  { chr: '1', weight: 0.08 },
  { chr: '2', weight: 0.08 },
  { chr: '3', weight: 0.07 },
  { chr: '4', weight: 0.06 },
  { chr: '5', weight: 0.06 },
  { chr: '6', weight: 0.06 },
  { chr: '7', weight: 0.05 },
  { chr: '8', weight: 0.05 },
  { chr: '9', weight: 0.04 },
  { chr: '10', weight: 0.05 },
  { chr: '11', weight: 0.05 },
  { chr: '12', weight: 0.05 },
  { chr: '13', weight: 0.04 },
  { chr: '14', weight: 0.03 },
  { chr: '15', weight: 0.03 },
  { chr: '16', weight: 0.03 },
  { chr: '17', weight: 0.03 },
  { chr: '18', weight: 0.03 },
  { chr: '19', weight: 0.02 },
  { chr: '20', weight: 0.02 },
  { chr: '21', weight: 0.02 },
  { chr: '22', weight: 0.02 },
  { chr: 'X', weight: 0.05 },
  { chr: 'Y', weight: 0.02 },
];

const genotypes = ['AA', 'AG', 'GG', 'CC', 'CT', 'TT', 'AC', 'AT', 'CG', 'GT'];

function getRandomChromosome() {
  const rand = Math.random();
  let cumulative = 0;
  for (const { chr, weight } of chromosomes) {
    cumulative += weight;
    if (rand < cumulative) return chr;
  }
  return '1';
}

function getRandomGenotype() {
  return genotypes[Math.floor(Math.random() * genotypes.length)];
}

function generateVariant(index) {
  const rsid = `rs${index}`;
  const chromosome = getRandomChromosome();
  const position = Math.floor(Math.random() * 200000000) + 1000;
  const genotype = getRandomGenotype();
  
  return `${rsid}\t${chromosome}\t${position}\t${genotype}`;
}

// Generate header (23andMe style)
let content = '# This is a 23andMe-style test file\n';
content += '# Generated for large file upload testing\n';
content += '# rsid\tchromosome\tposition\tgenotype\n';

const startTime = Date.now();
let progressShown = 0;

// Generate variants in chunks to avoid memory issues
const CHUNK_SIZE = 50000;
const chunks = Math.ceil(VARIANT_COUNT / CHUNK_SIZE);

for (let chunk = 0; chunk < chunks; chunk++) {
  const chunkStart = chunk * CHUNK_SIZE;
  const chunkEnd = Math.min((chunk + 1) * CHUNK_SIZE, VARIANT_COUNT);
  
  let chunkContent = '';
  for (let i = chunkStart; i < chunkEnd; i++) {
    chunkContent += generateVariant(i + 1) + '\n';
    
    // Show progress
    if (i > 0 && i % 100000 === 0 && i !== progressShown) {
      progressShown = i;
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`  Generated ${i.toLocaleString()} variants (${elapsed}s)...`);
    }
  }
  
  // Write chunk
  if (chunk === 0) {
    fs.writeFileSync(OUTPUT_FILE, content + chunkContent);
  } else {
    fs.appendFileSync(OUTPUT_FILE, chunkContent);
  }
}

const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
const fileSize = fs.statSync(OUTPUT_FILE).size;
const fileSizeMB = (fileSize / 1024 / 1024).toFixed(2);

console.log('\n✅ Test file generated successfully!\n');
console.log(`File: ${OUTPUT_FILE}`);
console.log(`Size: ${fileSizeMB} MB`);
console.log(`Variants: ${VARIANT_COUNT.toLocaleString()}`);
console.log(`Time: ${elapsed}s\n`);

console.log('Next steps:');
console.log('1. Start your development server: npm run dev');
console.log('2. Start contabo-api: cd contabo-api && npm run dev');
console.log('3. Go to http://localhost:3000/dashboard');
console.log(`4. Upload ${OUTPUT_FILE}`);
console.log('5. Watch server logs for:');
console.log('   - "[Analyze] Received file content: XX.XX MB"');
console.log('   - "[Parser] Starting file parse, size: XX.XX MB"');
console.log('   - "[Parser] Processed 100000 variants..."');
console.log('   - "[Parser] Complete: XXX,XXX valid variants..."');
console.log('   - "[ContaboClient] Done in X.Xs"');
console.log('\n');
