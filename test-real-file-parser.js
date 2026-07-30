/**
 * Test parser with real 23andMe sample file
 */

const fs = require('fs');

const testFile = 'test-files/sample-23andme.txt';

if (!fs.existsSync(testFile)) {
  console.error(`❌ File not found: ${testFile}`);
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════');
console.log('  Testing Parser with REAL 23andMe File');
console.log('═══════════════════════════════════════════════════════════\n');

const fileContent = fs.readFileSync(testFile, 'utf-8');

console.log(`File: ${testFile}`);
console.log(`Size: ${(fileContent.length / 1024).toFixed(2)} KB\n`);

// Simulate the parser logic exactly as in the code
const allLines = fileContent.split("\n");
console.log(`Total lines: ${allLines.length}`);

// Filter comment lines
const dataAndHeaderLines = [];
for (const line of allLines) {
  const trimmed = line.trim();
  if (trimmed.length > 0 && !trimmed.startsWith("#")) {
    dataAndHeaderLines.push(line);
  }
}

console.log(`After filtering comments: ${dataAndHeaderLines.length} lines\n`);

if (dataAndHeaderLines.length === 0) {
  console.error('❌ ERROR: All lines were filtered out!');
  console.log('\nFile probably contains only comments.');
  process.exit(1);
}

console.log('First 10 non-comment lines:');
for (let i = 0; i < Math.min(10, dataAndHeaderLines.length); i++) {
  console.log(`  [${i}]: ${dataAndHeaderLines[i]}`);
}
console.log('');

// Check delimiter
let delimiter = "\t";
let header = dataAndHeaderLines[0].split(delimiter);
console.log(`TAB split: ${header.length} columns -> [${header.join(', ')}]`);

if (header.length < 3) {
  delimiter = ",";
  header = dataAndHeaderLines[0].split(delimiter);
  console.log(`COMMA split: ${header.length} columns -> [${header.join(', ')}]`);
}

if (header.length < 3) {
  delimiter = /\s+/;
  header = dataAndHeaderLines[0].split(delimiter);
  console.log(`WHITESPACE split: ${header.length} columns -> [${header.join(', ')}]`);
}

console.log(`\nDetected delimiter: ${delimiter === "\t" ? "TAB" : delimiter === "," ? "COMMA" : "WHITESPACE"}`);
console.log(`Header: ${header.join(' | ')}\n`);

// Check if first line is a header or data
const firstCol = dataAndHeaderLines[0].trim().split(typeof delimiter === "string" ? delimiter : /\s+/)[0];
const isHeaderless = /^rs\d+$/i.test(firstCol);

console.log(`First column: "${firstCol}"`);
console.log(`Matches rs\\d+: ${/^rs\d+$/i.test(firstCol)}`);
console.log(`Is headerless: ${isHeaderless}\n`);

let rsidIdx, chromIdx, posIdx, genotypeIdx;

if (isHeaderless) {
  console.log('Detected as HEADERLESS - using positional columns');
  rsidIdx = 0;
  chromIdx = 1;
  posIdx = 2;
  genotypeIdx = 3;
} else {
  console.log('Detected as HEADED - searching for column names...');
  
  const findCol = (names) => {
    for (const name of names) {
      const i = header.findIndex((c) => c.toLowerCase().trim() === name.toLowerCase());
      if (i !== -1) {
        console.log(`  Found "${name}" at index ${i}`);
        return i;
      }
    }
    for (const name of names) {
      const i = header.findIndex((c) => c.toLowerCase().trim().includes(name.toLowerCase()));
      if (i !== -1) {
        console.log(`  Found "${name}" (partial match) at index ${i}`);
        return i;
      }
    }
    console.log(`  "${names[0]}" not found`);
    return -1;
  };

  rsidIdx = findCol(["rsid", "rs", "snp", "variant", "id", "name"]);
  chromIdx = findCol(["chromosome", "chr", "chrom", "#chr", "#chrom"]);
  posIdx = findCol(["position", "pos", "bp", "start", "coordinate"]);
  genotypeIdx = findCol(["genotype", "allele", "alleles", "gt", "call", "result"]);
}

console.log(`\nColumn indices:`);
console.log(`  rsid: ${rsidIdx}`);
console.log(`  chromosome: ${chromIdx}`);
console.log(`  position: ${posIdx}`);
console.log(`  genotype: ${genotypeIdx}\n`);

if (rsidIdx === -1 || chromIdx === -1 || genotypeIdx === -1) {
  console.error('❌ ERROR: Required columns not found!');
  process.exit(1);
}

// Parse variants
const startIdx = isHeaderless ? 0 : 1;
let validCount = 0;
let skippedCount = 0;

console.log(`Parsing starting from index ${startIdx}...\n`);

for (let i = startIdx; i < dataAndHeaderLines.length; i++) {
  const line = dataAndHeaderLines[i];
  if (!line.trim()) continue;
  
  const cols = typeof delimiter === "string" ? line.split(delimiter) : line.split(delimiter);
  const max = Math.max(rsidIdx, chromIdx, genotypeIdx);
  
  if (cols.length <= max) {
    console.log(`  [${i}] SKIP: not enough columns`);
    skippedCount++;
    continue;
  }
  
  const rsid = cols[rsidIdx]?.trim();
  const chrom = cols[chromIdx]?.trim().replace(/^chr/i, "").replace(/[^0-9XYxy]/g, "");
  const posStr = posIdx !== -1 ? cols[posIdx]?.trim() : "";
  const genotype = cols[genotypeIdx]?.trim();
  
  if (!rsid || !chrom || !genotype) {
    console.log(`  [${i}] SKIP: missing field`);
    skippedCount++;
    continue;
  }
  
  const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, "");
  if (!cleanRsid) {
    console.log(`  [${i}] SKIP: empty rsid after cleaning`);
    skippedCount++;
    continue;
  }
  
  if (["--", "00", "..", "NN"].includes(genotype)) {
    console.log(`  [${i}] SKIP: invalid genotype`);
    skippedCount++;
    continue;
  }
  
  const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, "").toUpperCase().replace(/[/-]/g, "");
  if (!cleanGenotype) {
    console.log(`  [${i}] SKIP: empty genotype after cleaning`);
    skippedCount++;
    continue;
  }
  
  if (validCount < 5 || i === dataAndHeaderLines.length - 1) {
    console.log(`  [${i}] ✓ ${cleanRsid} | chr${chrom} | ${posStr} | ${cleanGenotype}`);
  } else if (validCount === 5) {
    console.log(`  ... (processing remaining variants)`);
  }
  
  validCount++;
}

console.log(`\n${'='.repeat(60)}`);
console.log(`RESULTS:`);
console.log(`  Total lines in file: ${allLines.length}`);
console.log(`  After filtering comments: ${dataAndHeaderLines.length}`);
console.log(`  Data lines to parse: ${dataAndHeaderLines.length - startIdx}`);
console.log(`  Valid variants: ${validCount}`);
console.log(`  Skipped: ${skippedCount}`);
console.log(`${'='.repeat(60)}\n`);

if (validCount === 0) {
  console.log('❌ ERROR: No variants were parsed!');
} else if (validCount < (dataAndHeaderLines.length - startIdx) * 0.9) {
  console.log(`⚠️  WARNING: Only ${Math.round(validCount / (dataAndHeaderLines.length - startIdx) * 100)}% of lines were valid`);
} else {
  console.log('✅ Parser working correctly!');
}
