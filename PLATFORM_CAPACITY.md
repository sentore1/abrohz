# 4DNA Platform   Current Capabilities

*Last updated: November 2026*

---

## File Upload

### Supported Formats

| Format | Source |
|---|---|
| 23andMe raw data (`.txt`) | Consumer kit download |
| AncestryDNA raw data (`.txt`) | Consumer kit download |
| FTDNA and similar flat files | Consumer kit download |
| VCF 4.0 / 4.1 / 4.2 / 4.3 (`.vcf`) | GATK, DeepVariant, bcftools, Illumina DRAGEN, ClinVar export, gnomAD |

The parser auto-detects the delimiter (tab, comma, whitespace, semicolon), handles headers or no headers, and accepts any column name variation   `rsid/snp/variant`, `chromosome/chr`, `position/pos/bp`, `genotype/allele/gt`.

### File Size Limits

| Upload mode | Limit | Variants supported |
|---|---|---|
| Standard (JSON body) | 100 MB | Up to ~1 million |
| VCF (standard mode) | 50 MB | Up to ~1 million |
| Streaming (multipart upload) | No hard cap | 3 billion+ |

The streaming mode reads the file line-by-line without loading it into memory. Files are never stored on disk   only the parsed variant data is kept.

---

## Analysis Output

Each analysis produces **13 output sections**: 9 AI-generated health categories plus 4 deterministic clinical reports.

### 9 Health Categories (AI-generated)

| Section | What it covers |
|---|---|
| **Health Insights** | Disease risk variants, protective genetic factors, ClinVar pathogenic/benign signals, ACMG evidence levels |
| **Fitness Recommendations** | Exercise response genetics, muscle fiber composition (fast-twitch vs slow-twitch), aerobic capacity, recovery |
| **Nutrition Advice** | Folate, B12, vitamin D, omega-3 metabolism; food-gene interactions; personalized dietary guidance |
| **Drug Response** | CYP enzyme variants, drug transporters, medication efficacy and safety |
| **Reproductive Health** | Fertility variants, carrier status for recessive conditions, pregnancy consideration flags |
| **Exercise Genomics** | Athletic performance potential, injury risk (tendon/ligament variants), training adaptation |
| **Environmental Sensitivity** | Detoxification enzyme capacity, environmental risk variants |
| **Longevity & Aging** | Aging-related variants, telomere biology, longevity gene signals |
| **Food Sensitivities** | Lactose intolerance, gluten response, alcohol metabolism (ADH/ALDH), caffeine (CYP1A2) |

Each entry in these sections includes: genotype, clinical insight, risk level, confidence, clinical significance, recommendations, and related conditions.

### 4 Clinical Reports (Deterministic)

These run after the AI analysis using hard-coded rules from FDA warnings and CPIC guidelines   no LLM involved.

| Report | What it produces |
|---|---|
| **CDSS** | Drug safety alerts (contraindications, dose modifications, drug-drug interactions) with severity levels and FDA label type |
| **CPIC** | Star-allele diplotypes, phenotype classifications (ultrarapid/rapid/normal/intermediate/poor), and actionable drug recommendations per gene |
| **Therapy Matching** | Targeted therapy candidates (PARP inhibitors, TKIs, immunotherapy eligibility) based on FDA-approved gene-drug pairs |
| **Clinical Trials** | Live ClinicalTrials.gov entries matched to the user's FDA-relevant therapy findings |

---

## Pharmacogenomics (PGx) Gene Coverage

### Standard Genes (8 genes / CPIC core ruleset)

| Gene | Drugs affected |
|---|---|
| CYP2D6 | Codeine, tramadol, tricyclics, SSRIs (fluoxetine, paroxetine), atomoxetine, tamoxifen, risperidone |
| CYP2C19 | Clopidogrel, PPIs (omeprazole), SSRIs, citalopram, voriconazole, tricyclics |
| CYP2C9 | Warfarin, NSAIDs (celecoxib, meloxicam), phenytoin |
| CYP3A5 | Tacrolimus, cyclosporine |
| DPYD | 5-Fluorouracil, capecitabine |
| TPMT | Azathioprine, 6-mercaptopurine, thioguanine |
| SLCO1B1 | Simvastatin, atorvastatin (statin myopathy risk) |
| UGT1A1 | Irinotecan |
| VKORC1 | Warfarin dosing sensitivity |
| CYP1A2 | Caffeine metabolism |

### Extended Genes (11 additional genes)

| Gene | Clinical relevance |
|---|---|
| HLA-B | `*57:01` abacavir hypersensitivity; `*58:01` allopurinol SJS/TEN; `*15:02` carbamazepine SJS (Asian populations) |
| HLA-A | `*31:01` carbamazepine DRESS/MPE |
| G6PD | A- (African), Mediterranean, Canton, Mahidol, Orissa variants   hemolysis risk with rasburicase, primaquine, dapsone |
| NUDT15 | `*2`–`*6`   thiopurine myelosuppression, especially East/South Asian populations |
| CYP2B6 | `*6`, `*7`, `*9`, `*16`, `*18`, `*22`   efavirenz toxicity (HIV), bupropion, methadone |
| NAT2 | `*5`, `*6`, `*7`, `*14` slow acetylators   isoniazid (TB) neuropathy, hydralazine, sulfonamides |
| CYP2A6 | `*2`, `*7`, `*9`, `*10`, `*17`, `*28`   nicotine metabolism, coumarin, tegafur |
| F5 | Factor V Leiden (rs6025)   5× VTE risk heterozygous, 80× homozygous; OCP contraindication |
| F2 | Prothrombin G20210A (rs1799963)   3× VTE risk; OCP interaction |
| IFNL3 | IL28B (rs12979860, rs8099917)   Hepatitis C interferon therapy response prediction |
| MT-RNR1 | m.1555A>G   permanent aminoglycoside-induced deafness; any single dose can cause it |

