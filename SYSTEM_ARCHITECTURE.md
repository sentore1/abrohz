# DNA Analysis System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     USER UPLOADS DNA FILE                    │
│                  (sample-dna-1000-variants.txt)              │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   FILE PARSING (JavaScript)                  │
│  • Split by lines                                            │
│  • Detect delimiter (tab/comma/space)                        │
│  • Extract: rsID, chromosome, position, genotype             │
│  • Validate format                                           │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  BATCH CREATION (10 variants)                │
│  • Group variants into batches                               │
│  • Optimize for AI token limits                              │
│  • Format as structured data                                 │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    AI PROVIDER SELECTION                     │
│  Priority: Database > Environment Variables                  │
│  • Groq (llama-3.3-70b-versatile) ← Your current            │
│  • OpenAI (gpt-4o-mini)                                      │
│  • Gemini (gemini-2.0-flash-exp)                             │
│  • Claude (claude-3-5-sonnet)                                │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    AI ANALYSIS (Per Batch)                   │
│                                                              │
│  System Prompt:                                              │
│  "You are a clinical geneticist..."                          │
│  "Analyze these variants..."                                 │
│  "Use knowledge from: dbSNP, ClinVar, PharmGKB..."          │
│                                                              │
│  User Prompt:                                                │
│  "rsid    chromosome    position    genotype"                │
│  "rs429358    19    45411941    CC"                          │
│  "rs1815739   11    66560624    CT"                          │
│  ...                                                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  AI PROCESSES REQUEST                        │
│                                                              │
│  AI Model's Internal Knowledge:                              │
│  ┌────────────────────────────────────────────────┐         │
│  │ Training Data (learned during training):       │         │
│  │ • 35M+ PubMed articles                         │         │
│  │ • GWAS Catalog studies                         │         │
│  │ • dbSNP variant database                       │         │
│  │ • ClinVar clinical significance                │         │
│  │ • PharmGKB drug interactions                   │         │
│  │ • OMIM genetic disorders                       │         │
│  │ • gnomAD population frequencies                │         │
│  │ • Medical textbooks & guidelines               │         │
│  └────────────────────────────────────────────────┘         │
│                                                              │
│  AI Recognizes:                                              │
│  rs429358 → APOE gene → Alzheimer's risk                    │
│  rs1815739 → ACTN3 gene → Muscle fiber type                 │
│                                                              │
│  AI Generates:                                               │
│  {                                                           │
│    "health_insights": {...},                                 │
│    "fitness_recommendations": {...},                         │
│    "nutrition_advice": {...},                                │
│    ...                                                       │
│  }                                                           │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   JSON REPAIR & PARSING                      │
│  • Receive AI response                                       │
│  • Apply jsonrepair (fix malformed JSON)                     │
│  • Parse to JavaScript object                                │
│  • Validate structure                                        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   RESULTS AGGREGATION                        │
│  • Combine all batches                                       │
│  • Merge insights by category                                │
│  • Calculate statistics                                      │
│  • Track success rate                                        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   STORE IN DATABASE                          │
│  Supabase (PostgreSQL):                                      │
│  • dna_analyses table                                        │
│  • user_id, status, results (JSONB)                          │
│  • created_at, updated_at                                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   DISPLAY IN DASHBOARD                       │
│  • Health Insights                                           │
│  • Fitness Recommendations                                   │
│  • Nutrition Advice                                          │
│  • Drug Response                                             │
│  • And more...                                               │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow Example

### Input:
```
rs429358    19    45411941    CC
```

### Processing:
1. **Parse:** Extract rsID="rs429358", genotype="CC"
2. **Batch:** Group with 9 other variants
3. **AI Call:** Send to Groq API
4. **AI Analysis:** 
   - Recognizes APOE gene
   - Knows CC = ε4/ε4 genotype
   - Recalls Alzheimer's association
   - Generates insight
5. **Response:**
```json
{
  "health_insights": {
    "rs429358": {
      "genotype": "CC",
      "insight": "This variant is associated with significantly increased risk of Alzheimer's disease...",
      "risk_level": "high",
      "confidence": "high",
      "recommendations": ["Regular cognitive assessments", "Heart-healthy diet", ...]
    }
  }
}
```

