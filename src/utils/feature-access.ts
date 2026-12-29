// Feature access control based on subscription plan

export const FEATURE_ACCESS = {
  Basic: [
    'dna_upload',
    'dashboard',
    'dna_results',
    'genetic_map',
    'settings',
    'health_insights',
    // RNA: Basic can upload but limited analysis
    'rna_upload',
    'rna_expression_basic',
    // CDSS: Basic gets basic drug info (no safety alerts, no therapy matching)
    'cdss_basic',
  ],
  Premium: [
    'dna_upload',
    'dashboard',
    'dna_results',
    'genetic_map',
    'analytics',
    'playground',
    'settings',
    'health_insights',
    'fitness_recommendations',
    'nutrition_advice',
    'drug_response',
    'reproductive_health',
    'exercise_genomics',
    'environmental_sensitivity',
    'longevity_aging',
    'food_sensitivities',
    'ancestry_full',
    'pdf_download',
    // RNA: Premium gets full analysis + correlation + PDF
    'rna_upload',
    'rna_full_analysis',
    'rna_dna_correlation',
    'rna_pathway_analysis',
    'rna_pdf_export',
    // CDSS: Premium gets full drug safety alerts + CPIC dose recommendations
    'cdss_basic',
    'cdss_full',
    'cdss_drug_safety',
    'cdss_dose_recommendations',
    // Therapy: Premium gets FDA-approved therapy matching
    'therapy_matching',
    'biomarker_scoring',
  ],
  Enterprise: [
    'dna_upload',
    'dashboard',
    'dna_results',
    'genetic_map',
    'analytics',
    'playground',
    'settings',
    'experiments',
    'comparison',
    'templates',
    'health_insights',
    'fitness_recommendations',
    'nutrition_advice',
    'drug_response',
    'reproductive_health',
    'exercise_genomics',
    'environmental_sensitivity',
    'longevity_aging',
    'food_sensitivities',
    'ancestry_full',
    'pdf_download',
    'community_access',
    // RNA: Enterprise gets everything + timeline + comparison
    'rna_upload',
    'rna_full_analysis',
    'rna_dna_correlation',
    'rna_pathway_analysis',
    'rna_pdf_export',
    'rna_timeline',
    'rna_comparison',
    // CDSS: Enterprise gets everything + OncoKB live enrichment + clinical reports
    'cdss_basic',
    'cdss_full',
    'cdss_drug_safety',
    'cdss_dose_recommendations',
    'cdss_oncokb_enrichment',
    'cdss_clinical_report',
    // Therapy: Enterprise gets full OncoKB + FHIR export + provider sharing
    'therapy_matching',
    'therapy_oncokb',
    'therapy_clinical_trials',
    'biomarker_scoring',
    'fhir_export',
    'hl7_export',
    'provider_sharing',
    'audit_log',
  ],
} as const;

export type PlanName = keyof typeof FEATURE_ACCESS;
export type FeatureName = typeof FEATURE_ACCESS[PlanName][number];

/** Email of the superadmin   gets full access regardless of subscription */
export const SUPERADMIN_EMAIL = "abdousentore@gmail.com";

/**
 * Check if a user has access to a specific feature based on their plan.
 * Superadmin always returns true.
 */
export function hasFeatureAccess(
  planName: string | undefined,
  feature: FeatureName,
  userEmail?: string,
): boolean {
  // Superadmin bypasses all plan checks
  if (userEmail && userEmail.toLowerCase() === SUPERADMIN_EMAIL.toLowerCase()) {
    return true;
  }

  if (!planName) return false;
  const plan = planName as PlanName;
  const features = FEATURE_ACCESS[plan];
  if (!features) return false;
  return (features as readonly string[]).includes(feature);
}

/**
 * Get all features available for a plan
 */
export function getPlanFeatures(planName: string | undefined): readonly FeatureName[] {
  if (!planName) return [];
  const plan = planName as PlanName;
  return FEATURE_ACCESS[plan] || [];
}
