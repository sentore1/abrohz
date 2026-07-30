# 🔍 DEBUG: 1M Variant File Upload Issue

## ✅ **CONFIRMED WORKING:**
- Small files (15-60 variants) → **Works!**
- API direct test (1M variants) → **Works! (27-30 seconds)**

## ❌ **NOT WORKING:**
- Frontend upload of 1M variant file → **Fails/Hangs**

---

## 🐛 **WHAT TO CHECK:**

### **1. Check Browser Console (F12)**
When you upload the 1M file, open DevTools and look for:
- **JavaScript errors**
- **Network request status**
- **Failed requests**

**Steps:**
1. Open http://localhost:3000
2. Press F12 to open DevTools
3. Go to "Console" tab
4. Upload 1M variant file
5. **Copy any error messages you see**

### **2. Check Network Tab**
In DevTools → Network tab:
- Look for `/api/analyze-dna` request
- Check if it's:
  - ⏳ **Pending** (still processing)
  - ❌ **Failed** (red status)
  - ⏱️ **Timeout** (took too long)
  - ✅ **Success** (green 200)

**Copy the request details:**
- Status code
- Response time
- Response body (if any error)

### **3. Check What You See**
When you upload the 1M file, what happens?
- [ ] Progress bar appears but never completes?
- [ ] Gets stuck at a specific percentage?
- [ ] Shows error message immediately?
- [ ] Page becomes unresponsive?
- [ ] Shows "0 variants analyzed"?
- [ ] Shows "No stats received from Contabo"?

---

## 🔧 **POSSIBLE ISSUES:**

### **Issue 1: Results Too Large for Next.js**
**Problem:** Returning 1M results (50-100 MB JSON) crashes Next.js

**Check:** Look for "Out of memory" or "Payload too large" errors

**Fix:** Don't return all 1M variants, only return filtered/significant ones

### **Issue 2: Frontend Timeout**
**Problem:** Browser gives up before 30 seconds

**Check:** See if request is cancelled in Network tab

**Fix:** Increase frontend timeout or use polling

### **Issue 3: Memory Issue in Browser**
**Problem:** Browser runs out of memory parsing 1M JSON lines

**Check:** Browser tab crashes or becomes unresponsive

**Fix:** Stream results instead of loading all at once

### **Issue 4: Progress Not Updating**
**Problem:** Upload works but progress bar stuck

**Check:** Last progress message in console

**Fix:** Update progress more frequently

---

## 🧪 **DIAGNOSTIC STEPS:**

### **Step 1: Test with Medium File First**
Before testing 1M, let's create a 10K variant file:

```powershell
# Create 10K variant test file
node -e "const fs=require('fs');const lines=['# Test 10K variants','rsid\tchromosome\tposition\tgenotype'];for(let i=1;i<=10000;i++){lines.push(`rs${i}\t1\t${1000000+i}\tAG`);}fs.writeFileSync('test-files/test-10k.txt',lines.join('\n'));"
```

Then upload `test-10k.txt` and see if it works.

### **Step 2: Check Next.js Logs**
Look at the Next.js terminal (port 3000) for errors:
- Look for "Out of memory"
- Look for "FATAL ERROR"
- Look for analysis completion messages

### **Step 3: Check API Logs**
Look at the Contabo API terminal (port 3002):
- Should show "[Analyze] Starting pipeline for..."
- Should show progress "[Parallel] Processing batches..."
- Should show "[Analyze] Done in Xms"

---

## 🎯 **MOST LIKELY ISSUE:**

Based on the symptoms (small files work, large doesn't), the issue is probably:

**The frontend is trying to return ALL 1M variant results, which is too large!**

Look in `runAnalysis()` function - after it gets results from Contabo, it tries to save ALL of them to the database and return them to the frontend.

For 1M variants, this creates a JSON object that's **50-100 MB**, which:
- Exceeds Next.js payload limits
- Crashes the browser trying to parse it
- Takes too long to serialize

---

## ✅ **SOLUTION:**

We need to modify `runAnalysis()` to:

1. **Get results from Contabo** ✅ (works)
2. **Filter to only significant variants** ← **ADD THIS**
3. **Save only filtered results** (not all 1M)
4. **Return stats + filtered results** (not all 1M)

This way:
- 1M variants analyzed ✅
- Only ~500-5000 significant ones returned ✅
- Fast, no memory issues ✅

---

## 📝 **WHAT I NEED FROM YOU:**

**Please send me:**
1. **Browser console errors** (F12 → Console tab when uploading 1M file)
2. **Network request status** (F12 → Network tab → /api/analyze-dna request status)
3. **What you see** when uploading (error message, stuck progress, crash, etc.)

With this info, I can implement the exact fix needed! 🔧
