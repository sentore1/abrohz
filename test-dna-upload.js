/**
 * DNA Upload & Analysis Test Script
 * Tests the complete flow from file upload to AI analysis
 */

const fs = require('fs');
const path = require('path');

// Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const TEST_DNA_FILE = './test-dna-sample.txt';

// Test DNA data (small sample for testing)
const TEST_DNA_DATA = `# rsid	chromosome	position	genotype
rs5186947	22	33736318	AA
rs6515354	16	6262630	AC
rs7031059	15	95279157	AA
rs1410071	14	4273060	AG
rs9592233	13	99504825	TT
rs3840626	22	47523902	GG
rs2710010	22	49633491	CT
rs5802938	20	93057004	TT
rs6164449	22	83207492	AA
rs7028426	13	74398605	GG`;

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'cyan');
  console.log('='.repeat(60));
}

// Create test DNA file
function createTestFile() {
  logSection('STEP 1: Creating Test DNA File');
  fs.writeFileSync(TEST_DNA_FILE, TEST_DNA_DATA);
  log(`✓ Created test file: ${TEST_DNA_FILE}`, 'green');
  log(`  File size: ${fs.statSync(TEST_DNA_FILE).size} bytes`, 'blue');
  log(`  Lines: ${TEST_DNA_DATA.split('\n').length}`, 'blue');
}

// Test 1: Check if API endpoint exists
async function testEndpointExists() {
  logSection('STEP 2: Testing API Endpoint');
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze-dna`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    log(`✓ Endpoint accessible: ${response.status}`, 'green');
    return true;
  } catch (error) {
    log(`✗ Endpoint not accessible: ${error.message}`, 'red');
    return false;
  }
}

// Test 2: Simulate DNA upload
async function testDNAUpload(userId = 'test-user-id') {
  logSection('STEP 3: Testing DNA Upload');
  
  const dnaContent = fs.readFileSync(TEST_DNA_FILE, 'utf-8');
  
  log(`Uploading DNA data...`, 'blue');
  log(`  User ID: ${userId}`, 'blue');
  log(`  Data size: ${dnaContent.length} bytes`, 'blue');
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze-dna`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId: userId,
        dnaData: dnaContent,
        fileName: 'test-dna.txt'
      })
    });
    
    const result = await response.json();
    
    if (response.ok) {
      log(`✓ Upload successful!`, 'green');
      log(`  Analysis ID: ${result.analysisId || 'N/A'}`, 'blue');
      log(`  Status: ${result.status || 'N/A'}`, 'blue');
      return result;
    } else {
      log(`✗ Upload failed: ${response.status}`, 'red');
      log(`  Error: ${JSON.stringify(result, null, 2)}`, 'red');
      return null;
    }
  } catch (error) {
    log(`✗ Upload error: ${error.message}`, 'red');
    return null;
  }
}

// Test 3: Check AI provider configuration
async function testAIProviderConfig() {
  logSection('STEP 4: Checking AI Provider Configuration');
  
  const envPath = '.env.local';
  
  if (!fs.existsSync(envPath)) {
    log(`✗ .env.local file not found`, 'red');
    return false;
  }
  
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const checks = {
    'GROQ_API_KEY': envContent.includes('GROQ_API_KEY='),
    'OPENAI_API_KEY': envContent.includes('OPENAI_API_KEY='),
    'ANTHROPIC_API_KEY': envContent.includes('ANTHROPIC_API_KEY=')
  };
  
  log('Environment variables:', 'blue');
  for (const [key, exists] of Object.entries(checks)) {
    if (exists) {
      const value = envContent.match(new RegExp(`${key}=(.+)`))?.[1];
      const hasValue = value && value.trim() !== '' && !value.startsWith('your_');
      log(`  ${key}: ${hasValue ? '✓ Set' : '✗ Empty/Invalid'}`, hasValue ? 'green' : 'yellow');
    } else {
      log(`  ${key}: ✗ Not found`, 'yellow');
    }
  }
  
  return Object.values(checks).some(v => v);
}

