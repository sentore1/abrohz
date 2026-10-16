# 4-DNA Platform — Technical & Security Overview

> **From Laboratory Sequence to Personalized Genetic Insight**

---

## Table of Contents

1. [What Is 4-DNA?](#1-what-is-4-dna)
2. [The DNA Journey: Lab to Platform](#2-the-dna-journey-lab-to-platform)
3. [Data Accuracy & Scientific Validity](#3-data-accuracy--scientific-validity)
4. [Security Architecture](#4-security-architecture)
5. [Platform Features by Plan](#5-platform-features-by-plan)
6. [Analysis Categories](#6-analysis-categories)
7. [AI Infrastructure](#7-ai-infrastructure)
8. [Payments & Billing](#8-payments--billing)
9. [Admin & Operations](#9-admin--operations)
10. [Compliance Boundaries](#10-compliance-boundaries)

---

## 1. What Is 4-DNA?

4-DNA is a **SaaS genetic analysis platform** that takes raw DNA data — whether from a consumer testing kit or a clinical laboratory sequencer — and converts it into structured, AI-powered health, fitness, pharmacogenomic, and ancestry insights.

The platform is built for individuals who already have their raw genetic data file and want deeper, more actionable analysis than what consumer kit providers typically offer.

**Core value:** Cross-referencing every variant in a user's file against peer-reviewed clinical databases (NCBI ClinVar, NCBI dbSNP), then running multi-LLM AI analysis to generate personalized, evidence-graded insights across nine health categories.

---

## 2. The DNA Journey: Lab to Platform

This section traces the complete path from physical DNA sample to insight displayed on a user's dashboard.

### Step 1 — Sample Collection and Laboratory Sequencing

The user's raw DNA begins outside the platform entirely, in a certified laboratory. Two common paths lead to a file compatible with 4-DNA:

**Path A — Consumer DNA Kit (23andMe / Ancestry)**
1. User purchases a kit and submits a saliva sample.
2. The laboratory extracts DNA and runs it through a **SNP microarray** (genotyping chip), which tests for ~600,000–900,000 known single-nucleotide polymorphism (SNP) positions.
3. The kit provider returns a downloadable **raw data file** in their proprietary tab-separated text format.
4. Each row in that file represents one SNP: its `rsID`, chromosome, position, and two alleles (genotype).

**Path B — Clinical / Whole-Genome Sequencing (WGS / WES)**
1. A clinician orders sequencing (whole-genome, whole-exome, or targeted panel).
2. The lab sequences the sample using Illumina, PacBio, or similar sequencers, producing raw reads.
3. A bioinformatics pipeline (GATK, DeepVariant, bcftools, or Illumina DRAGEN) aligns reads to a reference genome and calls variants.
4. The final output is a **VCF file** (Variant Call Format), a standardized format containing variant calls with quality scores, filter flags, and genotype data.

> **Important:** 4-DNA does not perform sequencing. It processes the output file that a laboratory produces. The quality and completeness of results depend directly on the sequencing or genotyping quality of the originating lab.

---

### Step 2 — File Upload

The user uploads their raw file through the dashboard. The platform accepts:

| File Type | Source |
|---|---|
| 23andMe raw data (`.txt`) | Consumer kit download |
| AncestryDNA raw data (`.txt`) | Consumer kit download |
| VCF 4.0 / 4.1 / 4.2 / 4.3 (`.vcf`) | Clinical labs, GATK, DeepVariant, bcftools, Illumina DRAGEN, ClinVar export, gnomAD |

**File size limits:**
- Consumer text formats: handled up to **100 MB**
- VCF files: handled up to **50 MB** per VCF spec; the parallel parser handles **1M+ variants**

Files are processed entirely **server-side** and never stored as raw files. Only the parsed, structured variant data is persisted to the database.

---

### Step 3 — Parsing

Two separate parsers handle the different file types.

#### Consumer Format Parser (Parallel DNA Parser)

For 23andMe/Ancestry files, the `parallel-dna-parser.ts` module:

1. Reads all lines, skipping comment lines beginning with `#`.
2. Auto-detects the delimiter (tab, comma, whitespace, semicolon).
3. Locates columns by header name matching — looking for `rsid`, `chromosome`, `position`, `genotype` variants.
4. Handles **headerless files** where the first column already begins with an `rs` accession number.
5. For files with **fewer than 50,000 data lines** — processes sequentially.
6. For files **above 50,000 lines** — splits into **100,000-line chunks** and processes each chunk in series with progress tracking (true parallelism via Worker Threads is architecturally prepared but chunked sequential provides near-equivalent performance at this scale).
7. Cleans each row: strips invalid characters from rsIDs, normalizes genotypes to uppercase ATCGID, discards no-call values (`--`, `00`, `..`, `NN`).

Output per variant:

```
{
  rsid:        "rs429358",
  chromosome:  "19",
  position:    44908684,
  genotype:    "CT",
  original_rsid: "rs429358"
}
```

#### VCF Parser

For clinical VCF files, the `vcf-parser.ts` module:

1. Validates the file begins with a recognized VCF header (`##fileformat=VCF`, `##VCF`, or a `#CHROM` header line).
2. Reads metadata lines (`##`) to extract VCF version.
3. Reads the `#CHROM` header line to identify sample names (multi-sample VCF supported — uses first sample column).
4. For each data line, reads nine mandatory VCF columns: `CHROM POS ID REF ALT QUAL FILTER INFO FORMAT SAMPLE`.
5. Handles phased (`0|1`) and unphased (`0/1`) genotypes by parsing the FORMAT/SAMPLE columns and mapping GT indices to actual allele bases.
6. Handles **multi-allelic sites** (comma-separated ALT column) by correctly resolving genotype indices.
7. **Skips structural variants** — variants without a valid rsID that can be looked up in NCBI databases.
8. **Skips low-quality calls** — variants whose FILTER column is not `PASS` or `.` (e.g., `LowQual`, `LowDepth` are excluded).
9. Synthesizes a **position-based key** (`chr19:44908684`) for variants where the ID column contains `.` (no rsID assigned).

The VCF parser correctly handles output from: GATK, DeepVariant, bcftools, Illumina DRAGEN, ClinVar VCF export, and gnomAD VCF.

---

### Step 4 — Variant Verification Against Clinical Databases

After parsing, every variant with a valid rsID is cross-referenced against two authoritative NCBI databases **in parallel**:

#### NCBI ClinVar

ClinVar is the primary source of **clinical significance** for known variants.

For each rsID, the platform:
1. Calls the NCBI eSearch API to find the ClinVar entry for that rsID.
2. Calls the NCBI eSummary API to fetch the full record.
3. Extracts:
   - `clinicalSignificance` — e.g., *Pathogenic*, *Likely pathogenic*, *Benign*, *Uncertain significance*, *Conflicting interpretations*
   - `reviewStatus` — quality of the ClinVar evidence (e.g., *reviewed by expert panel*, *criteria provided single submitter*)
   - `conditions` — associated diseases or traits (e.g., *Alzheimer disease*, *Breast-ovarian cancer*)
   - `germlineClassification` — germline-specific interpretation
   - `lastEvaluated` — date of most recent ClinVar review

Risk level is derived from clinical significance:

| ClinVar Value | Risk Level |
|---|---|
| Pathogenic | **High** |
| Likely pathogenic | **Medium** |
| Uncertain significance / Conflicting | **Unknown** |
| Benign / Likely benign | **Low** |

A counseling flag is set to `true` if the variant is pathogenic or is associated with conditions containing keywords: *cancer*, *cardiomyopathy*, or *syndrome*.

#### NCBI dbSNP

dbSNP provides **population-level frequency data** and gene context for each variant.

For each rsID, the platform extracts:
- `gene` — the gene name the variant falls in (e.g., `APOE`, `BRCA1`)
- `chromosome` / `position` — genomic coordinates
- `maf` — minor allele frequency from global population studies
- `frequencyCategory` — derived classification: *rare* (<1%), *uncommon* (1–5%), *common* (>5%)

#### Batching and Rate Control

The verification system processes variants in **parallel batches of 3** against each API, with a **600ms delay between batches**, staying within NCBI's public API rate limit of approximately 3 requests/second. Results are cached immediately to avoid repeat queries.

#### Caching

All ClinVar and dbSNP results are cached in the `variant_cache` Supabase table with a **30-day TTL**. Negative results (variants not found in either database) are also cached to prevent redundant lookups. This means a variant queried by any user is not re-fetched from NCBI for 30 days — both improving performance and reducing external API dependency.

---

### Step 5 — AI Batch Analysis

Once variants are verified, the platform groups them into structured batches and submits them to a large language model for comprehensive interpretation.

The AI system prompt identifies the model as a **clinical geneticist and DNA analysis expert**, instructing it to apply scientific precision based on peer-reviewed research and clinical guidelines.

Each batch submission includes:
- The variant data (rsID, genotype, ClinVar significance, dbSNP gene/frequency)
- Batch context: total variant count, clinically significant variant count, chromosome distribution
- A strict instruction to return a structured JSON object covering **all nine analysis categories**

Temperature is set to **0.1** — close to deterministic — to ensure consistency and minimize hallucination in a medical context.

The platform does not invent clinical data. AI interpretation is grounded in the ClinVar and dbSNP data already verified in Step 4. The AI synthesises, contextualises, and explains the significance of those verified signals.

---

### Step 6 — Storage

Analysis results are stored per user in the `dna_analyses` table. Only **structured, derived data** is stored — not the original raw file. Stored fields include: variant count, analysis results (the nine-category JSON), verification statistics (how many variants were found in ClinVar vs dbSNP), and analysis timestamp.

---

### Step 7 — Dashboard and Insights

The user accesses results through a tabbed dashboard covering:

- **Overview** — stats: total variants analysed, high-impact variant count, insight count, database coverage percentage
- **Results** — full breakdown across all nine analysis categories
- **Genetic Map** — visual chromosome/position display
- **DNA Chat** — conversational AI interface to ask free-form questions about their results
- **Export** — CSV download of all variants, full variant export, PDF report (Premium/Enterprise)

---

## 3. Data Accuracy & Scientific Validity

### What the platform guarantees

| Claim | Basis |
|---|---|
| Every variant rsID is checked against NCBI ClinVar | Direct API call to `eutils.ncbi.nlm.nih.gov` with caching |
| Population frequency data comes from dbSNP | Direct API call to `eutils.ncbi.nlm.nih.gov` with caching |
| Clinical significance reflects the ClinVar expert panel review status | The `reviewStatus` field is extracted and stored verbatim from NCBI |
| Risk levels (High/Medium/Low/Unknown) follow ACMG terminology | Derived from ClinVar's own classification vocabulary |
| Counseling flags are applied conservatively | Set for Pathogenic variants and cancer/cardiomyopathy/syndrome conditions |
| Low-quality VCF calls are excluded before analysis | VCF parser drops any variant with a non-PASS/non-`.` FILTER flag |

### Inherent limitations

The following limitations apply and should be understood by users:

- **Input quality determines output quality.** If the originating lab's variant calls contain errors or low-quality genotypes that still pass the PASS filter, those will be analysed as valid.
- **ClinVar coverage is not 100%.** Many variants, especially rare or novel ones, are not yet in ClinVar. Variants not found receive `Unknown` significance — not `Benign`.
- **Synthesis by AI is interpretive, not diagnostic.** The nine-category insights are generated by a language model and are intended for informational purposes. They are not a clinical diagnosis, medical advice, or a substitute for consultation with a licensed healthcare provider or certified genetic counsellor.
- **ClinVar data changes.** The 30-day cache means a variant's clinical significance may lag behind the most recent ClinVar submission by up to 30 days.
- **Consumer kit variants are a subset of the genome.** SNP microarray data covers only tested positions (~600K–900K sites). Whole-genome sequencing captures far more, but is also subject to its own pipeline quality.

---

## 4. Security Architecture

Security is implemented at four independent layers. Bypassing one layer does not grant access; all layers must be satisfied.

### Layer 1 — Middleware (Edge, Every Request)

`middleware.ts` runs on every non-static HTTP request before any page or API route handler executes.

It enforces:

1. **Session refresh** — Supabase session tokens are refreshed at the edge on every request, preventing stale token attacks.
2. **Blocked user enforcement** — If `users.is_blocked = true` for the authenticated user, the middleware immediately signs them out and redirects to `/sign-in?blocked=true`. This takes effect on their **next request** — no waiting for a token expiry.
3. **Dashboard protection** — `/dashboard/*` routes require an authenticated session. Unauthenticated requests are redirected to `/sign-in`.
4. **Admin route protection** — `/admin/*` routes require both a valid session **and** `users.is_superadmin = true` in the database. An authenticated non-admin user is redirected to `/dashboard`, not shown a permission error that reveals the admin area exists.
5. **Auth page redirect** — Authenticated users visiting `/sign-in` or `/sign-up` are redirected to `/dashboard`, preventing session confusion.

If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent from the environment, the middleware exits cleanly rather than throwing, preventing denial-of-service from a misconfiguration.

### Layer 2 — API Routes (Per Endpoint)

Every API route handler performs its own authentication check independently of the middleware. This means:
- A misconfigured middleware cannot expose an API endpoint.
- Admin API routes (`/api/admin/*`) verify `is_superadmin` status directly from the database on every call.
- All API routes validate and sanitise input data before passing it to service functions.
- Appropriate HTTP status codes are returned (`401`, `403`, `404`) without leaking internal system details in error bodies.

### Layer 3 — Database Row Level Security (Supabase/PostgreSQL)

RLS policies are enforced at the database engine level, not in application code. This means that even if application code had a bug that attempted to read another user's data, the database would refuse the query.

Policies in effect:

| Table | Policy |
|---|---|
| `users` | Users see only their own row; superadmins see all rows |
| `dna_analyses` | Users see only their own analyses |
| `subscriptions` | Users see only their own subscription records |
| `subscription_changes` | Users see only their own history; superadmins see all |
| `page_visits` | Users see only their own visits; superadmins see all; blocked users cannot insert |
| `variant_cache` | Shared read (variant data is not PII); write is server-side only |
| `ai_provider_settings` | Read/write restricted to superadmin only |

### Layer 4 — Service Layer Guards

Application service classes perform authorisation checks before executing sensitive operations:

- `AdminService` verifies superadmin status before any user management operation.
- `SubscriptionService` verifies the requesting user ID matches the subscription's `user_id` before cancellation or reactivation.
- `hasFeatureAccess()` in `feature-access.ts` is the single source of truth for feature gating — all feature-locked UI components and API routes call this function, which cross-checks plan name against the canonical `FEATURE_ACCESS` map.

### Authentication

- Authentication is handled by **Supabase Auth** — sessions are JWT-based, managed server-side via the `@supabase/ssr` package.
- Supported: email/password registration, Google OAuth, Google One Tap.
- Password handling, token storage, and session management are delegated entirely to Supabase — no custom credential storage in the application database.
- Sessions are stored as HTTP-only cookies, inaccessible to client-side JavaScript.

### Sensitive Data Handling

- **Raw DNA files are never persisted.** Files are parsed in-memory and discarded. Only the structured variant table is stored.
- **API keys** (for AI providers) are stored in the `ai_provider_settings` table, readable only by the superadmin, and never exposed in client-side responses.
- **Environment variables** (Supabase keys, Polar access token, payment credentials) are server-side only. None are prefixed `NEXT_PUBLIC_` except the Supabase URL and anon key, which are safe to expose by Supabase design.
- **Variant data sent to AI providers:** When variants are submitted to OpenAI, Groq, Gemini, or Claude for analysis, no user-identifying information is included in the payload — only rsIDs, genotypes, chromosomal positions, and ClinVar/dbSNP annotations. Users should be aware their variant data passes through a third-party LLM API.

### User Blocking

The blocking mechanism is designed to be **immediate and persistent**:

1. Admin sets `users.is_blocked = true` via the admin panel.
2. On the user's next HTTP request, the middleware reads the `is_blocked` flag.
3. Supabase Auth signs out the user's session.
4. The user is redirected to `/sign-in?blocked=true`.
5. If the user attempts to sign in again, the middleware will block them again on first page load post-login.

---

## 5. Platform Features by Plan

| Feature | Basic | Premium | Enterprise |
|---|---|---|---|
| DNA file upload | ✓ | ✓ | ✓ |
| Dashboard | ✓ | ✓ | ✓ |
| DNA results (all tabs) | ✓ | ✓ | ✓ |
| Genetic map | ✓ | ✓ | ✓ |
| Health insights | ✓ | ✓ | ✓ |
| Settings | ✓ | ✓ | ✓ |
| Analytics | — | ✓ | ✓ |
| DNA Playground | — | ✓ | ✓ |
| Fitness recommendations | — | ✓ | ✓ |
| Nutrition advice | — | ✓ | ✓ |
| Drug response / pharmacogenomics | — | ✓ | ✓ |
| Reproductive health | — | ✓ | ✓ |
| Exercise genomics | — | ✓ | ✓ |
| Environmental sensitivity | — | ✓ | ✓ |
| Longevity & aging | — | ✓ | ✓ |
| Food sensitivities | — | ✓ | ✓ |
| Ancestry (full) | — | ✓ | ✓ |
| PDF report download | — | ✓ | ✓ |
| Experiments | — | — | ✓ |
| Comparison (multi-profile) | — | — | ✓ |
| Report templates | — | — | ✓ |
| Community access | — | — | ✓ |

Feature access is enforced at two points: the UI (feature gate components redirect to the upgrade page) and the API (routes check the user's plan before returning data).

---

## 6. Analysis Categories

Each category is produced by the AI model interpreting the user's verified variants, contextualised by ClinVar clinical significance and dbSNP population frequency data.

| Category | What It Covers |
|---|---|
| **Health Insights** | Disease risk variants, protective genetic factors, evidence levels (pathogenic, likely pathogenic, uncertain, benign) |
| **Fitness Recommendations** | Exercise response genetics, muscle fiber composition (fast-twitch vs slow-twitch), aerobic capacity variants, recovery optimization |
| **Nutrition Advice** | Nutrient metabolism (folate, vitamin D, B12, omega-3), food-gene interactions, personalized dietary guidance |
| **Drug Response** | Pharmacogenomic variants affecting medication efficacy and safety — CYP enzyme variants, drug transporters, receptor sensitivities |
| **Reproductive Health** | Fertility-relevant variants, carrier status for recessive conditions, pregnancy consideration flags |
| **Exercise Genomics** | Athletic performance potential, injury susceptibility (tendon, ligament variants), training adaptation genetics |
| **Environmental Sensitivity** | Toxin-processing capacity (detoxification enzymes), environmental risk factor variants |
| **Longevity & Aging** | Aging-related variants, telomere biology, longevity-associated gene signals, healthspan optimization |
| **Food Sensitivities** | Metabolic responses to lactose, gluten, alcohol (ADH/ALDH variants), caffeine metabolism (CYP1A2) |

---

## 7. AI Infrastructure

The platform uses a **multi-provider AI abstraction layer** (`ai-provider.ts`) that supports four LLM providers interchangeably.

### Provider Priority

When an analysis is requested, the active provider is resolved in this order:

1. The provider marked `is_default = true` in the `ai_provider_settings` database table (configured by admin).
2. The highest-priority active provider in `ai_provider_settings` (by `priority` field, descending).
3. Environment variable fallback:
   - `OPENAI_API_KEY` → `gpt-4o-mini` (priority 3)
   - `GROQ_API_KEY` → `llama-3.3-70b-versatile` (priority 2)
   - `GEMINI_API_KEY` → `gemini-2.0-flash-exp` (priority 1)

If no provider is configured at all, the analysis API returns a clear error rather than attempting to proceed.

### Supported Providers

| Provider | Default Model | Notes |
|---|---|---|
| OpenAI | `gpt-4o-mini` | Highest default priority |
| Groq | `llama-3.3-70b-versatile` | Fast inference, lower cost |
| Google Gemini | `gemini-2.0-flash-exp` | Alternative multimodal provider |
| Anthropic Claude | configurable | Optional, admin-configured |

### Analysis Parameters

- `temperature: 0.1` — near-deterministic for medical consistency
- `max_tokens` — configurable per provider in admin settings; defaults to 4,000
- All providers are called through a unified `callAI()` interface

---

## 8. Payments & Billing

### Primary: Polar.sh

Polar.sh handles the primary subscription lifecycle for global users:

- Plans and pricing are fetched live from the Polar API with a **5-minute in-memory cache** and a hardcoded fallback if the API is unavailable.
- Checkout is hosted by Polar — the platform never handles card data directly.
- Webhooks from Polar are received at a dedicated endpoint, which writes subscription state to the `subscriptions` table and logs every change to `subscription_changes`.
- All plan changes (creation, upgrade, downgrade, cancellation, reactivation) are recorded with `old_plan`, `new_plan`, `old_status`, `new_status`, and timestamp.

### Secondary: KPay (Rwanda / Africa)

KPay is a Rwanda-based payment gateway supporting credit cards and mobile money in Rwandan Francs (RWF):

- USD amounts are converted to RWF at a configured exchange rate.
- Payment intents are tracked in a dedicated `payment_intents` table.
- A separate webhook handler processes KPay events independently of the Polar flow.

### Subscription States

| Status | Meaning |
|---|---|
| `active` | Subscription is current, features are accessible |
| `trialing` | In a trial period, treated as active for feature access |
| `cancel_at_period_end` | Cancelled but access remains until `current_period_end` |
| `canceled` | Subscription ended, features downgraded |

---

## 9. Admin & Operations

The admin panel at `/admin` is accessible only to the designated superadmin account. Access is enforced at both the middleware and the page/API handler level — no user without `is_superadmin = true` in the database can reach any `/admin` route or admin API endpoint.

### Admin Capabilities

| Section | Capabilities |
|---|---|
| **User Management** | View all users; see subscription status; block or unblock accounts; delete user and all associated data |
| **Traffic Analytics** | Page visit counts for 7/30/90-day windows; unique visitor counts; session-based tracking; top pages by visit volume |
| **Pricing Management** | View current Polar plans; force-refresh pricing cache; trigger ISR revalidation of the public pricing page |
| **AI Provider Settings** | Configure active AI providers; set API keys, models, temperature, max tokens, priority; test provider connectivity |
| **SEO Management** | Search optimisation tools |

### Superadmin Access Model

The superadmin role bypasses subscription-based feature gating entirely — `hasFeatureAccess()` returns `true` for any feature when called with the superadmin's email, regardless of what plan (if any) is attached to the account.

---

## 10. Compliance Boundaries

The following boundaries apply to the platform and should be clearly communicated to users:

**4-DNA is not a medical device.** The platform's outputs are informational. They are not intended to diagnose, treat, cure, or prevent any disease.

**Genetic counselling should be sought** for any variant flagged as Pathogenic or Likely Pathogenic, or for any result associated with cancer, inherited cardiac conditions, or reproductive planning. The platform's `requiresCounseling` flag identifies these variants automatically, but the recommendation to seek a professional is advisory only.

**The platform is not a substitute for clinical testing.** Consumer SNP array data and clinician-ordered VCF files serve different purposes. A negative result on a consumer panel does not rule out a pathogenic variant that was not included on the genotyping chip.

**AI-generated analysis is not peer-reviewed on a per-user basis.** Insights are generated dynamically by a language model operating on verified variant data. While the model is instructed to apply clinical guidelines and the variant data is cross-referenced against NCBI databases, the synthesis step is probabilistic and should be reviewed critically.

**Data privacy:** Raw DNA files are not stored. Variant data is stored in a database with Row Level Security. Variant rsIDs and genotypes are transmitted to third-party LLM APIs for analysis — users should review the privacy policies of the active AI provider. No personally identifiable information (name, email, date of birth) is included in AI analysis payloads.

---

*Document reflects the platform as of August 2026. For the most current feature set, refer to the source at `src/utils/feature-access.ts` and the live admin panel.*
