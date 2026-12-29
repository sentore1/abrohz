"use client";

import { useMemo, useState } from "react";
import {
  getCpicRecommendations,
  getPhenotype,
  calculateActivityScore,
  getExtendedCpicRecommendations,
  type GenotypeCall,
  type CpicRecommendation,
  type ExtendedGenotypeCall,
  type ExtendedCpicRecommendation,
} from "@/lib/cdss/cpic-engine";
import { Badge } from "./ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Minus,
  BookOpen,
  Stethoscope,
  Zap,
  ChevronRight,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────
// Matrix definition
// Drug rows grouped by class; each drug maps to the genes that
// drive its traffic-light colour.
// ─────────────────────────────────────────────────────────────

export interface DrugEntry {
  name:         string;        // display name
  drug:         string;        // matches DRUG_RULES key
  genes:        string[];      // genes that determine colour, in priority order
  brandNames?:  string;
  indication:   string;
  note?:        string;        // e.g. "potent CYP2D6 inhibitor"
  isExtended?:  boolean;       // true for SLC6A4/HTR2A/OPRM1 (ExtendedGenotypeCall path)
}

export interface DrugClass {
  label:   string;
  color:   string;            // Tailwind bg class for class header
  drugs:   DrugEntry[];
}

export const PSYCHIATRIC_DRUG_CLASSES: DrugClass[] = [
  {
    label: "Antidepressants   SSRIs",
    color: "bg-blue-50 text-blue-800 border-blue-200",
    drugs: [
      { name: "Citalopram",    drug: "citalopram",    genes: ["CYP2C19"],           brandNames: "Celexa",         indication: "Depression, anxiety" },
      { name: "Escitalopram",  drug: "escitalopram",  genes: ["CYP2C19"],           brandNames: "Lexapro",        indication: "Depression, GAD" },
      { name: "Sertraline",    drug: "sertraline",    genes: ["CYP2C19"],           brandNames: "Zoloft",         indication: "Depression, OCD, PTSD" },
      { name: "Fluoxetine",    drug: "fluoxetine",    genes: ["CYP2D6"],            brandNames: "Prozac",         indication: "Depression, OCD, bulimia", note: "Potent CYP2D6 inhibitor" },
      { name: "Paroxetine",    drug: "paroxetine",    genes: ["CYP2D6"],            brandNames: "Paxil",          indication: "Depression, anxiety, PTSD", note: "Potent CYP2D6 inhibitor" },
    ],
  },
  {
    label: "Antidepressants   SNRIs",
    color: "bg-violet-50 text-violet-800 border-violet-200",
    drugs: [
      { name: "Venlafaxine",   drug: "venlafaxine",   genes: ["CYP2D6", "CYP2C19"], brandNames: "Effexor",        indication: "Depression, anxiety, neuropathic pain" },
    ],
  },
  {
    label: "Antidepressants   TCAs",
    color: "bg-purple-50 text-purple-800 border-purple-200",
    drugs: [
      { name: "Amitriptyline", drug: "amitriptyline", genes: ["CYP2D6", "CYP2C19"], brandNames: "Elavil",         indication: "Depression, neuropathic pain, migraine prophylaxis" },
      { name: "Nortriptyline", drug: "nortriptyline", genes: ["CYP2D6"],            brandNames: "Pamelor",        indication: "Depression, neuropathic pain" },
      { name: "Clomipramine",  drug: "clomipramine",  genes: ["CYP2D6"],            brandNames: "Anafranil",      indication: "OCD, panic disorder" },
    ],
  },
  {
    label: "Antipsychotics",
    color: "bg-indigo-50 text-indigo-800 border-indigo-200",
    drugs: [
      { name: "Risperidone",   drug: "risperidone",   genes: ["CYP2D6"],            brandNames: "Risperdal",      indication: "Schizophrenia, bipolar, autism" },
      { name: "Haloperidol",   drug: "haloperidol",   genes: ["CYP2D6"],            brandNames: "Haldol",         indication: "Schizophrenia, acute psychosis" },
      { name: "Aripiprazole",  drug: "aripiprazole",  genes: ["CYP2D6"],            brandNames: "Abilify",        indication: "Schizophrenia, bipolar, adjunct depression" },
      { name: "Clozapine",     drug: "clozapine",     genes: ["CYP1A2"],            brandNames: "Clozaril",       indication: "Treatment-resistant schizophrenia" },
    ],
  },
  {
    label: "SSRI Response Prediction   SLC6A4",
    color: "bg-sky-50 text-sky-800 border-sky-200",
    drugs: [
      {
        name: "SSRIs (general)",
        drug: "ssri_general",
        genes: ["SLC6A4"],
        indication: "Predicts response to all SSRIs",
        note: "5-HTTLPR serotonin transporter expression. L/L = best response; S/S = reduced response with higher side-effect risk. Does not change which SSRI to prescribe   informs expected response and monitoring intensity.",
        isExtended: true,
      },
    ],
  },
  {
    label: "Antidepressant Response   HTR2A",
    color: "bg-teal-50 text-teal-800 border-teal-200",
    drugs: [
      {
        name: "Antidepressants (general)",
        drug: "antidepressant_general",
        genes: ["HTR2A"],
        indication: "SSRI and antidepressant response prediction",
        note: "Serotonin 2A receptor expression. rs6311 G allele = reduced receptor expression → poorer response, more metabolic side effects with antipsychotics. rs7997012 A allele = modest better SSRI response (STAR*D trial).",
        isExtended: true,
      },
    ],
  },
  {
    label: "Opioid Sensitivity   OPRM1",
    color: "bg-orange-50 text-orange-800 border-orange-200",
    drugs: [
      {
        name: "Morphine",
        drug: "morphine",
        genes: ["OPRM1"],
        brandNames: "MS Contin",
        indication: "Acute & chronic pain",
        note: "OPRM1 A118G G allele → reduced receptor expression → higher dose requirement.",
        isExtended: true,
      },
      {
        name: "Oxycodone",
        drug: "oxycodone",
        genes: ["OPRM1"],
        brandNames: "OxyContin",
        indication: "Moderate-severe pain",
        isExtended: true,
      },
      {
        name: "Fentanyl",
        drug: "fentanyl",
        genes: ["OPRM1"],
        brandNames: "Duragesic",
        indication: "Severe pain, procedural sedation",
        isExtended: true,
      },
      {
        name: "Naltrexone",
        drug: "naltrexone",
        genes: ["OPRM1"],
        brandNames: "Vivitrol",
        indication: "Alcohol/opioid use disorder",
        note: "G allele → BETTER naltrexone response for AUD/OUD (2–3× higher abstinence rates). Positive pharmacogenomic finding.",
        isExtended: true,
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Traffic-light colour logic
// ─────────────────────────────────────────────────────────────

export type TrafficLight = "green" | "yellow" | "red" | "unknown";

const CLASSIFICATION_TO_LIGHT: Record<CpicRecommendation["classification"], TrafficLight> = {
  normal:         "green",
  caution:        "yellow",
  actionable:     "yellow",
  contraindicated: "red",
};

const DOSE_TO_LIGHT: Record<CpicRecommendation["doseAdjustment"], TrafficLight> = {
  none:        "green",
  monitor:     "yellow",
  decrease:    "yellow",
  increase:    "yellow",
  alternative: "yellow",
  avoid:       "red",
};

function worstLight(a: TrafficLight, b: TrafficLight): TrafficLight {
  const order: TrafficLight[] = ["green", "yellow", "red", "unknown"];
  return order.indexOf(a) >= order.indexOf(b) ? a : b;
}

/**
 * Given all genotype calls and a drug entry, return the worst
 * traffic-light colour across all relevant genes.
 * Handles both standard GenotypeCall (CYP genes) and
 * ExtendedGenotypeCall (SLC6A4, HTR2A, OPRM1).
 */
export function getDrugLight(
  drug:          DrugEntry,
  calls:         GenotypeCall[],
  extendedCalls?: ExtendedGenotypeCall[],
): {
  light:       TrafficLight;
  recs:        Array<CpicRecommendation | ExtendedCpicRecommendation>;
  phenotypes:  Record<string, string>;
} {
  const recs: Array<CpicRecommendation | ExtendedCpicRecommendation> = [];
  const phenotypes: Record<string, string> = {};
  let light: TrafficLight = "unknown";

  for (const gene of drug.genes) {
    // ── Extended path (SLC6A4, HTR2A, OPRM1) ─────────────────
    if (drug.isExtended && extendedCalls) {
      const extCall = extendedCalls.find(c => c.gene === gene);
      if (!extCall) continue;

      phenotypes[gene] = extCall.allele.replace(/_/g, " ");

      // getExtendedCpicRecommendations returns recs for ALL genes/drugs;
      // filter to this gene+drug
      const extRecs = getExtendedCpicRecommendations([extCall]).filter(
        r => r.drug === drug.drug
      );
      recs.push(...extRecs);

      for (const rec of extRecs) {
        const recLight = worstLight(
          CLASSIFICATION_TO_LIGHT[rec.classification] ?? "unknown",
          DOSE_TO_LIGHT[rec.doseAdjustment]           ?? "unknown",
        );
        light = worstLight(light, recLight);
      }

      // Gene present but no matching rule → green (no known issue)
      if (extRecs.length === 0) {
        light = worstLight(light, "green");
      }
      continue;
    }

    // ── Standard path (CYP genes) ─────────────────────────────
    const call = calls.find(c => c.gene === gene);
    if (!call) continue;

    const phenotype = getPhenotype(call);
    phenotypes[gene] = phenotype;

    const geneRecs = getCpicRecommendations(call).filter(r => r.drug === drug.drug);
    recs.push(...geneRecs);

    for (const rec of geneRecs) {
      const recLight = worstLight(
        CLASSIFICATION_TO_LIGHT[rec.classification] ?? "unknown",
        DOSE_TO_LIGHT[rec.doseAdjustment]           ?? "unknown",
      );
      light = worstLight(light, recLight);
    }

    // If we have the gene call but no matching drug rule, treat as green
    if (geneRecs.length === 0 && phenotype !== "unknown") {
      light = worstLight(light, "green");
    }
  }

  return { light, recs, phenotypes };
}

// ─────────────────────────────────────────────────────────────
// Visual pieces
// ─────────────────────────────────────────────────────────────

const LIGHT_CONFIG = {
  green: {
    bg:      "bg-green-100 hover:bg-green-200",
    border:  "border-green-300",
    text:    "text-green-800",
    icon:    <CheckCircle2 className="h-4 w-4 text-green-600" />,
    label:   "Use as normal",
    dot:     "bg-green-500",
  },
  yellow: {
    bg:      "bg-amber-100 hover:bg-amber-200",
    border:  "border-amber-300",
    text:    "text-amber-800",
    icon:    <AlertTriangle className="h-4 w-4 text-amber-500" />,
    label:   "Use with caution",
    dot:     "bg-amber-400",
  },
  red: {
    bg:      "bg-red-100 hover:bg-red-200",
    border:  "border-red-300",
    text:    "text-red-800",
    icon:    <XCircle className="h-4 w-4 text-red-600" />,
    label:   "Avoid / major adjustment",
    dot:     "bg-red-500",
  },
  unknown: {
    bg:      "bg-gray-100 hover:bg-gray-200",
    border:  "border-gray-200",
    text:    "text-gray-500",
    icon:    <Minus className="h-4 w-4 text-gray-400" />,
    label:   "No data",
    dot:     "bg-gray-300",
  },
};

// ─────────────────────────────────────────────────────────────
// Detail modal   shown when user clicks a cell
// ─────────────────────────────────────────────────────────────

interface CellDetail {
  drug:       DrugEntry;
  light:      TrafficLight;
  recs:       Array<CpicRecommendation | ExtendedCpicRecommendation>;
  phenotypes: Record<string, string>;
}

function CellDetailModal({
  detail,
  onClose,
}: {
  detail:  CellDetail | null;
  onClose: () => void;
}) {
  if (!detail) return null;
  const { drug, light, recs, phenotypes } = detail;
  const cfg = LIGHT_CONFIG[light];

  return (
    <Dialog open={!!detail} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className={`flex items-start gap-3 p-3 rounded-lg border mb-1 ${cfg.bg} ${cfg.border}`}>
            {cfg.icon}
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-sm font-semibold text-gray-900">
                {drug.name}
                {drug.brandNames && (
                  <span className="ml-1.5 text-muted-foreground font-normal text-xs">({drug.brandNames})</span>
                )}
              </DialogTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">{drug.indication}</p>
            </div>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.border} ${cfg.text} shrink-0`}>
              {cfg.label}
            </span>
          </div>
          <DialogDescription className="sr-only">
            PGx detail for {drug.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Phenotype summary */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
              <Stethoscope className="h-3.5 w-3.5" /> Your Metabolizer Status
            </h3>
            <div className="flex gap-2 flex-wrap">
              {drug.genes.map(gene => (
                <div key={gene} className="rounded-lg px-3 py-2 bg-gray-50 border flex flex-col gap-0.5">
                  <p className="text-[10px] text-muted-foreground">{gene}</p>
                  <p className="text-xs font-semibold capitalize text-gray-800">
                    {phenotypes[gene]
                      ? phenotypes[gene].replace(/_/g, " ")
                      : "No data"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Recommendations */}
          {recs.length > 0 ? (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500" /> CPIC Recommendations
              </h3>
              <div className="space-y-2">
                {recs.map((rec, i) => (
                  <div key={i} className={`rounded-lg p-3 border ${
                    rec.classification === "contraindicated"
                      ? "bg-red-50 border-red-200"
                      : rec.classification === "actionable"
                      ? "bg-amber-50 border-amber-200"
                      : rec.classification === "caution"
                      ? "bg-yellow-50 border-yellow-200"
                      : "bg-green-50 border-green-200"
                  }`}>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[11px] font-mono font-semibold text-purple-700">{rec.gene}</span>
                      {"diplotype" in rec && <span className="text-[11px] text-muted-foreground">{rec.diplotype}</span>}
                      {"allele" in rec && <span className="text-[11px] text-muted-foreground font-mono">{rec.allele}</span>}
                      <span className="text-[11px] bg-white px-1.5 py-0.5 rounded border capitalize">
                        {rec.phenotype.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-gray-800 leading-relaxed">{rec.recommendation}</p>
                    {rec.doseAdjustment !== "none" && (
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <Zap className="h-3 w-3 text-amber-500 shrink-0" />
                        <span className="text-[11px] font-semibold text-amber-800 capitalize">
                          Action: {rec.doseAdjustment.replace(/_/g, " ")}
                        </span>
                      </div>
                    )}
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        Evidence {rec.evidenceLevel}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">{rec.guidelineRef}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <div className="rounded-lg p-3 bg-gray-50 border">
              <p className="text-xs text-muted-foreground">
                No PGx data for {drug.name} in your analysis   either this gene was not covered in your
                DNA file, or no actionable variant was found (normal metabolizer assumed).
              </p>
            </div>
          )}

          {/* Note */}
          {drug.note && (
            <div className="rounded-lg p-3 bg-blue-50 border border-blue-100 flex items-start gap-2">
              <Info className="h-3.5 w-3.5 text-blue-500 mt-0.5 shrink-0" />
              <p className="text-xs text-blue-800 leading-relaxed">{drug.note}</p>
            </div>
          )}

          <p className="text-[10px] text-muted-foreground leading-relaxed border-t pt-3">
            Traffic-light colours are derived from CPIC classification and dose-adjustment fields.
            Green = no adjustment needed. Yellow = dose adjustment or monitoring required.
            Red = contraindicated or major adjustment. This is decision-support only   confirm
            with a prescriber before changing any psychiatric medication.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────
// Matrix cell
// ─────────────────────────────────────────────────────────────

function MatrixCell({
  drug,
  calls,
  extendedCalls,
  onClick,
}: {
  drug:          DrugEntry;
  calls:         GenotypeCall[];
  extendedCalls: ExtendedGenotypeCall[];
  onClick:       (detail: CellDetail) => void;
}) {
  const { light, recs, phenotypes } = useMemo(
    () => getDrugLight(drug, calls, extendedCalls),
    [drug, calls, extendedCalls],
  );
  const cfg = LIGHT_CONFIG[light];

  return (
    <button
      onClick={() => onClick({ drug, light, recs, phenotypes })}
      title={`${drug.name}   ${cfg.label}`}
      className={`w-full rounded-lg border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${cfg.bg} ${cfg.border}`}
    >
      {/* Dot + name */}
      <div className="flex items-start gap-1.5">
        <span className={`mt-1 h-2 w-2 rounded-full shrink-0 ${cfg.dot}`} />
        <div className="min-w-0">
          <p className={`text-xs font-semibold leading-tight truncate ${cfg.text}`}>
            {drug.name}
          </p>
          {drug.brandNames && (
            <p className="text-[10px] text-muted-foreground truncate">{drug.brandNames}</p>
          )}
        </div>
      </div>
      {/* Driving genes */}
      <div className="mt-1.5 flex flex-wrap gap-1">
        {drug.genes.map(g => (
          <span key={g} className="text-[9px] font-mono px-1 py-0.5 rounded bg-white/70 border border-current/20 text-gray-500">
            {g}
          </span>
        ))}
      </div>
      {/* Detail hint */}
      <div className="mt-1 flex items-center justify-end">
        <ChevronRight className="h-3 w-3 text-current opacity-40" />
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Legend
// ─────────────────────────────────────────────────────────────

function Legend() {
  return (
    <div className="flex items-center gap-4 flex-wrap">
      {(["green", "yellow", "red", "unknown"] as TrafficLight[]).map(l => {
        const cfg = LIGHT_CONFIG[l];
        return (
          <div key={l} className="flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded-full ${cfg.dot}`} />
            <span className="text-[11px] text-gray-600">{cfg.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Summary bar   counts per colour
// ─────────────────────────────────────────────────────────────

function SummaryBar({
  calls,
  extendedCalls,
}: {
  calls:         GenotypeCall[];
  extendedCalls: ExtendedGenotypeCall[];
}) {
  const counts = useMemo(() => {
    const c = { green: 0, yellow: 0, red: 0, unknown: 0 };
    for (const cls of PSYCHIATRIC_DRUG_CLASSES) {
      for (const drug of cls.drugs) {
        const { light } = getDrugLight(drug, calls, extendedCalls);
        c[light]++;
      }
    }
    return c;
  }, [calls, extendedCalls]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {(["green", "yellow", "red"] as TrafficLight[]).map(l => {
        const cfg = LIGHT_CONFIG[l];
        if (!counts[l]) return null;
        return (
          <div key={l} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${cfg.bg} ${cfg.border} ${cfg.text}`}>
            {cfg.icon}
            <span>{counts[l]} {cfg.label.split(" ")[0].toLowerCase()}</span>
          </div>
        );
      })}
      {counts.unknown > 0 && (
        <span className="text-[11px] text-muted-foreground">{counts.unknown} without data</span>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main exported component
// ─────────────────────────────────────────────────────────────

export default function PsychiatricPgxMatrix({
  genotypeCalls,
  extendedCalls = [],
}: {
  genotypeCalls:  GenotypeCall[];
  extendedCalls?: ExtendedGenotypeCall[];
}) {
  const [detail, setDetail] = useState<CellDetail | null>(null);

  const hasAnyData =
    genotypeCalls.some(c => ["CYP2D6", "CYP2C19", "CYP1A2"].includes(c.gene)) ||
    extendedCalls.some(c => ["SLC6A4", "HTR2A", "OPRM1"].includes(c.gene));

  return (
    <>
      <CellDetailModal detail={detail} onClose={() => setDetail(null)} />

      <div className="space-y-5">
        {/* Summary bar */}
        {hasAnyData && (
          <SummaryBar calls={genotypeCalls} extendedCalls={extendedCalls} />
        )}

        {/* No data notice */}
        {!hasAnyData && (
          <div className="rounded-lg p-4 bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-900">
                No PGx gene data in this analysis
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                All cells are shown as &ldquo;no data&rdquo;. Upload a DNA file that covers
                CYP2D6, CYP2C19, CYP1A2, SLC6A4, HTR2A, or OPRM1 to unlock personalised
                colour-coding.
              </p>
            </div>
          </div>
        )}

        {/* Matrix   one section per drug class */}
        {PSYCHIATRIC_DRUG_CLASSES.map(cls => (
          <div key={cls.label}>
            {/* Class header */}
            <div className={`rounded-t-lg border px-3 py-1.5 text-[11px] font-semibold ${cls.color}`}>
              {cls.label}
            </div>
            {/* Drug grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 p-3 border border-t-0 rounded-b-lg bg-white">
              {cls.drugs.map(drug => (
                <MatrixCell
                  key={`${drug.drug}-${drug.genes.join('-')}`}
                  drug={drug}
                  calls={genotypeCalls}
                  extendedCalls={extendedCalls}
                  onClick={setDetail}
                />
              ))}
            </div>
          </div>
        ))}

        {/* Legend */}
        <div className="pt-1 border-t">
          <Legend />
        </div>
      </div>
    </>
  );
}
