"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Pill,
  FileText,
  Shield,
  AlertTriangle,
  Activity,
  Target,
  Stethoscope,
  Info,
  HeartPulse,
  FlaskConical,
  Dna,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Users,
  Beaker,
  X,
  Download,
  Atom,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { FeatureGate } from "@/components/feature-gate";
import CdssAlerts from "@/components/cdss-alerts";
import TherapyMatches from "@/components/therapy-matches";
import MedicationDdiPanel from "@/components/medication-ddi-panel";
import AncestryContext from "@/components/ancestry-context";
import AnimatedSpinner from "@/components/animated-spinner";
import WarfarinDosing from "@/components/warfarin-dosing";
import DrugSearch, { type UserGeneResult } from "@/components/drug-search";
import PgxPharmacistCard, { type PharmacistCardGene } from "@/components/pgx-pharmacist-card";
import PgxFhirExport from "@/components/pgx-fhir-export";
import MolecularViewer from "@/components/molecular-viewer";
import { GENES_WITH_STRUCTURES } from "@/data/pgx-structures";
import { Brain } from "lucide-react";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface DrugVariant {
  rsId: string;
  genotype: string;
  insight: string;
}

interface GeneCard {
  gene:            string;
  geneName:        string;
  diplotype:       string;
  phenotype:       string;
  activityScore:   number | null;
  reportStatus:    "critical" | "actionable" | "normal" | "unknown";
  actionLevel:     "contraindicated" | "major" | "minor" | "normal" | "informational";
  safeToUse:       string[];
  useWithCaution:  string[];
  avoid:           string[];
  alternatives:    string[];
  headline:        string;
  clinicalNote:    string;
  recommendations: string[];
  evidenceLevel:   string;
  guidelineRef:    string;
  population:      string;
  callConfidence?: "high" | "reduced";
  qcFlags?:        string[];
}

// ─────────────────────────────────────────────────────────────
// Gene card drawer
// ─────────────────────────────────────────────────────────────

const ACTION_CONFIG: Record<
  string,
  { bg: string; border: string; badgeColor: string; label: string }
> = {
  contraindicated: {
    bg: "bg-red-50",
    border: "border-red-300",
    badgeColor: "bg-red-100 text-red-800 border-red-300",
    label: "Contraindicated",
  },
  major: {
    bg: "bg-orange-50",
    border: "border-orange-200",
    badgeColor: "bg-orange-100 text-orange-800 border-orange-300",
    label: "Major Adjustment",
  },
  minor: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
    label: "Minor Adjustment",
  },
  normal: {
    bg: "bg-green-50",
    border: "border-green-200",
    badgeColor: "bg-green-100 text-green-800 border-green-300",
    label: "No Adjustment Needed",
  },
  informational: {
    bg: "bg-gray-50",
    border: "border-gray-200",
    badgeColor: "bg-gray-100 text-gray-700 border-gray-300",
    label: "Informational",
  },
};

