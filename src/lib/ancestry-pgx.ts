/**
 * Ancestry-Aware PGx Interpretation
 *
 * Many pharmacogenomic variants have vastly different frequencies
 * and clinical significance depending on the user's ancestry.
 *
 * Example: CYP2B6*6 is in 15% of Europeans but 30-40% of Africans.
 *          G6PD deficiency affects 25% of African males vs 0.1% of Northern Europeans.
 *          NUDT15*3 is in 10-20% of East Asians but very rare in Europeans.
 *
 * This module provides ancestry-stratified context for PGx findings.
 */

import type { GeneCard } from './cdss/pgx-report-generator';

// ─────────────────────────────────────────────────────────────
// Ancestry population types
// ─────────────────────────────────────────────────────────────

export type AncestryGroup =
  | 'sub_saharan_african'
  | 'east_asian'
  | 'south_asian'
  | 'european'
  | 'latin_american'
  | 'middle_eastern'
  | 'ashkenazi_jewish'
  | 'southeast_asian'
  | 'mixed'
  | 'unknown';

export interface AncestryPgxContext {
  gene:            string;
  ancestry:        AncestryGroup;
  prevalence:      string;         // e.g. "30-40% of West African males"
  clinicalNote:    string;         // ancestry-specific clinical note
  extraContext:    string;         // why this matters for this population
  priority:        'high' | 'medium' | 'low';
}

// ─────────────────────────────────────────────────────────────
// Ancestry-stratified prevalence and context
// ─────────────────────────────────────────────────────────────

