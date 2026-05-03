import { callAI, getActiveAIProvider, AIMessage } from "./ai-provider";

/**
 * Analyze DNA batch using the configured AI provider
 */
export async function analyzeDNABatch(
  batchData: string,
  batchIndex: number,
  totalBatches: number,
  batchMetrics: {
    totalVariants: number;
    clinicallySignificant: number;
    chromosomeDistribution: Record<string, number>;
  }
): Promise<any> {
  const provider = await getActiveAIProvider();

  if (!provider) {
    throw new Error(
      "No AI provider configured. Please configure an AI provider in admin settings or set OPENAI_API_KEY environment variable."
    );
  }

  console.log(
    `[BATCH ${batchIndex + 1}] Using AI provider: ${provider.provider_name} (${provider.model_name})`
  );

  const systemPrompt = `You are a clinical geneticist and DNA analysis expert specializing in comprehensive genetic variant interpretation. Analyze the provided genetic variants with scientific precision based on peer-reviewed research and clinical guidelines.

Batch Context: Processing ${batchMetrics.totalVariants} variants from batch ${batchIndex + 1}/${totalBatches}
Chromosome distribution: ${JSON.stringify(batchMetrics.chromosomeDistribution)}
Clinically significant variants: ${batchMetrics.clinicallySignificant}

CRITICAL: You MUST return a comprehensive JSON object with ALL of these sections, even if some sections are empty:
- health_insights: Disease risks, protective factors, health implications with evidence levels
- fitness_recommendations: Exercise response, muscle fiber composition, recovery optimization  
- nutrition_advice: Nutrient metabolism, food sensitivities, personalized dietary guidance
- drug_response: Pharmacogenomic variants affecting medication efficacy and safety
- reproductive_health: Fertility factors, pregnancy considerations, genetic counseling insights
- exercise_genomics: Athletic performance potential, injury susceptibility, training adaptation
- environmental_sensitivity: Toxin processing capacity, environmental risk factors (REQUIRED)
- longevity_aging: Aging-related variants, longevity factors, healthspan optimization (REQUIRED)
- food_sensitivities: Metabolic responses to lactose, gluten, alcohol, caffeine, and other compounds (REQUIRED)

For each clinically significant rsID, provide detailed analysis with evidence-based recommendations.`;

  const userPrompt = `Analyze these genetic variants and provide comprehensive insights in JSON format:

${batchData}

Return a JSON object with the structure specified in the system prompt.`;

  const messages: AIMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  try {
    const response = await callAI(messages, {
      provider,
      maxTokens: provider.max_tokens,
      temperature: 0.1, // Low temperature for consistent medical analysis
    });

    console.log(
      `[BATCH ${batchIndex + 1}] AI analysis completed using ${response.provider} (${response.model})`
    );

    // Parse the JSON response
    const result = JSON.parse(response.content);
    return result;
  } catch (error) {
    console.error(`[BATCH ${batchIndex + 1}] AI analysis failed:`, error);
    throw error;
  }
}

/**
 * Get a simple AI response for testing
 */
export async function testAIConnection(): Promise<string> {
  const provider = await getActiveAIProvider();

  if (!provider) {
    return "No AI provider configured";
  }

  try {
    const response = await callAI([
      {
        role: "user",
        content: "Say 'AI provider is working correctly' if you can read this.",
      },
    ]);

    return `${provider.provider_name} (${provider.model_name}): ${response.content}`;
  } catch (error: any) {
    return `Error: ${error.message}`;
  }
}