// Test 4: Analyze the API route code
async function analyzeAPIRoute() {
  logSection('STEP 5: Analyzing API Route Code');
  
  const routePath = './src/app/api/analyze-dna/route.ts';
  
  if (!fs.existsSync(routePath)) {
    log(`✗ API route file not found: ${routePath}`, 'red');
    return;
  }
  
  const routeContent = fs.readFileSync(routePath, 'utf-8');
  
  // Check for key components
  const checks = {
    'AI API call': /groq|openai|anthropic/i.test(routeContent),
    'JSON parsing': /JSON\.parse/i.test(routeContent),
    'Error handling': /try\s*{[\s\S]*catch/i.test(routeContent),
    'Batch processing': /batch/i.test(routeContent),
    'Rate limiting': /rate.*limit/i.test(routeContent)
  };
  
  log('API Route Analysis:', 'blue');
  for (const [check, passed] of Object.entries(checks)) {
    log(`  ${check}: ${passed ? '✓' : '✗'}`, passed ? 'green' : 'yellow');
  }
  
  // Check for known issues
  log('\nKnown Issues Check:', 'blue');
  
  if (routeContent.includes('JSON.parse') && !routeContent.includes('jsonrepair')) {
    log(`  ⚠ JSON parsing without repair library`, 'yellow');
    log(`    Suggestion: Add jsonrepair to handle malformed JSON`, 'yellow');
  }
  
  if (routeContent.includes('rate_limit_exceeded')) {
    log(`  ⚠ Rate limit handling detected`, 'yellow');
    log(`    Current issue: Groq rate limits being hit`, 'yellow');
  }
}

// Test 5: Suggest fixes
function suggestFixes() {
  logSection('STEP 6: Suggested Fixes');
  
  log('Based on the logs, here are the issues:', 'yellow');
  console.log(`
1. ${colors.red}Invalid JSON Response${colors.reset}
   Problem: AI returns malformed JSON that can't be parsed
   Error: "Expected ',' or '}' after property value"
   
   Fix Options:
   a) Install jsonrepair: npm install jsonrepair
   b) Add JSON validation before parsing
   c) Request AI to return simpler JSON structure

2. ${colors.red}Rate Limiting${colors.reset}
   Problem: Groq rate limit (12,000 tokens/min) exceeded
   Current: Using 10,971 tokens, requesting 3,889 more
   
   Fix Options:
   a) Reduce batch size from 50 to 25 variants
   b) Add exponential backoff retry logic
   c) Switch to OpenAI or Anthropic (higher limits)
   d) Upgrade Groq tier

3. ${colors.red}Batch Processing Failures${colors.reset}
   Problem: 0/2 batches successful (0% success rate)
   
   Fix Options:
   a) Implement automatic batch size reduction
   b) Add better error recovery
   c) Process batches sequentially instead of parallel

${colors.cyan}Recommended Immediate Actions:${colors.reset}
1. Reduce batch size to 10-15 variants
2. Add jsonrepair library for JSON fixing
3. Implement retry with exponential backoff
4. Consider switching AI provider
  `);
}

// Main test runner
async function runTests() {
  log('\n🧬 DNA Upload & Analysis Test Suite', 'cyan');
  log('====================================\n', 'cyan');
  
  try {
    // Step 1: Create test file
    createTestFile();
    
    // Step 2: Test endpoint
    const endpointExists = await testEndpointExists();
    if (!endpointExists) {
      log('\n⚠ Cannot proceed - API endpoint not accessible', 'yellow');
      log('Make sure your Next.js dev server is running:', 'yellow');
      log('  npm run dev', 'blue');
      return;
    }
    
    // Step 3: Test upload
    // Note: This will fail without proper auth, but we can see the error
    await testDNAUpload();
    
    // Step 4: Check AI config
    await testAIProviderConfig();
    
    // Step 5: Analyze code
    await analyzeAPIRoute();
    
    // Step 6: Suggest fixes
    suggestFixes();
    
    logSection('Test Complete');
    log('Check the output above for issues and recommendations', 'green');
    
  } catch (error) {
    log(`\n✗ Test suite error: ${error.message}`, 'red');
    console.error(error);
  } finally {
    // Cleanup
    if (fs.existsSync(TEST_DNA_FILE)) {
      fs.unlinkSync(TEST_DNA_FILE);
      log(`\n✓ Cleaned up test file`, 'green');
    }
  }
}

// Run tests
runTests();