const ANCESTRY_CONTEXTS: AncestryPgxContext[] = [

  // ── G6PD ─────────────────────────────────────────────────
  {
    gene:         'G6PD',
    ancestry:     'sub_saharan_african',
    prevalence:   '10-25% of males (X-linked); 1-5% of females homozygous deficient',
    clinicalNote: 'G6PD A- variant is by far the most common form of G6PD deficiency in Africa. Commonly affects antimalarial treatment choices (primaquine, dapsone). Critical for rasburicase prescribing.',
    extraContext: 'G6PD deficiency persists in Africa due to protection against malaria (heterozygous advantage). This is the most clinically important PGx test in African populations.',
    priority:     'high',
  },
  {
    gene:         'G6PD',
    ancestry:     'middle_eastern',
    prevalence:   '5-15% of males',
    clinicalNote: 'G6PD Mediterranean is the most common severe form. Associated with severe hemolytic episodes with favism (fava beans), infections, and oxidant drugs.',
    extraContext: 'Mediterranean variant has lower residual enzyme activity than A- variant   acute episodes can be more severe.',
    priority:     'high',
  },
  {
    gene:         'G6PD',
    ancestry:     'east_asian',
    prevalence:   '2-7% of males in China, 1-5% in Japan',
    clinicalNote: 'G6PD Canton is most common in Chinese populations. Can cause severe hemolysis.',
    extraContext: 'Chinese, Thai, and Vietnamese patients should be routinely screened before primaquine-based malaria treatment.',
    priority:     'medium',
  },
  {
    gene:         'G6PD',
    ancestry:     'european',
    prevalence:   '<0.5% in Northern Europeans; 2-5% in Mediterranean Europeans',
    clinicalNote: 'G6PD deficiency is uncommon in Northern European ancestry. Finding suggests recent African or Mediterranean admixture or de novo variant.',
    extraContext: 'Still clinically important when found   same drug avoidance recommendations apply regardless of ancestry.',
    priority:     'low',
  },

  // ── CYP2B6 (efavirenz) ──────────────────────────────────
  {
    gene:         'CYP2B6',
    ancestry:     'sub_saharan_african',
    prevalence:   'CYP2B6*6: 30-40% of West Africans; CYP2B6*18: 15-20% (African-specific)',
    clinicalNote: 'African patients have the highest burden of CYP2B6-related efavirenz toxicity globally. Up to 40% of HIV+ Africans on efavirenz experience CNS side effects due to CYP2B6*6 or *18. WHO now recommends dolutegravir first-line partly for this reason.',
    extraContext: 'If this patient is on efavirenz-based ART, CNS toxicity is likely. Switch to dolutegravir (50 mg once daily) is strongly recommended and now covered by most national programs.',
    priority:     'high',
  },
  {
    gene:         'CYP2B6',
    ancestry:     'european',
    prevalence:   'CYP2B6*6: 20-25% of Europeans',
    clinicalNote: 'CYP2B6*6 is also common in Europeans   efavirenz CNS toxicity risk applies. Consider dolutegravir-based regimen.',
    extraContext: '',
    priority:     'medium',
  },

  // ── NUDT15 (thiopurines in Asians) ──────────────────────
  {
    gene:         'NUDT15',
    ancestry:     'east_asian',
    prevalence:   'NUDT15*3: 10-20% of East Asians (Chinese, Japanese, Korean)',
    clinicalNote: 'NUDT15 deficiency is the primary cause of thiopurine toxicity in East Asian patients   it is missed by TPMT testing alone. All East Asian patients starting azathioprine or mercaptopurine should be screened for NUDT15 AND TPMT.',
    extraContext: 'The NUDT15*3 allele causes the most severe thiopurine toxicity seen in pediatric leukemia treatment in East Asia. Standard Western doses are fatal in homozygous carriers.',
    priority:     'high',
  },
  {
    gene:         'NUDT15',
    ancestry:     'south_asian',
    prevalence:   'NUDT15*3: 2-5% of South Asians',
    clinicalNote: 'Lower prevalence than East Asians but still clinically significant. Screen before thiopurine therapy.',
    extraContext: '',
    priority:     'medium',
  },
  {
    gene:         'NUDT15',
    ancestry:     'european',
    prevalence:   '<1% of Europeans',
    clinicalNote: 'NUDT15 deficiency is rare in Europeans. In Europeans, TPMT testing is the primary PGx screen for thiopurines. Finding NUDT15 variant suggests recent Asian admixture.',
    extraContext: '',
    priority:     'low',
  },

  // ── NAT2 (isoniazid/TB) ─────────────────────────────────
  {
    gene:         'NAT2',
    ancestry:     'sub_saharan_african',
    prevalence:   'Slow acetylator: 50-60% of East Africans; NAT2*14 allele is African-specific',
    clinicalNote: 'Slow NAT2 acetylation is very common in Africa. All TB patients in sub-Saharan Africa should receive pyridoxine (vitamin B6) co-prescription with isoniazid as standard protocol. Peripheral neuropathy occurs in 10-20% of slow acetylators without B6.',
    extraContext: 'TB and HIV co-infection is common in Africa. Efavirenz (CYP2B6) and isoniazid (NAT2) toxicity together can be catastrophic. Screen for both before starting TB+HIV treatment.',
    priority:     'high',
  },
  {
    gene:         'NAT2',
    ancestry:     'european',
    prevalence:   'Slow acetylator: 50-60% of Europeans; NAT2*5 is the most common slow allele',
    clinicalNote: 'Slow acetylation is equally common in Europeans. Important context for hydralazine (lupus risk), procainamide, and sulfonamide antibiotics in addition to isoniazid.',
    extraContext: '',
    priority:     'medium',
  },

  // ── HLA-B*57:01 (abacavir) ──────────────────────────────
  {
    gene:         'HLA-B',
    ancestry:     'european',
    prevalence:   'HLA-B*57:01: 5-8% of Europeans',
    clinicalNote: 'Most clinically tested HLA allele globally. The PREDICT-1 trial (European patients) demonstrated 100% negative predictive value of prospective HLA-B*57:01 screening for abacavir HSR. FDA requires testing before prescribing abacavir.',
    extraContext: 'Screening is standard of care before ANY abacavir prescription globally. This is the best-validated PGx test in clinical medicine.',
    priority:     'high',
  },
  {
    gene:         'HLA-B',
    ancestry:     'sub_saharan_african',
    prevalence:   'HLA-B*57:01: 3-5% of Africans; HLA-B*57:03 (African) also causes HSR but different assays needed',
    clinicalNote: 'HLA-B*57:01 prevalence is lower in Africans, but HLA-B*57:03 also causes abacavir HSR. Standard HLA-B*57:01 assays may miss *57:03 in African patients.',
    extraContext: 'Important clinical caveat: a negative HLA-B*57:01 test in an African patient does not fully exclude abacavir HSR risk. Consider this when African patients report symptoms consistent with HSR.',
    priority:     'high',
  },

  // ── HLA-B*15:02 (carbamazepine) ─────────────────────────
  {
    gene:         'HLA-B',
    ancestry:     'east_asian',
    prevalence:   'HLA-B*15:02: 8-12% of Han Chinese; 6-8% of Thai and Malaysian; 2-4% of Korean',
    clinicalNote: 'FDA recommends screening for HLA-B*15:02 in ALL patients of Asian ancestry before carbamazepine. The original studies showing this association were done in Han Chinese patients   the association is specific to Asian populations.',
    extraContext: 'If this patient is East Asian and needs anticonvulsant treatment, avoid carbamazepine and oxcarbazepine. Use levetiracetam, valproate, or lamotrigine.',
    priority:     'high',
  },
  {
    gene:         'HLA-B',
    ancestry:     'european',
    prevalence:   'HLA-B*15:02: <0.1% of Northern Europeans',
    clinicalNote: 'HLA-B*15:02 is extremely rare in Europeans. For carbamazepine SJS/TEN risk in European patients, HLA-A*31:01 and HLA-B*31:01 are more relevant.',
    extraContext: '',
    priority:     'low',
  },

  // ── F5 Factor V Leiden ───────────────────────────────────
  {
    gene:         'F5',
    ancestry:     'european',
    prevalence:   'Factor V Leiden heterozygous: 5-8% of Europeans; rare in African/Asian',
    clinicalNote: 'Factor V Leiden is almost exclusively a European variant. It is essentially absent in sub-Saharan African and East Asian populations. Finding this variant in a non-European patient suggests European admixture.',
    extraContext: 'The clinical recommendations (avoid estrogen-containing OCP, screen family members) apply regardless of ancestry when the variant is found.',
    priority:     'high',
  },
  {
    gene:         'F5',
    ancestry:     'sub_saharan_african',
    prevalence:   'Factor V Leiden: extremely rare (<0.1%)',
    clinicalNote: 'This finding is unusual in an African patient. The variant almost certainly arose through European admixture. Standard Factor V Leiden recommendations apply.',
    extraContext: '',
    priority:     'medium',
  },

  // ── CYP2C19 ─────────────────────────────────────────────
  {
    gene:         'CYP2C19',
    ancestry:     'east_asian',
    prevalence:   'CYP2C19*2 poor metabolizer: 15-20% of East Asians (3-4x higher than Europeans)',
    clinicalNote: 'Poor CYP2C19 metabolism is significantly more common in East Asian patients. Clopidogrel failure rate after ACS/PCI is notably higher in Asian populations without PGx-guided therapy. CYP2C19*17 (ultrarapid) is less common in Asians than Europeans.',
    extraContext: 'Prescribers in East Asian countries should routinely test CYP2C19 before prescribing clopidogrel for ACS. Prasugrel or ticagrelor are preferred when CYP2C19 poor metabolizer is detected.',
    priority:     'high',
  },
  {
    gene:         'CYP2C19',
    ancestry:     'european',
    prevalence:   'CYP2C19*2 poor metabolizer: 2-5% of Europeans; CYP2C19*17 ultrarapid: 15-30%',
    clinicalNote: 'CYP2C19*17 (ultrarapid) is relatively common in Europeans   may cause increased clopidogrel activation and potentially higher bleeding risk. Poor metabolizer is less common than in Asians.',
    extraContext: '',
    priority:     'medium',
  },

  // ── SLCO1B1 (statins) ────────────────────────────────────
  {
    gene:         'SLCO1B1',
    ancestry:     'european',
    prevalence:   'SLCO1B1*5 C521T: 15-20% heterozygous; 2-3% homozygous',
    clinicalNote: 'Statin-induced myopathy risk is well-established for SLCO1B1*5 carriers, particularly with simvastatin. This was identified in the SEARCH trial (European patients) and is highest with high-dose simvastatin (80 mg).',
    extraContext: '',
    priority:     'medium',
  },
];

