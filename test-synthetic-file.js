/**
 * Test parser with synthetic 1M variant file
 */

const fs = require('fs');

const testFile = 'test-files/synthetic-1000k-variants.txt';

if (!fs.existsSync(testFile)) {
  console.error(`❌ File not found: ${testFile}`);
  console.log('Checking test-dna-1000000-variants.txt instead...');
  if (fs.existsSync('test-dna-1000000-variants.txt')) {
    console.log('✓ Found test-dna-1000000-variants.txt');
  }
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════');
console.log('  Testing Parser with SYNTHETIC 1M File');
console.log('═══════════════════════════════════════════════════════════\n');

const fileContent = fs.readFileSync(testFile, 'utf-8');
const fileSizeMB = (fileContent.length / 1024 / 1024).toFixed(2);

console.log(`File: ${testFile}`);
console.log(`Size: ${fileSizeMB} MB\n`);

// Parse lines
const allLines = fileContent.split("\n");
console.log(`Total lines after split: ${allLines.length.toLocaleString()}`);

// Filter comments
const dataAndHeaderLines = [];
let commentCount = 0;
for (const line of allLines) {
  const trimmed = line.trim();
  if (trimmed.length > 0 && !trimmed.startsWith("#")) {
    dataAndHeaderLines.push(line);
  } else if (trimmed.startsWith("#")) {
    commentCount++;
  }
}

console.log(`Comment lines: ${commentCount}`);
console.log(`Data + header lines: ${dataAndHeaderLines.length.toLocaleString()}\n`);

console.log('First 5 non-comment lines:');
for (let i = 0; i < Math.min(5, dataAndHeaderLines.length); i++) {
  const line = dataAndHeaderLines[i];
  const display = line.length > 80 ? line.substring(0, 77) + '...' : line;
  console.log(`  [${i}]: ${display}`);
}
console.log('');

// Delimiter detection
let delimiter = "\t";
let header = dataAndHeaderLines[0].split(delimiter);

if (header.length < 3) {
  delimiter = ",";
  header = dataAndHeaderLines[0].split(delimiter);
}

console.log(`Delimiter: ${delimiter === "\t" ? "TAB" : "COMMA"}`);
console.log(`Header columns: [${header.join(', ')}]\n`);

// Check if headerless
const firstCol = dataAndHeaderLines[0].trim().split(typeof delimiter === "string" ? delimiter : /\s+/)[0];
const isHeaderless = /^rs\d+$/i.test(firstCol);

console.log(`First column: "${firstCol}"`);
console.log(`Matches rs\\d+: ${/^rs\d+$/i.test(firstCol)}`);
console.log(`Is HEADERLESS: ${isHeaderless}\n`);

let rsidIdx, chromIdx, posIdx, genotypeIdx;

if (isHeaderless) {
  console.log('✓ HEADERLESS file detected');
  console.log('  Using positional: rsid=0, chr=1, pos=2, genotype=3');
  rsidIdx = 0;
  chromIdx = 1;
  posIdx = 2;
  genotypeIdx = 3;
} else {
  console.log('✓ HEADED file detected');
  console.log('  Searching for column names in header...');
  
  const findCol = (names) => {
    for (const name of names) {
      const i = header.findIndex((c) => c.toLowerCase().trim() === name.toLowerCase());
      if (i !== -1) return i;
    }
    return -1;
  };

  rsidIdx = findCol(["rsid", "rs", "snp"]);
  chromIdx = findCol(["chromosome", "chr", "chrom"]);
  posIdx = findCol(["position", "pos", "bp"]);
  genotypeIdx = findCol(["genotype", "allele", "gt"]);
  
  console.log(`  rsid → index ${rsidIdx}`);
  console.log(`  chromosome → index ${chromIdx}`);
  console.log(`  position → index ${posIdx}`);
  console.log(`  genotype → index ${genotypeIdx}`);
}

console.log('');

// Parse variants
const startIdx = isHeaderless ? 0 : 1;
console.log(`Starting parse from index ${startIdx} (${isHeaderless ? 'no header' : 'skip header'})\n`);

let validCount = 0;
let linesParsed = 0;
const maxToParse = Math.min(dataAndHeaderLines.length, startIdx + 10000);

for (let i = startIdx; i < maxToParse; i++) {
  linesParsed++;
  const line = dataAndHeaderLines[i];
  if (!line.trim()) continue;
  
  const cols = typeof delimiter === "string" ? line.split(delimiter) : line.split(delimiter);
  const max = Math.max(rsidIdx, chromIdx, genotypeIdx);
  
  if (cols.length <= max) continue;
  
  const rsid = cols[rsidIdx]?.trim();
  const chrom = cols[chromIdx]?.trim().replace(/^chr/i, "").replace(/[^0-9XYxy]/g, "");
  const posStr = posIdx !== -1 ? cols[posIdx]?.trim() : "";
  const genotype = cols[genotypeIdx]?.trim();
  
  if (!rsid || !chrom || !genotype) continue;
  
  const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, "");
  if (!cleanRsid) continue;
  
  if (["--", "00", "..", "NN"].includes(genotype)) continue;
  
  const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, "").toUpperCase().replace(/[/-]/g, "");
  if (!cleanGenotype) continue;
  
  validCount++;
  
  if (validCount <= 3 || validCount === maxToParse - startIdx) {
    console.log(`  [${i}] ✓ ${cleanRsid} | chr${chrom} | ${posStr} | ${cleanGenotype}`);
  } else if (validCount === 4) {
    console.log(`  ... parsing ${linesParsed.toLocaleString()} lines ...`);
  }
}

console.log(`\n${'='.repeat(60)}`);
console.log(`RESULTS (first ${linesParsed.toLocaleString()} lines):`);
console.log(`  Data lines available: ${dataAndHeaderLines.length.toLocaleString()}`);
console.log(`  Started parsing at index: ${startIdx}`);
console.log(`  Lines parsed: ${linesParsed.toLocaleString()}`);
console.log(`  Valid variants found: ${validCount.toLocaleString()}`);
console.log(`  Parse rate: ${Math.round(validCount / linesParsed * 100)}%`);
console.log(`${'='.repeat(60)}\n`);

const expectedVariants = dataAndHeaderLines.length - (isHeaderless ? 0 : 1);
console.log(`Expected total variants: ~${expectedVariants.toLocaleString()}`);

if (validCount > 9000) {
  console.log('✅ Parser working correctly! Should handle full 1M file.');
} else if (validCount > 0) {
  console.log('⚠️  Some variants parsed but check parse rate');
} else {
  console.log('❌ No variants parsed!');
}
