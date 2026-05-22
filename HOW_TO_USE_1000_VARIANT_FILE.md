# How to Use the 1000 Variant DNA File

## File Created ✅

**File:** `sample-dna-1000-variants.txt`
**Size:** 25.2 KB
**Variants:** 1000 total (50+ clinically significant)

## What's Inside

### Clinically Significant Variants (50+)

This file includes real, well-studied genetic variants for:

#### Health Risks
- **APOE** (rs429358, rs7412) - Alzheimer's disease risk
- **BRCA1/2** (rs1799966, rs1799950) - Breast/ovarian cancer risk
- **TCF7L2** (rs7903146, rs12255372) - Type 2 diabetes risk
- **FTO** (rs9939609, rs1421085) - Obesity risk

#### Drug Metabolism
- **CYP2C19** (rs4244285, rs4986893, rs12248560) - Clopidogrel, PPIs
- **CYP2D6** (rs1065852, rs3892097) - Codeine, antidepressants
- **SLCO1B1** (rs4149056) - Statin response
- **VKORC1** (rs9923231) - Warfarin dosing
- **TPMT** (rs1800460) - Thiopurine drugs
- **DPYD** (rs3918290) - 5-FU chemotherapy

#### Nutrition & Metabolism
- **MTHFR** (rs1801133, rs1801131) - Folate metabolism
- **LCT** (rs4988235) - Lactose intolerance
- **ALDH2** (rs671) - Alcohol metabolism
- **VDR** (rs2228570, rs1544410) - Vitamin D receptor

#### Fitness & Performance
- **ACTN3** (rs1815739) - Muscle fiber type (sprinter vs endurance)
- **ACE** (rs4340) - Athletic performance, endurance

#### Brain & Behavior
- **COMT** (rs4680) - Stress response, pain sensitivity
- **BDNF** (rs6265) - Brain health, memory
- **DRD2** (rs1800497) - Dopamine receptor

#### Cardiovascular
- **CETP** (rs708272) - HDL cholesterol
- **APOA5** (rs662799) - Triglycerides
- **GNB3** (rs5443) - Blood pressure
- **AGT** (rs699) - Blood pressure

#### Detoxification
- **GSTP1** (rs1695) - Antioxidant enzyme
- **SOD2** (rs4880) - Antioxidant defense
- **NAT2** (rs1801280) - Detoxification

### Random Variants (950)

The remaining 950 variants are randomly generated but realistic:
- Distributed across all chromosomes (1-22, X, Y)
- Realistic position numbers
- Valid genotypes (AA, AT, AC, AG, TT, TC, TG, CC, CG, GG)

## How to Upload

### Option 1: Via Dashboard
1. Go to your dashboard
2. Click "Upload DNA File" or similar
3. Select `sample-dna-1000-variants.txt`
4. Wait for analysis to complete

### Option 2: Via Test Page
1. Go to `http://localhost:3000/test-dna-upload`
2. Modify the test to use this file
3. Or manually upload through the UI

### Option 3: Direct API Test
```bash
# Read the file and send to API
curl -X POST http://localhost:3000/api/analyze-dna \
  -H "Content-Type: application/json" \
  -d @sample-dna-1000-variants.txt
```

## Expected Results

### Processing Time
- **Variants:** 1000
- **Batch size:** 10 variants per batch (Groq)
- **Total batches:** 100 batches
- **Delay:** 3 seconds between batches
- **Estimated time:** ~5-10 minutes

### Expected Insights
With 50+ clinically significant variants, you should get:
- **Health Insights:** 15-20 variants
- **Fitness Recommendations:** 5-10 variants
- **Nutrition Advice:** 10-15 variants
- **Drug Response:** 10-15 variants
- **Other sections:** 10-20 variants

**Total expected insights:** 50-80 variants (5-8% of total)

This is NORMAL and GOOD! Most variants don't have clinical significance.

## Monitoring Progress

Watch your console for:
```
✅ Processing 1000 valid variants in 100 batches
✅ [BATCH 1/100] Processing 10 variants
✅ Successfully parsed JSON response (with repair)
✅ Waiting 3000ms before next batch
✅ [BATCH 1/100] API call successful
```

## Performance Tips

### If Too Slow
1. **Switch to OpenAI** (faster, higher rate limits)
   - Can process 150 variants per batch
   - Only ~7 batches instead of 100
   - Completes in ~1-2 minutes

2. **Reduce file size**
   - Use first 500 variants only
   - Still includes all clinical variants

### If Rate Limits Hit
1. **Increase delay** (in route.ts)
   ```typescript
   const INTER_BATCH_DELAY = isGroq ? 5000 : 1000; // 5 seconds
   ```

2. **Reduce batch size** (in route.ts)
   ```typescript
   const OPTIMAL_BATCH_SIZE = isGroq ? 5 : 150; // 5 variants
   ```

## File Format

The file uses standard 23andMe/AncestryDNA format:
```
# rsid    chromosome    position    genotype
rs429358    19    45411941    CC
rs7412      19    45412079    CC
```

- **Tab-separated** values
- **Header line** starts with `#`
- **4 columns:** rsid, chromosome, position, genotype

## Regenerate File

To create a new file with different random variants:
```bash
node generate-dna-file.js
```

This will:
- Keep the same 50+ clinical variants
- Generate new random variants
- Create a fresh `sample-dna-1000-variants.txt`

## Real DNA Data

Want to use your own DNA data?

### From 23andMe
1. Log in to 23andMe
2. Go to "Download Raw Data"
3. Download the file
4. Extract the ZIP
5. Upload the `.txt` file

### From AncestryDNA
1. Log in to AncestryDNA
2. Go to "Settings" → "Download DNA Data"
3. Download and extract
4. Upload the file

### Format Conversion
If your file has a different format, it should have:
- rsID (or variant ID)
- Chromosome number
- Position (optional)
- Genotype (two alleles)

## Troubleshooting

### Upload Fails
- Check file size (max 10MB)
- Verify format (tab-separated)
- Check for special characters

### No Insights
- Wait for processing to complete
- Check console for errors
- Verify AI provider is configured

### Too Few Insights
- This is normal! Not all variants are significant
- 5-10% insight rate is excellent
- Focus on quality over quantity

## Summary

✅ **File ready:** sample-dna-1000-variants.txt
✅ **Variants:** 1000 (50+ clinically significant)
✅ **Expected insights:** 50-80 variants
✅ **Processing time:** 5-10 minutes with Groq
✅ **Ready to upload!**

Upload this file to see comprehensive DNA analysis results across all categories!