function GeneCardDrawer({
  card,
  onClose,
}: {
  card: GeneCard | null;
  onClose: () => void;
}) {
  if (!card) return null;
  const cfg = ACTION_CONFIG[card.actionLevel] || ACTION_CONFIG.informational;

  return (
    <Sheet open={!!card} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg overflow-y-auto flex flex-col gap-0 p-0"
      >
        {/* Header */}
        <div className={`px-5 pt-5 pb-4 border-b ${cfg.bg} ${cfg.border}`}>
          <SheetHeader className="mb-0">
            <SheetTitle className="flex items-center gap-2 text-base">
              <span className="font-mono text-purple-700">{card.gene}</span>
              <span className="text-muted-foreground text-sm font-normal">·</span>
              <span className="text-sm font-normal text-gray-600">{card.geneName}</span>
            </SheetTitle>
            <SheetDescription className="sr-only">
              Gene card detail for {card.gene}
            </SheetDescription>
          </SheetHeader>

          {/* Headline */}
          <p className="text-xs font-medium text-gray-800 mt-2 leading-relaxed">
            {card.headline}
          </p>

          {/* Key badges */}
          <div className="flex items-center gap-2 flex-wrap mt-3">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.badgeColor}`}
            >
              {card.actionLevel === "contraindicated" && (
                <XCircle className="h-3 w-3" />
              )}
              {card.actionLevel === "normal" && (
                <CheckCircle2 className="h-3 w-3" />
              )}
              {!["contraindicated", "normal"].includes(card.actionLevel) && (
                <AlertCircle className="h-3 w-3" />
              )}
              {cfg.label}
            </span>
            <Badge variant="outline" className="text-[10px]">
              {card.phenotype}
            </Badge>
            {card.activityScore !== null && card.activityScore !== undefined && (
              <Badge variant="outline" className="text-[10px]">
                Activity score: {card.activityScore}
              </Badge>
            )}
            {card.callConfidence === "reduced" && (
              <Badge variant="outline" className="text-[10px] text-amber-700 border-amber-300">
                ⚠ Reduced confidence
              </Badge>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-5 flex-1">
          {/* Diplotype */}
          <div className="rounded-lg bg-gray-50 border p-3 flex items-center gap-3">
            <Dna className="h-4 w-4 text-purple-500 shrink-0" />
            <div>
              <p className="text-[10px] text-muted-foreground">Diplotype</p>
              <p className="text-sm font-mono font-semibold text-gray-800">
                {card.diplotype}
              </p>
            </div>
          </div>

          {/* Clinical note */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
              <Stethoscope className="h-3.5 w-3.5" /> Clinical Explanation
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-blue-50 border border-blue-100 rounded-lg p-3">
              {card.clinicalNote}
            </p>
          </section>

          {/* Recommendations */}
          {card.recommendations.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500" /> Recommendations
              </h3>
              <ul className="space-y-1.5">
                {card.recommendations.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-xs text-gray-700"
                  >
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-purple-400 shrink-0" />
                    {r}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Drug lists */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
              <Pill className="h-3.5 w-3.5 text-green-500" /> Affected Drugs
            </h3>
            <div className="space-y-2">
              {card.avoid.length > 0 && (
                <div className="rounded-lg p-2.5 bg-red-50 border border-red-200">
                  <p className="text-[10px] font-semibold text-red-700 mb-1.5 flex items-center gap-1">
                    <XCircle className="h-3 w-3" /> Avoid
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {card.avoid.map((d) => (
                      <Badge
                        key={d}
                        className="text-[10px] bg-red-100 text-red-800 hover:bg-red-100 border border-red-200 capitalize"
                      >
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {card.useWithCaution.length > 0 && (
                <div className="rounded-lg p-2.5 bg-amber-50 border border-amber-200">
                  <p className="text-[10px] font-semibold text-amber-700 mb-1.5 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> Use with caution / adjust dose
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {card.useWithCaution.map((d) => (
                      <Badge
                        key={d}
                        className="text-[10px] bg-amber-100 text-amber-800 hover:bg-amber-100 border border-amber-200 capitalize"
                      >
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {card.safeToUse.length > 0 && (
                <div className="rounded-lg p-2.5 bg-green-50 border border-green-200">
                  <p className="text-[10px] font-semibold text-green-700 mb-1.5 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Safe to use (no adjustment)
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {card.safeToUse.map((d) => (
                      <Badge
                        key={d}
                        className="text-[10px] bg-green-100 text-green-800 hover:bg-green-100 border border-green-200 capitalize"
                      >
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {card.alternatives.length > 0 && (
                <div className="rounded-lg p-2.5 bg-indigo-50 border border-indigo-200">
                  <p className="text-[10px] font-semibold text-indigo-700 mb-1.5 flex items-center gap-1">
                    <Beaker className="h-3 w-3" /> Suggested alternatives
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {card.alternatives.map((d) => (
                      <Badge
                        key={d}
                        className="text-[10px] bg-indigo-100 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 capitalize"
                      >
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {card.avoid.length === 0 &&
                card.useWithCaution.length === 0 &&
                card.safeToUse.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    No drug-specific guidance available for this gene.
                  </p>
                )}
            </div>
          </section>

          {/* Population */}
          {card.population && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                <Users className="h-3.5 w-3.5 text-teal-500" /> Population Context
              </h3>
              <p className="text-xs text-gray-700 leading-relaxed bg-teal-50 border border-teal-100 rounded-lg p-3">
                {card.population}
              </p>
            </section>
          )}

          {/* QC flags */}
          {(card.qcFlags ?? []).length > 0 && (
            <section>
              <div className="rounded-lg p-3 bg-amber-50 border border-amber-200 flex items-start gap-2">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] font-semibold text-amber-800 mb-0.5">
                    Data quality note
                  </p>
                  {card.qcFlags!.map((f, i) => (
                    <p key={i} className="text-[10px] text-amber-700">
                      {f.replace(/_/g, " ")}
                    </p>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* 3D Molecular structure */}
          <section>
            <MolecularViewer
              gene={card.gene}
              userRsids={[]}
              drugName={card.avoid?.[0] || card.useWithCaution?.[0] || undefined}
            />
          </section>

          {/* Evidence footer */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t">
            <div className="rounded-lg p-2.5 bg-gray-50 border">
              <p className="text-[10px] text-muted-foreground mb-0.5">Evidence</p>
              <p className="text-xs font-semibold">{card.evidenceLevel || "—"}</p>
            </div>
            <div className="rounded-lg p-2.5 bg-gray-50 border">
              <p className="text-[10px] text-muted-foreground mb-0.5">Guideline</p>
              <p className="text-xs font-semibold truncate">{card.guidelineRef || "CPIC"}</p>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground leading-relaxed border-t pt-3">
            This gene card is generated from CPIC guidelines and rule-based variant
            mappings. It is decision-support only — confirm clinical decisions with
            a physician or certified pharmacogenomics specialist.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─────────────────────────────────────────────────────────────
// Genotype chip — clickable
// ─────────────────────────────────────────────────────────────

function GenotypeChip({
  gc,
  geneCards,
  onClick,
}: {
  gc: { gene: string; diplotype: string; phenotype: string };
  geneCards: GeneCard[];
  onClick: (card: GeneCard) => void;
}) {
  const matchedCard = geneCards.find((c) => c.gene === gc.gene);
  const hasDetail = !!matchedCard;

  if (!hasDetail) {
    return (
      <div className="p-2 border rounded bg-gray-50">
        <p className="text-xs font-mono font-semibold text-purple-700">{gc.gene}</p>
        <p className="text-xs text-muted-foreground">{gc.diplotype}</p>
        <Badge variant="outline" className="text-[10px] mt-1">
          {gc.phenotype}
        </Badge>
      </div>
    );
  }

  const cfg = ACTION_CONFIG[matchedCard.actionLevel] || ACTION_CONFIG.informational;

  return (
    <button
      onClick={() => onClick(matchedCard)}
      className={`w-full text-left p-2 border rounded transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${cfg.bg} ${cfg.border}`}
    >
      <p className="text-xs font-mono font-semibold text-purple-700">{gc.gene}</p>
      <p className="text-xs text-muted-foreground">{gc.diplotype}</p>
      <div className="flex items-center justify-between mt-1">
        <Badge variant="outline" className="text-[10px]">
          {gc.phenotype}
        </Badge>
        <ChevronRight className="h-3 w-3 text-muted-foreground" />
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Standalone molecular explorer — no DNA data required
// ─────────────────────────────────────────────────────────────

function MolecularExplorer() {
  const [selectedGene, setSelectedGene] = useState(GENES_WITH_STRUCTURES[0] || "CYP2D6");

  return (
    <div className="space-y-3">
      {/* Gene picker */}
      <div>
        <p className="text-[10px] text-muted-foreground mb-1.5 font-medium uppercase tracking-wide">
          Select a gene
        </p>
        <div className="flex flex-wrap gap-1.5">
          {GENES_WITH_STRUCTURES.map((gene) => (
            <button
              key={gene}
              onClick={() => setSelectedGene(gene)}
              className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                selectedGene === gene
                  ? "bg-purple-600 text-white border-purple-600"
                  : "bg-white text-purple-700 border-purple-200 hover:bg-purple-50"
              }`}
            >
              {gene}
            </button>
          ))}
        </div>
      </div>

      {/* Viewer */}
      <MolecularViewer gene={selectedGene} userRsids={[]} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export default function PharmacogenomicsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [hasResults, setHasResults] = useState(false);
  const [drugVariants, setDrugVariants] = useState<DrugVariant[]>([]);
  const [cyp2d6Reduced, setCyp2d6Reduced] = useState(false);
  const [uncoveredGenes, setUncoveredGenes] = useState<string[]>([]);
  const [geneCards, setGeneCards] = useState<GeneCard[]>([]);
  const [genotypeCalls, setGenotypeCalls] = useState<
    Array<{ gene: string; diplotype: string; phenotype: string }>
  >([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedGeneCard, setSelectedGeneCard] = useState<GeneCard | null>(null);
  const [userId, setUserId] = useState<string>("");
  const ITEMS_PER_PAGE = 10;

  const fetchDrugResponse = useCallback(async () => {
    try {
      const res = await fetch("/api/analyze-dna", { credentials: "include" });
      if (!res.ok) { setLoading(false); return; }
      const d = await res.json();

      if (d.status === "completed" && d.results?.drug_response) {
        const variants: DrugVariant[] = Object.entries(d.results.drug_response).map(
          ([rsId, variant]: [string, any]) => ({
            rsId,
            genotype: variant.genotype || "Unknown",
            insight: variant.insight || variant.response || "",
          })
        );
        setDrugVariants(variants);
        setHasResults(variants.length > 0);
      }

      if (d.status === "completed" && d.results?.pgx_report) {
        const r = d.results.pgx_report;
        const cypCard = (r.geneCards || []).find((c: any) => c.gene === "CYP2D6");
        if (
          cypCard?.callConfidence === "reduced" ||
          (cypCard?.qcFlags || []).includes("structural_variants_not_assessed")
        ) {
          setCyp2d6Reduced(true);
        }
        setUncoveredGenes(r.uncoveredGenes || []);
        setGeneCards(r.geneCards || []);
      }

      // Also grab genotypeCalls from cpic for the profile grid
      if (d.status === "completed" && d.results?.cpic?.genotypeCalls) {
        setGenotypeCalls(d.results.cpic.genotypeCalls);
      }

      // Capture userId for FHIR export
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const sb = createClient();
        const { data: { user } } = await sb.auth.getUser();
        if (user?.id) setUserId(user.id);
      } catch { /* non-fatal */ }
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrugResponse();
  }, [fetchDrugResponse]);

  return (
    <div className="space-y-6">
      {/* Gene card drawer */}
      <GeneCardDrawer
        card={selectedGeneCard}
        onClose={() => setSelectedGeneCard(null)}
      />

      {/* ── Page header ──────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="h-8 w-8 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: "#9381FF" }}
          >
            <Pill className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold">Pharmacogenomics</h1>
            <p className="text-xs text-muted-foreground">
              How your genetics influence medication response &amp; safety
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={() => router.push("/dashboard/results")}
          >
            <FileText className="h-3 w-3 mr-1" />
            Full DNA Results
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={async () => {
              try {
                const res = await fetch("/api/fhir/latest", { credentials: "include" });
                if (res.status === 403) { router.push("/pricing"); return; }
                if (!res.ok) { alert("No completed analysis to export."); return; }
                const blob = await res.blob();
                const url  = URL.createObjectURL(blob);
                const a    = document.createElement("a");
                a.href     = url;
                a.download = `4dna-pgx-fhir-${new Date().toISOString().split("T")[0]}.json`;
                a.click();
                URL.revokeObjectURL(url);
              } catch { alert("Export failed. Try again."); }
            }}
            title="Download FHIR R4 pharmacogenomics report (Enterprise)"
          >
            <FileText className="h-3 w-3 mr-1" />
            FHIR Export
          </Button>
          <Badge
            className="text-xs cursor-default text-white"
            style={{ backgroundColor: "#9381FF" }}
          >
            PGx
          </Badge>
        </div>
      </div>

      {/* ── Summary strip ────────────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#9381FF" }}
            >
              <Dna className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-xl font-semibold leading-none">
                {loading ? "—" : drugVariants.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Drug-response variants
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#D97706" }}
            >
              <AlertTriangle className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">Safety Alerts</p>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                CPIC-based medication warnings
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#4338CA" }}
            >
              <Target className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">Therapy Matches</p>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Genotype-guided options
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Main column ──────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">
          {/* CYP2D6 caveat */}
          {cyp2d6Reduced && (
            <Card className="border-amber-200 bg-amber-50/60">
              <CardContent className="pt-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-amber-900">
                      CYP2D6: structural variants not assessed
                    </p>
                    <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                      This CYP2D6 result is based on SNP data only. Whole-gene deletions (
                      <span className="font-mono">*5</span>) and duplications/CNV were not
                      assessed, so a &quot;Normal Metabolizer&quot; call may be incomplete.
                      Confirm with a validated PGx caller before making dose decisions for
                      CYP2D6-dependent drugs (e.g. codeine, tramadol, antidepressants).
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Uncovered genes */}
          {uncoveredGenes.length > 0 && (
            <Card className="border-blue-100 bg-blue-50/50">
              <CardContent className="pt-4">
                <div className="flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-blue-900">
                      Genes not assessed (no data): {uncoveredGenes.join(", ")}
                    </p>
                    <p className="text-[11px] text-blue-800 mt-1 leading-relaxed">
                      No defining variant for these PGx genes was present in your upload,
                      so no call was made. This is reported as a no-call rather than assumed
                      &quot;normal&quot;.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pharmacogenomic profile grid with clickable gene chips */}
          {!loading && genotypeCalls.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4 text-purple-600" />
                  Pharmacogenomic Profile
                </CardTitle>
                <CardDescription className="text-xs">
                  {geneCards.length > 0
                    ? "Click any gene to see affected drugs, clinical notes, and recommendations"
                    : "Your genotype calls across all PGx genes analysed"}
                  {uncoveredGenes.length > 0 && (
                    <span className="ml-1 text-amber-600">
                      · {uncoveredGenes.length} gene{uncoveredGenes.length !== 1 ? "s" : ""} not in your data
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {genotypeCalls.map((gc, i) => (
                    <GenotypeChip
                      key={i}
                      gc={gc}
                      geneCards={geneCards}
                      onClick={(card) => setSelectedGeneCard(card)}
                    />
                  ))}
                  {/* Not-assessed genes — shown clearly rather than silently dropped */}
                  {uncoveredGenes.map((gene) => (
                    <div
                      key={`uncovered-${gene}`}
                      className="p-2 border rounded bg-gray-50 border-dashed border-gray-300 opacity-60"
                      title={`${gene}: No defining rsID found in your data. Cannot call genotype — variant not assessed (not *1/*1).`}
                    >
                      <p className="text-xs font-mono font-semibold text-gray-500">{gene}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">Not assessed</p>
                    </div>
                  ))}
                </div>
                {uncoveredGenes.length > 0 && (
                  <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1">
                    <Info className="h-2.5 w-2.5 shrink-0" />
                    Dashed genes had no defining rsID in your file — result is <em>not assessed</em>, not &ldquo;normal&rdquo;.
                    A clinical-grade test is needed to type these genes.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Warfarin Dose Calculator — shown when CYP2C9 or VKORC1 genotype is available */}
          {!loading && genotypeCalls.some(c => c.gene === "CYP2C9" || c.gene === "VKORC1") && (
            <WarfarinDosing
              cpicData={{ genotypeCalls }}
            />
          )}

          {/* Psychiatric PGx — entry card */}
          {!loading && (
            <Card className="border-purple-200 bg-purple-50/40 hover:bg-purple-50 transition-colors">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: "#7C3AED" }}
                    >
                      <Brain className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Psychiatric PGx — Drug Matrix
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Traffic-light guidance for 14 antidepressants &amp; antipsychotics
                        based on your CYP2D6, CYP2C19, and CYP1A2 genotype
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="text-xs shrink-0 text-white"
                    style={{ backgroundColor: "#7C3AED", borderColor: "#7C3AED" }}
                    onClick={() => router.push("/dashboard/pharmacogenomics/psychiatric")}
                  >
                    Open matrix
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Drug Response Variants */}
          <FeatureGate feature="drug_response">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Dna className="h-4 w-4" style={{ color: "#9381FF" }} />
                  Drug Response Variants
                </CardTitle>
                <CardDescription className="text-xs">
                  Genetic variants that may influence how you metabolize and respond to medications
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3">
                    <AnimatedSpinner />
                    <p className="text-xs text-muted-foreground">Loading drug-response data…</p>
                  </div>
                ) : !hasResults ? (
                  <div className="text-center py-8">
                    <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No drug-response analysis available yet.</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Upload your DNA file to unlock pharmacogenomic insights.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-4 text-xs"
                      onClick={() => router.push("/dashboard")}
                    >
                      Upload DNA
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-medium mb-1 text-sm">Pharmacogenomics Overview</h3>
                      <p className="text-xs text-gray-700">
                        Found {drugVariants.length} genetic variants that may influence your
                        response to medications.
                      </p>
                    </div>
                    <div className="grid gap-3">
                      {drugVariants
                        .slice(
                          (currentPage - 1) * ITEMS_PER_PAGE,
                          currentPage * ITEMS_PER_PAGE
                        )
                        .map((variant, index) => (
                          <div key={index} className="rounded-lg p-4 bg-gray-50 transition-colors">
                            <div className="flex items-start justify-between mb-2">
                              <span className="font-mono text-sm font-medium text-blue-600">
                                {variant.rsId}
                              </span>
                              <span className="bg-gray-100 px-2 py-1 rounded text-xs font-mono">
                                {variant.genotype}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700">{variant.insight}</p>
                          </div>
                        ))}
                    </div>

                    {/* Pagination */}
                    {drugVariants.length > ITEMS_PER_PAGE && (
                      <div className="flex items-center justify-between pt-2 border-t">
                        <p className="text-xs text-muted-foreground">
                          Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                          {Math.min(currentPage * ITEMS_PER_PAGE, drugVariants.length)} of{" "}
                          {drugVariants.length} variants
                        </p>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage((p) => p - 1)}
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </Button>
                          {Array.from(
                            { length: Math.ceil(drugVariants.length / ITEMS_PER_PAGE) },
                            (_, i) => i + 1
                          ).map((page) => (
                            <Button
                              key={page}
                              size="sm"
                              variant={page === currentPage ? "default" : "outline"}
                              className="h-7 w-7 p-0 text-xs"
                              style={
                                page === currentPage
                                  ? { backgroundColor: "#0085FF", borderColor: "#0085FF", color: "white" }
                                  : {}
                              }
                              onClick={() => setCurrentPage(page)}
                            >
                              {page}
                            </Button>
                          ))}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0"
                            disabled={
                              currentPage === Math.ceil(drugVariants.length / ITEMS_PER_PAGE)
                            }
                            onClick={() => setCurrentPage((p) => p + 1)}
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </FeatureGate>

          {/* PGx Drug Safety Alerts */}
          <FeatureGate feature="cdss_basic">
            <div className="space-y-4">
              <AncestryContext />
              <CdssAlerts />
            </div>
          </FeatureGate>

          {/* Targeted Therapy Matches */}
          <FeatureGate feature="therapy_matching">
            <TherapyMatches />
          </FeatureGate>

          {/* My Medications — DDI Panel */}
          <MedicationDdiPanel />

          {/* Quick export actions */}
          {!loading && geneCards.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                  <Download className="h-3.5 w-3.5 text-purple-600" />
                  Export Your PGx Report
                </CardTitle>
                <CardDescription className="text-xs">
                  Pharmacist card for clinical use · FHIR R4 for EHR integration
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <PgxPharmacistCard
                  genes={geneCards.map((c): PharmacistCardGene => ({
                    gene:           c.gene,
                    diplotype:      c.diplotype,
                    phenotype:      c.phenotype,
                    actionLevel:    c.actionLevel,
                    avoid:          c.avoid          || [],
                    useWithCaution: c.useWithCaution  || [],
                    safeToUse:      c.safeToUse       || [],
                    callConfidence: c.callConfidence,
                  }))}
                  uncoveredGenes={uncoveredGenes}
                />
                <PgxFhirExport
                  userId={userId}
                  genotypeCalls={genotypeCalls}
                  disabled={!userId}
                />
              </CardContent>
            </Card>
          )}

          {/* Molecular Explorer — always visible */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Atom className="h-3.5 w-3.5 text-purple-600" />
                Molecular Structure Explorer
              </CardTitle>
              <CardDescription className="text-xs">
                See how your gene variants alter enzyme shape and drug binding in 3D
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MolecularExplorer />
            </CardContent>
          </Card>

          {/* Drug Safety Search */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Pill className="h-3.5 w-3.5 text-purple-600" />
                Drug Safety Search
              </CardTitle>
              <CardDescription className="text-xs">
                Search any medication to see how your genetics affect it
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DrugSearch
                userGenes={genotypeCalls.map((gc): UserGeneResult => ({
                  gene:      gc.gene,
                  diplotype: gc.diplotype,
                  phenotype: gc.phenotype,
                }))}
              />
            </CardContent>
          </Card>
        </div>

        {/* ── Info sidebar ─────────────────────────────────────── */}
        <div className="space-y-4">
          {/* What you get */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Activity className="h-3.5 w-3.5" style={{ color: "#9381FF" }} />
                What you get
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  icon: <Dna className="h-3.5 w-3.5" style={{ color: "#9381FF" }} />,
                  title: "Variant Profile",
                  desc: "Your drug-metabolism genotypes (CYP2D6, CYP2C19, etc.)",
                },
                {
                  icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />,
                  title: "Safety Alerts",
                  desc: "Medications to avoid or adjust based on your genetics",
                },
                {
                  icon: <Target className="h-3.5 w-3.5 text-indigo-500" />,
                  title: "Therapy Matching",
                  desc: "Genotype-guided treatment options and biomarker scores",
                },
                {
                  icon: <Stethoscope className="h-3.5 w-3.5 text-teal-500" />,
                  title: "DDI Panel",
                  desc: "Check interactions across your current medication list",
                },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="flex gap-2.5">
                  <div className="mt-0.5 shrink-0">{icon}</div>
                  <div>
                    <p className="text-xs font-medium">{title}</p>
                    <p className="text-[10px] text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* How it works */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <FlaskConical className="h-3.5 w-3.5" style={{ color: "#9381FF" }} />
                How Pharmacogenomics works
              </CardTitle>
              <CardDescription className="text-xs">
                From genotype to medication safety
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  step: "1",
                  title: "Your genotype",
                  desc: "Variants in drug-metabolism genes (e.g. CYP family) change how fast you process a drug.",
                },
                {
                  step: "2",
                  title: "Phenotype prediction",
                  desc: "We classify you as poor, intermediate, normal, or rapid metabolizer per gene.",
                },
                {
                  step: "3",
                  title: "Clinical guidance",
                  desc: "CPIC guidelines map each phenotype to dose adjustments or drugs to avoid.",
                },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex gap-2.5">
                  <div
                    className="h-5 w-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: "#9381FF" }}
                  >
                    {step}
                  </div>
                  <div>
                    <p className="text-xs font-medium">{title}</p>
                    <p className="text-[10px] text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Clinical disclaimer */}
          <Card className="border-0" style={{ backgroundColor: "#0083FF" }}>
            <CardContent className="pt-4">
              <div className="flex items-start gap-2.5">
                <HeartPulse className="h-4 w-4 text-white mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-white">Clinical use disclaimer</p>
                  <p className="text-[11px] text-white/80 mt-1 leading-relaxed">
                    Pharmacogenomic insights are decision-support, not a prescription.
                    Always consult your physician or pharmacist before starting, stopping,
                    or adjusting any medication.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* FHIR export hint */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
                Clinical export
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Premium and Enterprise plans can export a FHIR/HL7 pharmacogenomic report
                (LOINC&nbsp;81234-7) to share with your healthcare provider.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="text-xs mt-3 w-full"
                onClick={() => router.push("/pricing")}
              >
                View plans
              </Button>
            </CardContent>
          </Card>

          {/* Methodology */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
                How these results are generated
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Genotype calls use a SNP-based mapping to CPIC star alleles. This does not
                perform statistical phasing and does not detect CYP2D6 structural variants
                (deletions/duplications). Genes with no covered variant are reported as not
                assessed (no-call) rather than assumed normal. For clinical decisions,
                confirm with a validated pharmacogenomic caller.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
