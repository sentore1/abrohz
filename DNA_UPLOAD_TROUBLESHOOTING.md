# DNA Upload Troubleshooting Guide

## Problem
DNA variant files are uploaded but results don't appear on `/dashboard/results` page.

## Root Cause Analysis
Based on investigation, **the database has NO DNA analysis records**, which means the upload is failing before data is saved.

## Diagnostic Steps

### 1. Use the Test Tool
Open `test-dna-upload.html` in your browser:
```bash
# Open in browser
start test-dna-upload.html
```

This tool will help you:
- ✅ Check if you're authenticated
- ✅ Test file upload with detailed logging
- ✅ Check if results are saved

### 2. Check Browser Console
1. Open browser DevTools (F12)
2. Go to Console tab
3. Upload a DNA file
4. Look for errors like:
   - `401 Unauthorized` - Authentication issue
   - `400 Bad Request` - File format issue
   - `403 Forbidden` - Permission issue
   - `500 Server Error` - Backend issue

### 3. Check Network Tab
1. Open DevTools → Network tab
2. Upload a file
3. Find the `analyze-dna` request
4. Check:
   - Request payload (is file content sent?)
   - Response status (200, 401, 400, 500?)
   - Response body (what error message?)

### 4. Check Server Logs
If running locally:
```bash
# Check terminal where Next.js is running
# Look for console.log messages from analyze-dna route
```

## Common Issues & Solutions

### Issue 1: Not Authenticated
**Symptoms:**
- 401 Unauthorized error
- "Authentication error" message

**Solution:**
1. Make sure you're logged in
2. Go to `/sign-in` and log in
3. Try uploading again

### Issue 2: Database Permissions (RLS)
**Symptoms:**
- 403 Forbidden error
- "Permission denied" message
- Database insert fails

**Solution:**
Run this SQL in Supabase SQL Editor:

```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'dna_analyses';

-- Check existing policies
SELECT * FROM pg_policies WHERE tablename = 'dna_analyses';

-- Recreate policies if needed
DROP POLICY IF EXISTS "Users can insert their own DNA analyses" ON dna_analyses;
CREATE POLICY "Users can insert their own DNA analyses"
  ON dna_analyses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own DNA analyses" ON dna_analyses;
CREATE POLICY "Users can view their own DNA analyses"
  ON dna_analyses FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own DNA analyses" ON dna_analyses;
CREATE POLICY "Users can update their own DNA analyses"
  ON dna_analyses FOR UPDATE
  USING (auth.uid() = user_id);
```

### Issue 3: File Format Not Recognized
**Symptoms:**
- "Missing required columns" error
- "File appears to be empty" error

**Solution:**
1. Check file format - should be tab-separated or comma-separated
2. Required columns: `rsid`, `chromosome`, `genotype`
3. Example valid format:
```
rsid	chromosome	position	genotype
rs12345	1	12345	AA
rs67890	2	67890	AG
```

### Issue 4: OpenAI API Key Missing
**Symptoms:**
- 503 Service Unavailable
- "OpenAI API key is not configured" error

**Solution:**
Add to `.env.local`:
```
OPENAI_API_KEY=your_openai_api_key_here
```

### Issue 5: Results Not Showing After Upload
**Symptoms:**
- Upload succeeds
- Database has record with status="processing"
- Results page shows "No DNA Analysis Yet"

**Solution:**
1. Check if analysis is still processing:
```bash
node debug-dna-results.js
```

2. If status is stuck on "processing", check server logs for errors

3. If status is "completed" but results page doesn't show:
   - Clear browser cache
   - Hard refresh (Ctrl+Shift+R)
   - Check browser console for errors

## Quick Database Check

Run this to see what's in the database:
```bash
node debug-dna-results.js
```

Expected output:
```
✅ Found 1 DNA analysis record(s)

=== Analysis #1 ===
ID: xxx-xxx-xxx
User ID: xxx-xxx-xxx
Status: completed
Has Results: true
Result Keys (9): health_insights, fitness_recommendations, ...
```

## Manual Database Query

In Supabase SQL Editor:
```sql
-- Check all DNA analyses
SELECT 
  id,
  user_id,
  status,
  created_at,
  updated_at,
  jsonb_object_keys(results) as result_sections
FROM dna_analyses
ORDER BY created_at DESC;

-- Check specific user's analyses
SELECT * FROM dna_analyses 
WHERE user_id = 'YOUR_USER_ID'
ORDER BY created_at DESC;
```

## Expected Flow

1. **User uploads file** → `DnaUpload` component
2. **File sent to API** → `POST /api/analyze-dna`
3. **API creates record** → `dna_analyses` table with status="processing"
4. **API processes batches** → Updates results progressively
5. **API marks complete** → Sets status="completed"
6. **Results page fetches** → `GET /api/analyze-dna`
7. **Results displayed** → `/dashboard/results` page

## Debug Checklist

- [ ] User is authenticated (check with test tool)
- [ ] File is valid format (tab or comma separated)
- [ ] OpenAI API key is configured
- [ ] Database table exists (`dna_analyses`)
- [ ] RLS policies are correct
- [ ] Upload creates database record
- [ ] Processing completes (status="completed")
- [ ] Results page fetches data correctly
- [ ] Browser console has no errors

## Next Steps

1. **Run the test tool** (`test-dna-upload.html`)
2. **Check each step** in the checklist above
3. **Look at browser console** for specific errors
4. **Check server logs** for backend errors
5. **Run database query** to see what's actually stored

## Contact Support

If issue persists, provide:
- Browser console errors
- Network tab screenshot
- Server logs
- Output from `debug-dna-results.js`
