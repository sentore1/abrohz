import dotenv from 'dotenv';
dotenv.config();

// ---------------------------------------------------------------
// Groq AI Integration for novel variant analysis
// Only called for variants NOT found in the local database
// Uses compressed batch prompts to minimize token cost
// ---------------------------------------------------------------

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Model selection — use cheap/fast for bulk, better for high-risk
const MODELS = {
  fast:    'llama-3.1-8b-instant',    // $0.05/1M tokens — bulk analysis
  quality: 'llama-3.3-70b-versatile', // $0.59/1M tokens — high-risk variants
};

export interface NovelVariantInput {
  rsid:       string;
  chromosome: string;
  position:   number;
  genotype:   string;
  ref_allele?: string;
  alt_allele?: string;
}

export interface VariantAnalysis {
  rsid:                  string;
  gene?:                 string;
  risk_level:            'high' | 'medium' | 'low' | 'unknown';
  clinical_significance: string;
  health_impact:         string;
  categories:            string[];
  drug_response?:        string;
  confidence:            'high' | 'medium' | 'low';
  source:                'groq_ai';
  model:                 string;
  tokens_used?:          number;
}

// ---------------------------------------------------------------
// Analyze a batch of novel variants with Groq
// Uses compressed prompt format to minimize tokens
// ---------------------------------------------------------------
export async function analyzeNovelVariants(
  variants: NovelVariantInput[],
  useQualityModel: boolean = false
): Promise<VariantAnalysis[]> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  if (variants.length === 0) return [];

  const model = useQualityModel ? MODELS.quality : MODELS.fast;

  // Compressed prompt — minimal tokens, maximum information
  const variantLines = variants
    .map(v => `${v.rsid}|${v.chromosome}|${v.position}|${v.genotype}`)
    .join('\n');

  const prompt = `Analyze DNA variants and return JSON array. For each variant, research its clinical significance, associated gene, and health implications.

Return format:
{"variants": [
  {"rsid":"rs123","gene":"GENE_NAME","risk_level":"low|medium|high|unknown","clinical_significance":"benign|pathogenic|uncertain|not_found","health_impact":"brief description","categories":["category1"],"drug_response":"if applicable","confidence":"low|medium|high"}
]}

If a variant is not documented in scientific literature, use: "clinical_significance":"not_found", "health_impact":"No documented clinical significance in literature"

Variants (rsid|chromosome|position|genotype):
${variantLines}

Return valid JSON only, no markdown or explanations.`;

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature:  0.1,    // low = consistent JSON output
        max_tokens:   4000,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq API error ${response.status}: ${err}`);
    }

    const data = await response.json() as any;
    const content     = data.choices?.[0]?.message?.content || '{}';
    const tokensUsed  = data.usage?.total_tokens || 0;

    // Parse response — Groq returns JSON object, we need the array
    let parsed: any;
    try {
      parsed = JSON.parse(content);
    } catch {
      console.error('Failed to parse Groq response:', content.substring(0, 200));
      return [];
    }

    console.log('[Groq] Raw response:', JSON.stringify(parsed).substring(0, 500));

    // Handle both array and object with array inside
    const items: any[] = Array.isArray(parsed)
      ? parsed
      : parsed.variants || parsed.results || Object.values(parsed);
    
    console.log(`[Groq] Extracted ${items.length} items from response`);

    const results: VariantAnalysis[] = items.map((item: any) => {
      const clinical_sig = item.clinical_significance || 'Not determined';
      const health_impact = item.health_impact || 'No significant impact identified';
      
      // Handle variants not found in literature
      const isUnknown = clinical_sig === 'unknown' || clinical_sig === 'not_found' || 
                        (clinical_sig === 'Not determined' && health_impact === 'unknown');
      
      return {
        rsid:                  item.rsid         || '',
        gene:                  item.gene         || undefined,
        risk_level:            item.risk_level   || 'unknown',
        clinical_significance: isUnknown ? 'No data available' : clinical_sig,
        health_impact:         isUnknown ? 'This variant is not documented in current scientific literature' : health_impact,
        categories:            Array.isArray(item.categories) ? item.categories : [],
        drug_response:         item.drug_response || undefined,
        confidence:            item.confidence   || 'low',
        source:                'groq_ai',
        model,
        tokens_used:           Math.round(tokensUsed / variants.length),
      };
    });

    // Create a map of returned results by rsid
    const resultMap = new Map(results.map(r => [r.rsid.toLowerCase(), r]));
    
    // Ensure all input variants have a result
    const completeResults: VariantAnalysis[] = variants.map(v => {
      const existing = resultMap.get(v.rsid.toLowerCase());
      if (existing) return existing;
      
      // If Groq didn't return this variant, create a fallback
      console.warn(`[Groq] Missing result for ${v.rsid}, using fallback`);
      return {
        rsid:                  v.rsid,
        risk_level:            'unknown' as const,
        clinical_significance: 'Analysis unavailable',
        health_impact:         'AI analysis did not return data for this variant',
        categories:            [],
        confidence:            'low' as const,
        source:                'groq_ai' as const,
        model,
      };
    });

    console.log(
      `[Groq] Analyzed ${variants.length} novel variants` +
      ` using ${model} (${tokensUsed} tokens)`
    );

    return completeResults;

  } catch (err: any) {
    console.error('[Groq] Analysis failed:', err.message);
    // Return safe fallback for each variant — never crash the pipeline
    return variants.map(v => ({
      rsid:                  v.rsid,
      risk_level:            'unknown' as const,
      clinical_significance: 'Analysis unavailable',
      health_impact:         'Could not analyze this variant at this time',
      categories:            [],
      confidence:            'low' as const,
      source:                'groq_ai' as const,
      model,
    }));
  }
}

// ---------------------------------------------------------------
// Smart batch processing with rate limit handling
// Splits large lists into safe batch sizes for Groq free tier
// ---------------------------------------------------------------
export async function analyzeNovelVariantsBatched(
  variants: NovelVariantInput[],
  options: {
    batchSize?:        number;  // variants per API call
    delayMs?:          number;  // delay between batches
    highRiskRsids?:    Set<string>; // these get quality model
  } = {}
): Promise<Map<string, VariantAnalysis>> {
  const {
    batchSize     = 50,
    delayMs       = 1000,
    highRiskRsids = new Set(),
  } = options;

  const results = new Map<string, VariantAnalysis>();

  if (variants.length === 0) return results;

  // Split into high-risk and normal batches
  const highRisk = variants.filter(v => highRiskRsids.has(v.rsid));
  const normal   = variants.filter(v => !highRiskRsids.has(v.rsid));

  console.log(
    `[Groq] Processing ${variants.length} novel variants` +
    ` (${highRisk.length} high-risk, ${normal.length} normal)`
  );

  // Process high-risk with quality model
  for (let i = 0; i < highRisk.length; i += batchSize) {
    const batch    = highRisk.slice(i, i + batchSize);
    const analyzed = await analyzeNovelVariants(batch, true);
    analyzed.forEach(a => results.set(a.rsid, a));
    if (i + batchSize < highRisk.length) {
      await sleep(delayMs);
    }
  }

  // Process normal with fast model
  for (let i = 0; i < normal.length; i += batchSize) {
    const batch    = normal.slice(i, i + batchSize);
    const analyzed = await analyzeNovelVariants(batch, false);
    analyzed.forEach(a => results.set(a.rsid, a));
    if (i + batchSize < normal.length) {
      await sleep(delayMs);
    }
  }

  return results;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