## Technology Stack

### Frontend:
- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React** - UI components

### Backend:
- **Next.js API Routes** - Server endpoints
- **Supabase** - PostgreSQL database
- **Authentication** - Supabase Auth

### AI Integration:
- **OpenAI API** - GPT-4o-mini
- **Groq API** - Llama 3.3 70B
- **Gemini API** - Gemini 2.0 Flash
- **Claude API** - Claude 3.5 Sonnet

### Utilities:
- **jsonrepair** - Fix malformed JSON
- **JavaScript** - File parsing
- **TypeScript** - Type definitions

### NOT Used:
- ❌ BioPython
- ❌ BioJS
- ❌ NCBI E-utilities
- ❌ Ensembl API
- ❌ dbSNP API
- ❌ ClinVar API
- ❌ VEP (Variant Effect Predictor)
- ❌ SnpEff
- ❌ PLINK
- ❌ GATK

## API Endpoints

### `/api/analyze-dna` (POST)
**Purpose:** Upload and analyze DNA file

**Input:**
```json
{
  "fileContent": "# rsid\tchromosome\tposition\tgenotype\nrs429358\t19\t45411941\tCC\n..."
}
```

**Process:**
1. Parse file
2. Validate variants
3. Create batches
4. Call AI for each batch
5. Aggregate results
6. Store in database

**Output:**
```json
{
  "analysisId": "uuid",
  "status": "completed",
  "message": "Successfully processed 51 variants..."
}
```

### `/api/analyze-dna` (GET)
**Purpose:** Get analysis results

**Output:**
```json
{
  "status": "completed",
  "results": {
    "health_insights": {...},
    "fitness_recommendations": {...},
    "batch_info": {
      "total_variants": 1000,
      "variants_with_insights": 51,
      "success_rate": 80
    }
  }
}
```

## AI Provider Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    getActiveAIProvider()                     │
│                                                              │
│  1. Check database for active provider                      │
│  2. Fallback to environment variables                        │
│  3. Return highest priority provider                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                        callAI()                              │
│                                                              │
│  Switch based on provider:                                   │
│  ├─ OpenAI → callOpenAI()                                    │
│  ├─ Groq → callGroq()                                        │
│  ├─ Gemini → callGemini()                                    │
│  └─ Claude → callClaude()                                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   Provider-Specific API Call                 │
│                                                              │
│  Groq:                                                       │
│  POST https://api.groq.com/openai/v1/chat/completions       │
│                                                              │
│  OpenAI:                                                     │
│  POST https://api.openai.com/v1/chat/completions            │
│                                                              │
│  Gemini:                                                     │
│  POST https://generativelanguage.googleapis.com/...         │
│                                                              │
│  Claude:                                                     │
│  POST https://api.anthropic.com/v1/messages                 │
└─────────────────────────────────────────────────────────────┘
```

## Key Features

### 1. Batch Processing
- **Size:** 10 variants per batch (Groq)
- **Delay:** 3 seconds between batches
- **Sequential:** One batch at a time
- **Purpose:** Avoid rate limits

### 2. JSON Repair
- **Library:** jsonrepair
- **Purpose:** Fix malformed AI responses
- **Fallback:** Direct parse if repair fails

### 3. Error Handling
- **Retries:** Up to 3 attempts per batch
- **Exponential backoff:** Increasing delays
- **Batch splitting:** Reduce size if too large
- **Graceful degradation:** Continue on errors

### 4. Progress Tracking
- **Database updates:** After each batch
- **Metrics:** Success rate, variants analyzed
- **Real-time:** Dashboard shows progress

## Summary

**Your system is:**
- ✅ AI-powered genetic analysis
- ✅ No specialized bioinformatics tools
- ✅ Uses general-purpose AI models
- ✅ Knowledge from training data
- ✅ Fast and cost-effective

**It is NOT:**
- ❌ Real-time database queries
- ❌ Clinical-grade diagnostic tool
- ❌ Traditional bioinformatics pipeline
- ❌ Using specialized genetic APIs

**Best described as:**
A **"Genetic Knowledge Assistant"** that uses AI to interpret DNA variants based on scientific literature learned during training.
