# Test DNA Files

Ready-to-upload sample files for testing the 4DNA system.
All files use real clinically significant rsIDs so you'll see meaningful results.

## Files

| File | Format | Source type | Variants |
|------|--------|-------------|----------|
| `sample-23andme.txt` | TSV (.txt) | 23andMe raw export | 50 |
| `sample-ancestry.txt` | TSV (.txt) | AncestryDNA raw export | 15 |
| `sample-clinical.vcf` | VCF 4.2 | GATK clinical output | 33 (1 filtered) |
| `sample-ftdna.csv` | CSV (.csv) | Family Tree DNA | 30 |

## Key variants included (clinically significant)

| rsID | Gene | Significance |
|------|------|-------------|
| rs429358 | APOE | Alzheimer's risk (ε4 allele) |
| rs7412 | APOE | Alzheimer's risk (ε2 allele) |
| rs1799966 | BRCA1 | Hereditary breast cancer |
| rs1801133 | MTHFR | Folate metabolism (C677T) |
| rs1801131 | MTHFR | Folate metabolism (A1298C) |
| rs4244285 | CYP2C19 | Drug metabolism (clopidogrel) |
| rs1065852 | CYP2D6 | Drug metabolism (codeine, SSRIs) |
| rs4149056 | SLCO1B1 | Statin muscle toxicity risk |
| rs9939609 | FTO | Obesity / BMI |
| rs7903146 | TCF7L2 | Type 2 diabetes risk |
| rs1815739 | ACTN3 | Athletic performance (sprint vs endurance) |
| rs4988235 | LCT | Lactose tolerance |
| rs671 | ALDH2 | Alcohol metabolism (Asian flush) |
| rs4680 | COMT | Stress / pain sensitivity |
| rs9923231 | VKORC1 | Warfarin dosing |

## How to upload

1. Start the system (`npm run dev` in both `contabo-api/` and root)
2. Go to `http://localhost:3000/dashboard`
3. Click **Upload** tab
4. Upload any of these files
5. Watch the progress bar — results appear in ~30 seconds
