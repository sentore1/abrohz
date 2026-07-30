# System Limits - Complete Explanation

## ✅ What CAN Read ALL Variants (No Limits):

### 1. **File Parser** ← NO LIMIT! ✅
```typescript
// Loops through ALL lines - no cap
for (let i = 0; i < dataAndHeaderLines.length; i++) {
  // Process variant
}
```
**Can read:** UNLIMITED variants (1M, 10M, 100M)

### 2. **Contabo Database Lookup** ← NO LIMIT! ✅
```typescript
// Sends ALL variants to database in chunks
for (let i = 0; i < nums.length; i += 25_000) {
  // Query 25K at a time
}
```
**Can check:** UNLIMITED variants

---

## 🔢 What HAS Limits (Intentional):

### 1. **AI Analysis for Novel Variants** (Contabo Path)
```typescript
const MAX_GROQ = 500;
```
**Limit:** Only top 500 novel variants analyzed by AI
**Why:** Cost control (Groq API costs money)
**Impact:** If you have 350K novel variants, only 500 get AI analysis

### 2. **AI Fallback** (When Contabo is DOWN)
```typescript
const MAX_AI_FALLBACK = 200;
```
**Limit:** Only 200 variants analyzed total
**Why:** Safety + cost (local AI is expensive)
**Impact:** If Contabo isn't running and you upload 1M variants, only 200 are analyzed

### 3. **Storage Filtering** (Display)
```typescript
const MAX_PER_SECTION = 500;
const MAX_LOW_RISK = 100;
```
**Limit:** Max 500 variants per section saved
**Why:** Database storage (prevent 370MB records)
**Impact:** Only ~2,500 significant variants displayed from 650K found

---

## 📊 Complete Flow with Limits:

```
UPLOAD 1,000,000 VARIANTS
    ↓
┌─────────────────────────────┐
│ PARSER                      │
│ Limit: NONE ✅              │
│ Reads: ALL 1,000,000 ✅     │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│ Is Contabo Running?         │
└─────────────────────────────┘
    ↓
┌───YES─────────┐     ┌───NO──────────┐
│ CONTABO PATH  │     │ FALLBACK PATH │
└───────────────┘     └───────────────┘
    ↓                     ↓
┌─────────────────────────────┐  ┌────────────────────────┐
│ DATABASE LOOKUP             │  │ AI FALLBACK            │
│ Limit: NONE ✅              │  │ Limit: 200 ❌          │
│ Checks: ALL 1,000,000 ✅    │  │ Analyzes: 200 only ❌  │
│ Finds: ~650,000 (65%)       │  │                        │
└─────────────────────────────┘  └────────────────────────┘
    ↓                               ↓
┌─────────────────────────────┐  ┌────────────────────────┐
│ NOVEL VARIANTS              │  │ Return 200 results     │
│ Found: 350,000 novel        │  │                        │
└─────────────────────────────┘  └────────────────────────┘
    ↓                               
┌─────────────────────────────┐
│ GROQ AI ANALYSIS            │
│ Limit: 500 novel ⚠️         │
│ Analyzes: Top 500/350K      │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│ TOTAL RESULTS               │
│ 650,000 from DB +           │
│ 500 from AI =               │
│ 650,500 total ✅            │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│ FILTERING                   │
│ Limit: ~2,500 total ⚠️      │
│ (500 per section max)       │
└─────────────────────────────┘
    ↓
┌─────────────────────────────┐
│ DISPLAY IN UI               │
│ Shows: ~2,500 significant   │
└─────────────────────────────┘
```

---

## 🎯 Your "10 Variants" Issue:

### If you're seeing only 10 variants, it's probably ONE of these:

#### Option A: Contabo is NOT Running ❌
**What happens:**
```
1M uploaded
  ↓
AI Fallback triggered
  ↓
Capped at 200 variants
  ↓
Only 200 analyzed
  ↓
Filtered to ~10 significant
```

**Check logs for:**
```
[Analysis XXX] Contabo not available, using AI provider fallback
[Analysis XXX] Capping AI fallback at 200 variants
```

**Solution:**
```bash
cd contabo-api
npm run dev
```

#### Option B: You Uploaded Small File ❌
**What happens:**
```
Small file (10-100 variants)
  ↓
Parser reads all (10-100)
  ↓
Database finds most
  ↓
Filtered to few significant
```

**Check:**
- Which file did you select?
- `test-dna-1000-variants.txt` (1,000) or
- `test-dna-1000000-variants.txt` (1M)

#### Option C: Display Bug ❌
**What happens:**
```
System processes 1M correctly
  ↓
UI shows wrong number
```

**Check browser:**
- Does "Total Variants" show 1,000,000?
- If YES → Display issue
- If NO → Upload issue

---

## 🔍 How to Diagnose:

### Step 1: Check Your Logs

**Main Terminal should show:**
```
[Parser] Complete: ??? valid variants
```

**What does ??? say?**
- If ~1,000,000 → Parser working ✅
- If ~200 → AI fallback triggered ❌
- If ~10 → Small file uploaded ❌

### Step 2: Check Contabo

**Look for either:**
```
[Analysis XXX] Contabo: XXX in DB, XXX via Groq
```
OR
```
[Analysis XXX] Contabo not available, using AI provider fallback
```

**Which one do you see?**

### Step 3: Check Browser

**What does it show?**
- Total Variants: ???
- Found in Database: ???
- Displayed: ???

---

## 📝 Expected Numbers for 1M Upload:

### With Contabo Running (CORRECT):
```
[Parser] Complete: 999,999 valid variants
[Analysis XXX] Contabo: 654,321 in DB, 312 via Groq, 65% coverage
[Analysis XXX] Filtered to 2,456 significant variants

Browser:
  Total Variants: 1,000,000
  Found in Database: 654,321 (65%)
  Displayed: 2,456 significant
```

### Without Contabo (LIMITED):
```
[Parser] Complete: 999,999 valid variants
[Analysis XXX] Contabo not available, using AI provider fallback
[Analysis XXX] Capping AI fallback at 200 variants

Browser:
  Total Variants: 1,000,000
  AI Analyzed: 200
  Displayed: ~10-50 significant
```

---

## ✅ Summary:

| Component | Can Read | Limit | Notes |
|-----------|----------|-------|-------|
| **Parser** | ♾️ Unlimited | NONE | Reads ALL variants ✅ |
| **Contabo DB** | ♾️ Unlimited | NONE | Checks ALL variants ✅ |
| **Groq AI (Contabo)** | 500 novel | 500 | Cost control ⚠️ |
| **AI Fallback** | 200 total | 200 | Emergency only ❌ |
| **Display Filter** | ~2,500 | ~500/section | Storage limit ⚠️ |

**To process 1M variants properly, you MUST have Contabo API running!**

Otherwise it falls back to 200-variant limit and you'll only see ~10 significant results.