// ─────────────────────────────────────────────────────────────
// Main function
// ─────────────────────────────────────────────────────────────

/**
 * Add ancestry-specific context to PGx gene cards.
 */
export function addAncestryContext(
  cards:    GeneCard[],
  ancestry: AncestryGroup,
): Array<GeneCard & { ancestryContext?: AncestryPgxContext }> {
  return cards.map(card => {
    const ctx = ANCESTRY_CONTEXTS.find(
      c => c.gene === card.gene && (c.ancestry === ancestry || c.ancestry === 'mixed')
    );

    if (!ctx) return card;

    // Upgrade priority status if ancestry makes this more relevant
    const enrichedCard = { ...card, ancestryContext: ctx };
    if (ctx.priority === 'high' && card.reportStatus === 'normal') {
      enrichedCard.reportStatus = 'actionable' as any;
    }

    // Append ancestry note to clinical note
    if (ctx.clinicalNote) {
      enrichedCard.clinicalNote = [card.clinicalNote, `[${ancestry.replace(/_/g,' ')} context]: ${ctx.clinicalNote}`]
        .filter(Boolean).join(' ');
    }

    return enrichedCard;
  });
}

/**
 * Get high-priority PGx genes to screen for a given ancestry.
 */
export function getPriorityGenesForAncestry(ancestry: AncestryGroup): string[] {
  return ANCESTRY_CONTEXTS
    .filter(c => c.ancestry === ancestry && c.priority === 'high')
    .map(c => c.gene);
}

/**
 * Get ancestry-specific clinical note for a gene finding.
 */
export function getAncestryNote(gene: string, ancestry: AncestryGroup): string | null {
  const ctx = ANCESTRY_CONTEXTS.find(c => c.gene === gene && c.ancestry === ancestry);
  return ctx ? `${ctx.clinicalNote}${ctx.extraContext ? ' ' + ctx.extraContext : ''}` : null;
}
