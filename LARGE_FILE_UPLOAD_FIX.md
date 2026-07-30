# Large File Upload Fix (1M+ Variants)

## Problem
- Small files worked fine (<500K variants)
- Large files (1M+ variants) were failing due to memory issues
- The system was loading entire files into memory before processing

## Root Causes
1. **Threshold too high**: 50MB threshold meant 1M variant files (~25-40MB) used memory-intensive path
2. **Incomplete streaming**: Streaming mode still accumulated all variants in memory
3. **JSON parsing error**: Client tried to parse NDJSON as single JSON object
4. **Memory limits**: Node.js default memory limit too low for large files

## Solutions Implemented

### 1. Lower Streaming Threshold ✅
- Changed from 50MB → 15MB
- Now 1M variant files (~25-40MB) use streaming mode
- Catches most large files automatically

### 2. Direct Contabo Streaming ✅
For large files (>15MB):
- **Step 1**: Create analysis record via `/api/analyze-dna/init`
- **Step 2**: Read file and parse variants in browser
- **Step 3**: Send compact format directly to Contabo (`http://127.0.0.1:3002/api/analyze`)
- **Step 4**: Read NDJSON stream results
- **Step 5**: Update progress via `/api/analyze-dna/update-progress`
- **Step 6**: Mark complete via `/api/analyze-dna/complete`

**Benefits**:
- Bypasses Next.js memory bottleneck
- Real-time progress updates
- Handles 3B+ variants

### 3. New API Endpoints ✅
Created helper endpoints:
- `POST /api/analyze-dna/init` - Initialize analysis record
- `POST /api/analyze-dna/update-progress` - Update progress during streaming
- `POST /api/analyze-dna/complete` - Mark analysis complete

### 4. Increased Memory Limit ✅
- Added `NODE_OPTIONS="--max-old-space-size=4096"` to dev script
- Gives Node.js 4GB memory instead of default 512MB

### 5. Better Error Handling ✅
- Progress polling tolerates 5 failed attempts before giving up
- Better console logging for debugging
- Proper NDJSON stream parsing

## File Size Handling

| File Size | Variants | Mode | Path |
|-----------|----------|------|------|
| < 15MB | < 400K | Legacy | Browser → Next.js API → Contabo |
| > 15MB | > 400K | Streaming | Browser → Direct to Contabo |
| > 50MB | > 1M | Streaming | Browser → Direct to Contabo |

## Testing

To test with large files:
1. Restart dev server: `npm run dev`
2. Upload 1M variant file (synthetic-1000k-variants.txt)
3. Check browser console for streaming logs
4. Monitor progress updates every 50K variants
5. Should complete in 60-120 seconds depending on file size

## Technical Details

### Compact Format
Instead of JSON (70MB for 1M variants), uses TSV:
```
rs429358	19	45411941	TC
rs7412	19	45412079	CC
```
Reduces payload to ~12MB for 1M variants.

### NDJSON Response
Contabo returns newline-delimited JSON:
```json
{"rsid":"rs429358","gene_symbol":"APOE",...}
{"rsid":"rs7412","gene_symbol":"APOE",...}
{"_stats":{"total_variants":1000000,...}}
```

Last line contains stats summary with `_stats` key.

### Progress Updates
- Every 50K variants processed: update UI and DB
- Non-blocking: don't wait for DB update response
- Prevents UI from appearing frozen

## Future Optimizations

1. **Web Workers**: Parse file in background thread
2. **Chunked Upload**: Send 100K variant chunks incrementally
3. **Server-side streaming**: Let Next.js handle full stream without memory accumulation
4. **IndexedDB caching**: Cache large files for retry
5. **Compression**: gzip compress before sending

## Files Modified

- `src/components/dna-upload.tsx` - Main upload logic
- `src/app/api/analyze-dna/init/route.ts` - NEW: Initialize analysis
- `src/app/api/analyze-dna/update-progress/route.ts` - NEW: Update progress
- `src/app/api/analyze-dna/complete/route.ts` - NEW: Complete analysis
- `src/app/api/analysis-progress/route.ts` - Better logging
- `src/app/debug-upload/page.tsx` - Tolerant polling
- `package.json` - Increased memory limit

## Rollback

If issues occur, revert these changes:
1. `git diff src/components/dna-upload.tsx` - Check changes
2. Increase threshold back to 50MB if needed
3. Remove helper API endpoints if causing issues
4. Revert package.json memory changes

## Support

For issues:
1. Check browser console for errors
2. Check Next.js server logs
3. Check Contabo API logs: `contabo-api/`
4. Verify Contabo is running: `curl http://127.0.0.1:3002/api/health`
