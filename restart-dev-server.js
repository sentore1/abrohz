/**
 * Restart Development Server Script
 * Clears Next.js cache and provides restart instructions
 */

const fs = require('fs');
const path = require('path');

console.log('🔄 Clearing Next.js Build Cache...\n');
console.log('═══════════════════════════════════════\n');

// Step 1: Clear .next cache
const nextDir = path.join(__dirname, '.next');

if (fs.existsSync(nextDir)) {
  console.log('📁 Found .next directory');
  console.log('🗑️  Deleting cache...\n');
  
  try {
    // Recursive delete function
    function deleteFolderRecursive(directoryPath) {
      if (fs.existsSync(directoryPath)) {
        fs.readdirSync(directoryPath).forEach((file) => {
          const curPath = path.join(directoryPath, file);
          if (fs.lstatSync(curPath).isDirectory()) {
            deleteFolderRecursive(curPath);
          } else {
            fs.unlinkSync(curPath);
          }
        });
        fs.rmdirSync(directoryPath);
      }
    }
    
    deleteFolderRecursive(nextDir);
    console.log('✅ Cache cleared successfully!\n');
  } catch (error) {
    console.log('⚠️  Could not clear cache automatically');
    console.log('   Reason: Files may be in use by dev server\n');
    console.log('   Manual fix:');
    console.log('   1. Stop dev server (Ctrl+C)');
    console.log('   2. Delete .next folder manually');
    console.log('   3. Run this script again\n');
  }
} else {
  console.log('✅ No cache found (already clean)\n');
}

console.log('═══════════════════════════════════════\n');
console.log('📋 NEXT STEPS:\n');
console.log('1. Stop your dev server:');
console.log('   Press Ctrl+C in the terminal running npm run dev\n');
console.log('2. Start dev server again:');
console.log('   npm run dev\n');
console.log('3. Wait for "Ready" message\n');
console.log('4. Upload your DNA file\n');
console.log('5. Check console logs for:');
console.log('   "🔍 SMART FILTER RESULTS"');
console.log('   Should show ~20 variants, not 995\n');
console.log('═══════════════════════════════════════\n');
console.log('💡 TIP: If you still see 995 variants,');
console.log('   read FIX_SLOW_VERIFICATION.md for help\n');

