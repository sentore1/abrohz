# Variant Display Fix - "Not Provided" Issue

## Problem

Some variant analysis results were displaying unhelpful text like:

```
rs4291 (AG): This variant in ACE is associated with not provided.
rs4296 (AG): This variant in ACE is associated with not provided|Renal tubular dysgenesis.
rs4298 (AG): This variant in ACE is associated with not specified|Renal tubular dysgenesis|not provided.
```

## Root Cause

The issue originated from **ClinVar data** that contains literal values like:
- `"not provided"`
- `"not specified"`
- `"not included"`
- Multiple conditions separated by `|` (pipe character)

These raw database values were being directly inserted into user-facing text without any filtering or validation.

### Data Flow

1. **ClinVar Database** → Contains `primary_condition` field with values like:
   - `"not provided"`
   - `"Renal tubular dysgenesis|not provided"`
   - `"not specified|Some condition|not provided"`

2. **ClickHouse/PostgreSQL Query** → Retrieves `primary_condition` as-is

3. **variant-client.ts** → Previously constructed text like:
   ```typescript
   `This variant in ${gene} is associated with ${v.primary_condition}.`
   ```
   This would produce: "associated with not provided"

## Solution

Added intelligent filtering in `src/lib/variant-client.ts`:

### 1. Condition Filtering Function

```typescript
const filterCondition = (condition: string): string | null => {
  if (!condition) return null;
  
  // Split by pipe and filter out non-informative values
  const parts = condition.split('|')
    .map(c => c.trim())
    .filter(c => {
      const lower = c.toLowerCase();
      return c.length > 0 
        && !lower.includes('not provided')
        && !lower.includes('not specified')
        && !lower.includes('not included')
        && lower !== 'unknown'
        && lower !== 'na'
        && lower !== 'n/a';
    });
  
  // Return the first meaningful condition, or null if none
  return parts.length > 0 ? parts[0] : null;
};
```

### 2. Clinical Significance Filtering

```typescript
const filterClinicalSig = (sig: string): string => {
  if (!sig) return 'Unknown significance';
  const lower = sig.toLowerCase();
  if (lower.includes('not provided') || lower.includes('not specified')) {
    return 'Unknown significance';
  }
  return sig;
};
```

### 3. Smart Text Generation

```typescript
const meaningfulCondition = v.primary_condition ? filterCondition(v.primary_condition) : null;
const cleanClinicalSig = filterClinicalSig(v.clinical_significance);

const insight = v.ai_summary
  || (meaningfulCondition
    ? `This variant in ${v.gene_symbol || rsid} is associated with ${meaningfulCondition}.`
    : `${cleanClinicalSig} variant${gene ? ' in ' + gene : ''}.`);
```

## Results

### Before Fix
```
rs4291 (AG): This variant in ACE is associated with not provided.
rs4296 (AG): This variant in ACE is associated with not provided|Renal tubular dysgenesis.
rs4298 (AG): This variant in ACE is associated with not specified|Renal tubular dysgenesis|not provided.
```

### After Fix
```
rs4291 (AG): Unknown significance variant in ACE.
rs4296 (AG): This variant in ACE is associated with Renal tubular dysgenesis.
rs4298 (AG): This variant in ACE is associated with Renal tubular dysgenesis.
```

## Benefits

1. **Clean Display**: Users only see meaningful medical information
2. **Multi-value Handling**: Correctly parses pipe-separated conditions
3. **Fallback Logic**: Shows appropriate default text when no meaningful data exists
4. **Maintainable**: Easy to add more filtered terms if needed
5. **No Data Loss**: Filters display only, preserves raw data in database

## Testing

To verify the fix works:

1. **Upload a DNA file** with variants known to have "not provided" in ClinVar
2. **Check analysis results** - should no longer show "not provided" text
3. **Verify multi-condition variants** - should show the first meaningful condition

Example test variants:
- `rs4291`, `rs4296`, `rs4298` in ACE gene
- Any variant with multiple conditions separated by `|`

## Files Modified

- `src/lib/variant-client.ts` - Added filtering functions and clean text generation

## No Database Changes Required

This is a **display-only fix**. The raw ClinVar data in the database remains unchanged, which is good because:
- Preserves data integrity
- Allows for future improvements in data interpretation
- No need to re-import variant data
- No migration scripts needed

## Future Improvements

Consider:
1. **AI Enhancement**: Have the AI model generate better summaries when conditions are unclear
2. **Synonym Mapping**: Map generic terms to more specific categories
3. **Multi-condition Display**: Show all meaningful conditions, not just the first
4. **User Feedback**: Allow users to report unhelpful variant descriptions
