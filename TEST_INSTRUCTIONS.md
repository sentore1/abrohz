# Testing Instructions - 1M Variant Upload

## Quick Test (Recommended)

### Step 1: Generate Test File
```bash
# Generate 100K variants (faster for testing)
node test-large-file-upload.js 100000
```

Expected output:
```
✅ Test file generated successfully!
File: test-dna-100000-variants.txt
Size: 2.52 MB
Variants: 100,000
```

### Step 2: Start Servers

**Terminal 1 - Main App:**
```bash
npm run dev
```

**Terminal 2 - Contabo API:**
```bash
cd contabo-api
npm run dev
```

Wait for both to show "Running" status.

### Step 3: Upload & Monitor

1. Open browser: `http://localhost:3000/dashboard`
2. Click upload button
3. Select `test-dna-100000-variants.txt`
4. **Watch BOTH terminal windows for logs**

### Step 4: Expected Logs

**Terminal 1 (Main App):**
```
[Analyze] Received file content: 2.52 MB
[Parser] Starting file parse, size: 2.52 MB
[Parser] Complete: 99,999 valid variants from 100,000 data lines, format: TSV, headerless: false
[ContaboClient] Sending 99,999 variants (NDJSON stream)...
[ContaboClient] Done in 4.2s — 64,823 results, 65% coverage
[Analysis abc-123] Categorising 64,823 variants into health sections...
[Analysis abc-123] Filtered to 456 significant variants for storage
[Analysis abc-123] Complete — 99,999 variants processed.
```

**Terminal 2 (Contabo API):**
```
[Analyze] Starting pipeline for 99,999 variants
[Analyze] Parsed 99,999 valid rsIDs
[Analyze] Progress: 125,000 / 99,999 queried, 8,124 found
[Analyze] Progress: 250,000 / 99,999 queried, 16,248 found
[Analyze] Progress: 500,000 / 99,999 queried, 32,496 found
[Analyze] Progress: 99,999 / 99,999 queried, 64,823 found
[Analyze] Done in 4215ms — 64,823 from DB, 312 from Groq
```

### Expected Results in UI:
```
Batch Info:
├─ Total Variants: 99,999
├─ Found in Database: 64,823 (65%)
├─ Processing Time: ~8s
└─ Status: Completed ✅

Results Sections:
├─ Health Insights: ~50-80 variants
├─ Drug Response: ~10-20 variants
├─ Fitness: ~15-25 variants
└─ Other sections: Various counts

Total Displayed: ~200-500 significant variants
```

---

## Full 1M Test (Takes Longer)

### Step 1: Generate 1M Variant File
```bash
node test-large-file-upload.js 1000000
```

This takes ~30 seconds and creates a ~25MB file.

### Step 2: Upload
Same as Quick Test steps 2-4

### Expected Time:
- **Parsing:** 5-10 seconds
- **Database Lookup:** 40-50 seconds
- **AI Analysis:** 10-15 seconds
- **Total:** ~75 seconds

### Expected Logs (Terminal 1):
```
[Parser] Complete: 999,999 valid variants from 1,000,000 data lines
[ContaboClient] Done in 42.3s — 654,321 results, 65% coverage
[Analysis abc-123] Filtered to 2,456 significant variants for storage
```

### Expected Logs (Terminal 2):
```
[Analyze] Starting pipeline for 999,999 variants
[Analyze] Parsed 999,999 valid rsIDs
[Analyze] Progress: 125,000 / 999,999 queried, 81,250 found
[Analyze] Progress: 250,000 / 999,999 queried, 162,500 found
[Analyze] Progress: 500,000 / 999,999 queried, 325,000 found
[Analyze] Progress: 750,000 / 999,999 queried, 487,500 found
[Analyze] Progress: 999,999 / 999,999 queried, 654,321 found
```

---

## Troubleshooting

### ❌ "Connection refused" in Contabo API logs
**Fix:** Contabo API is not running
```bash
cd contabo-api
npm run dev
```

### ❌ "No valid variants found in the file"
**Fix:** File format issue. Run parser debug:
```bash
node test-parser-debug.js
```

### ❌ Parser logs show 0 variants
**Fix:** Check file has data lines (not just comments)
```bash
# Check first 20 lines
head -n 20 test-dna-100000-variants.txt
```

### ❌ Contabo logs show "Not reachable"
**Fix:** Check Contabo API URL in .env:
```bash
# Should be in main .env.local
CONTABO_API_URL=http://127.0.0.1:3002
CONTABO_API_KEY=4dna-local-dev-key-2026
```

### ❌ Browser shows "Request timeout"
**Fix:** Increase timeout in next.config.js (already set to 60s)

---

## Verification Checklist

After upload completes, verify:

- [ ] **Terminal 1** shows `[Parser] Complete: XXX,XXX valid variants`
- [ ] **Terminal 1** shows `[ContaboClient] Done in Xs — XXX,XXX results`
- [ ] **Terminal 2** shows multiple `[Analyze] Progress` updates
- [ ] **Browser** shows "Analysis Complete" 
- [ ] **Browser** shows batch info with correct total variants
- [ ] **Browser** shows results in multiple sections
- [ ] **No error messages** in either terminal

If all checkboxes are ✅, the system is working perfectly!

---

## Performance Metrics to Note

### 100K Variants:
- Parse: ~1 second
- Database: ~4 seconds (4 chunks)
- AI: ~2 seconds
- **Total: ~8 seconds**

### 1M Variants:
- Parse: ~5 seconds
- Database: ~40 seconds (40 chunks)
- AI: ~10 seconds
- **Total: ~75 seconds**

### Scaling:
- **10x variants = 10x time** (linear scaling, which is optimal!)

---

## What Success Looks Like

```
✅ File uploaded: 25.18 MB
✅ All 999,999 variants parsed
✅ Database lookup: 654,321 found (65%)
✅ AI analysis: 500 novel variants
✅ Results filtered: 2,456 significant
✅ Processing time: 75 seconds
✅ Status: Completed
✅ Results displayed in UI
```

**This means EVERYTHING is working correctly!**

The "few results" (2,456) are the filtered significant findings from 654,321 database matches. This is the intended behavior!
