/**
 * Direct test of 1M variant file against Contabo API
 * Bypasses Next.js frontend to isolate the issue
 */

const fs = require('fs');
const http = require('http');

const API_URL = 'http://localhost:3002';
const FILE_PATH = './test-files/synthetic-1000k-variants.txt';

async function testDirectAPI() {
  console.log('🧪 Testing 1M variant file directly against Contabo API\n');
  
  const startTime = Date.now();
  
  // Read file
  console.log('📖 Reading file...');
  const fileContent = fs.readFileSync(FILE_PATH, 'utf8');
  const fileSizeMB = (fileContent.length / 1024 / 1024).toFixed(2);
  const lines = fileContent.split('\n').length;
  
  console.log(`   File size: ${fileSizeMB} MB`);
  console.log(`   Total lines: ${lines.toLocaleString()}`);
  console.log('');
  
  // Parse variants
  console.log('🔍 Parsing variants...');
  const parseStart = Date.now();
  
  const variants = [];
  const dataLines = fileContent.split('\n').filter(line => {
    const trimmed = line.trim();
    return trimmed && !trimmed.startsWith('#');
  });
  
  // Skip header if present
  const startIdx = dataLines[0].toLowerCase().includes('rsid') ? 1 : 0;
  
  for (let i = startIdx; i < dataLines.length; i++) {
    const parts = dataLines[i].split('\t');
    if (parts.length >= 4) {
      variants.push({
        rsid: parts[0].trim(),
        chromosome: parts[1].trim(),
        position: parseInt(parts[2].trim()) || 0,
        genotype: parts[3].trim()
      });
    }
  }
  
  const parseTime = Date.now() - parseStart;
  console.log(`   Parsed: ${variants.length.toLocaleString()} variants in ${parseTime}ms`);
  console.log('');
  
  // Convert to compact format (saves bandwidth)
  console.log('📦 Converting to compact format...');
  const compactStart = Date.now();
  const compactData = variants.map(v => 
    `${v.rsid}\t${v.chromosome}\t${v.position}\t${v.genotype}`
  ).join('\n');
  const compactSizeMB = (compactData.length / 1024 / 1024).toFixed(2);
  const compactTime = Date.now() - compactStart;
  console.log(`   Compact size: ${compactSizeMB} MB (${compactTime}ms)`);
  console.log('');
  
  // Send to API
  console.log('🚀 Sending to /api/analyze (streaming NDJSON response)...');
  const apiStart = Date.now();
  
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3002,
      path: '/api/analyze',
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'Content-Length': Buffer.byteLength(compactData),
        'X-Client-Id': 'test-1m-direct'
      }
    }, (res) => {
      let buffer = '';
      let foundCount = 0;
      let linesReceived = 0;
      
      res.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          if (!line.trim()) continue;
          linesReceived++;
          
          try {
            const obj = JSON.parse(line);
            
            // Check if it's stats (final line)
            if (obj._stats) {
              const elapsed = Date.now() - apiStart;
              console.log('');
              console.log('📊 RESULTS:');
              console.log(`   Total variants:   ${obj._stats.total_variants.toLocaleString()}`);
              console.log(`   Found in DB:      ${obj._stats.found_in_db.toLocaleString()}`);
              console.log(`   Novel variants:   ${obj._stats.novel_variants.toLocaleString()}`);
              console.log(`   Analyzed by Groq: ${obj._stats.analyzed_by_groq}`);
              console.log(`   Coverage:         ${obj._stats.coverage_pct}%`);
              console.log(`   API time:         ${obj._stats.elapsed_ms}ms`);
              console.log(`   Total time:       ${elapsed}ms`);
              console.log('');
              
              const totalTime = Date.now() - startTime;
              console.log(`✅ SUCCESS! Total time: ${(totalTime/1000).toFixed(2)}s`);
              console.log('');
              console.log('⚡ PERFORMANCE BREAKDOWN:');
              console.log(`   File read:    ${parseTime}ms`);
              console.log(`   Compact:      ${compactTime}ms`);
              console.log(`   API process:  ${obj._stats.elapsed_ms}ms`);
              console.log(`   Total:        ${totalTime}ms`);
              
              resolve(obj._stats);
            } else if (obj._error) {
              console.error(`\n❌ ERROR: ${obj._error}`);
              reject(new Error(obj._error));
            } else {
              // Regular result line
              foundCount++;
              if (foundCount % 10000 === 0) {
                process.stdout.write(`\r   Received: ${foundCount.toLocaleString()} results...`);
              }
            }
          } catch (err) {
            // Ignore parse errors for incomplete lines
          }
        }
      });
      
      res.on('end', () => {
        if (foundCount === 0) {
          console.error('\n❌ No results received!');
          reject(new Error('No results'));
        }
      });
    });
    
    req.on('error', (err) => {
      console.error(`\n❌ REQUEST ERROR: ${err.message}`);
      reject(err);
    });
    
    req.setTimeout(120000, () => {
      console.error('\n❌ TIMEOUT after 120 seconds');
      req.destroy();
      reject(new Error('Timeout'));
    });
    
    // Send data
    req.write(compactData);
    req.end();
  });
}

// Run test
testDirectAPI().catch(err => {
  console.error('\n❌ TEST FAILED:', err.message);
  process.exit(1);
});