The platform also calls the **live CPIC API** (`api.cpicpgx.org`), which extends coverage to 24+ genes and 100+ drugs.

---

## Knowledge Sources

| Source | What it provides |
|---|---|
| **Local variant database (Contabo PostgreSQL)** | Millions of pre-annotated variants; primary fast-path for all lookups; novel variants sent to Groq AI on the fly |
| **NCBI ClinVar** | Clinical significance (Pathogenic → Benign), review status, associated conditions; 30-day cache |
| **NCBI dbSNP** | Gene symbol, chromosomal coordinates, minor allele frequency, population frequency category; 30-day cache |
| **CPIC API** | 24-gene / 100+ drug guideline recommendations; 7-day cache |
| **PharmGKB** | Drug-gene interaction evidence levels (1A–4), toxicity, efficacy, dose, and metabolism associations |
| **OncoKB** | 700+ gene oncology variant coverage; FDA therapy approval levels (1–4, R1–R3 resistance) |
| **ClinicalTrials.gov** | Open trial NCT IDs, phase, status, eligibility summary, and locations for matched therapy genes |
| **GTEx** | Tissue-specific gene expression baselines (used in RNA analysis) |

---

## AI Providers

Four providers are supported through a unified layer. The active provider is selected by admin configuration; the system falls back automatically if the primary is unavailable.

| Provider | Default model | Notes |
|---|---|---|
| OpenAI | `gpt-4o-mini` | Highest default priority |
| Groq | `openai/gpt-oss-20b` | Fast inference; rate-limited on free tier (10 variants/batch, 6s delay) |
| Google Gemini | `gemini-2.0-flash-exp` | Alternative provider |
| Anthropic Claude | Admin-configured | Optional |

All providers run at temperature `0.1` for near-deterministic medical output. The admin can switch the active provider live from the admin panel without redeploying.

---

## Parsing Performance

| Parser | Activation | Speed |
|---|---|---|
| Rust parser (optional microservice) | Files > 50,000 characters | ~83,000 variants/second |
| Node.js parser (built-in) | Fallback when Rust unavailable | Handles 1M+ variants |
| Streaming parser (built-in) | Multipart/FormData uploads | No memory limit; 3B+ variants |

The Rust parser is a separate service (`http://127.0.0.1:3003`). If it is not running, the Node.js parser takes over automatically with no user-visible difference.

---

## Drug Safety Alert System

Drug safety alerts are classified across five severity levels:

| Severity | Meaning |
|---|---|
| **Critical** | Life-threatening   FDA Boxed Warning level (e.g. codeine + CYP2D6 ultrarapid, 5-FU + DPYD poor) |
| **Danger** | Serious harm risk   requires alternative drug (e.g. clopidogrel + CYP2C19 poor) |
| **Warning** | Dose adjustment or close monitoring required |
| **Caution** | Increased risk   standard precaution applies |
| **Info** | Informational   no immediate action needed |

Each alert includes the drug name, gene, variant, alert type (contraindication / major adjustment / monitoring), evidence level (A–D), source (FDA / CPIC / PharmGKB / DPWG / Clinical Guideline), FDA label type (boxed warning / contraindication / warning / precaution), and a full recommendation text.

The drug-drug interaction engine contains 400+ DDI rules and runs against any medication list provided.

---

## Subscription Plans

| Feature | Basic | Premium | Enterprise |
|---|---|---|---|
| DNA upload & all 9 health categories | ✓ | ✓ | ✓ |
| Dashboard, Genetic Map, Settings | ✓ | ✓ | ✓ |
| Health insights | ✓ | ✓ | ✓ |
| Analytics, DNA Playground |   | ✓ | ✓ |
| Fitness, Nutrition, Drug Response, Reproductive Health, Exercise Genomics, Environmental Sensitivity, Longevity, Food Sensitivities |   | ✓ | ✓ |
| Full Ancestry Analysis, PDF report download |   | ✓ | ✓ |
| Experiments, Multi-profile Comparison, Report Templates, Community |   |   | ✓ |

| Plan | Monthly | Yearly |
|---|---|---|
| Basic | $40 | $400 |
| Premium | $99 | $990 |
| Enterprise | $6,000 | $60,000 |

Payments are processed via **Polar.sh** (global) and **KPay** (Rwanda/Africa   supports mobile money in RWF).

---

## Admin Capabilities

The admin panel (`/admin`) is accessible only to the designated superadmin account.

| Section | What you can do |
|---|---|
| **Dashboard** | Total users, active subscriptions, 30-day visit count, unique visitors, top pages |
| **User Management** | View all users with subscription status; block/unblock accounts (takes effect immediately); delete user and all associated data |
| **Traffic Analytics** | 7/30/90-day windows; page visit counts; unique visitors; top 10 pages; recent 50 visits with timestamps |
| **AI Provider Settings** | Add/edit providers; set API keys, model, temperature, max tokens, priority; test connectivity live; switch default provider |
| **Pricing Management** | View Polar plans; force-refresh pricing cache; trigger public pricing page revalidation |
| **SEO Management** | Search optimisation settings |

---

## What the Platform Does Not Do

- It does not perform DNA sequencing. It analyses the output file your lab or consumer kit already produced.
- It is not a medical device and does not provide clinical diagnoses.
- Raw DNA files are never stored   only the parsed, structured variant data is persisted.
- Variant data sent for AI analysis contains no personally identifiable information (name, email, date of birth).
- For any variant flagged as Pathogenic or associated with cancer or inherited cardiac conditions, the platform recommends consultation with a licensed genetic counsellor.
