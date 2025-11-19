// Feature access control based on subscription plan

export const FEATURE_ACCESS = {
  Basic: [
    'dna_upload',
    'dashboard',
    'dna_results',
    'genetic_map',
    'settings',
    'drug_response',
    'reproductive_health',
    'exercise_genomics',
    'environmental_sensitivity',
    'longevity_aging',
    'food_sensitivities'
  ],
  Premium: [
    'dna_upload',
    'dashboard',
    'dna_results',
    'genetic_map',
    'analytics',
    'playground',
    'settings',
    'fitness_recommendations',
    'nutrition_advice',
    'drug_response',
    'reproductive_health',
    'exercise_genomics',
    'environmental_sensitivity',
    'longevity_aging',
    'food_sensitivities',
    'ancestry_full',
    'pdf_download'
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
    'community_access'
  ]
} as const;

export type PlanName = keyof typeof FEATURE_ACCESS;
export type FeatureName = typeof FEATURE_ACCESS[PlanName][number];

/**
 * Check if a user has access to a specific feature based on their plan
 */
export function hasFeatureAccess(planName: string | undefined, feature: FeatureName): boolean {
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
