"use client";

/**
 * DrugSearch
 * Lets users type any drug name and instantly see:
 *   - Which of their genes affect that drug
 *   - Their personal phenotype for each gene
 *   - The CPIC recommendation tailored to their genotype
 *   - Evidence level and guideline reference
 *
 * When no genotype data is available, shows the full CPIC rule set
 * for the drug so users understand what genes matter.
 */

import { useState, useMemo, useRef, useEffect } from "react";
import { Search, X, Pill, AlertTriangle, CheckCircle2, AlertCircle, Info, BookOpen, Dna } from "lucide-react";
import { DRUG_CATALOG, type DrugCatalogEntry } from "@/lib/cdss/cpic-engine";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface UserGeneResult {
  gene:       string;
  diplotype:  string;
  phenotype:  string;
  activityScore?: number | null;
}

interface Props {
  /** Pass the user's gene results so personalised recs can be shown */
  userGenes?: UserGeneResult[];
  /** Compact mode: shown inline in a card, not as a full page section */
  compact?: boolean;
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  contraindicated: {
    bg:     "bg-red-50 border-red-200",
    badge:  "bg-red-100 text-red-800 border-red-300",
    icon:   <AlertTriangle className="h-3.5 w-3.5 text-red-600" />,
    label:  "Contraindicated",
  },
  actionable: {
    bg:     "bg-orange-50 border-orange-200",
    badge:  "bg-orange-100 text-orange-800 border-orange-300",
    icon:   <AlertCircle className="h-3.5 w-3.5 text-orange-600" />,
    label:  "Dose adjustment needed",
  },
  caution: {
    bg:     "bg-amber-50 border-amber-200",
    badge:  "bg-amber-100 text-amber-800 border-amber-300",
    icon:   <Info className="h-3.5 w-3.5 text-amber-600" />,
    label:  "Use with caution",
  },
  normal: {
    bg:     "bg-green-50 border-green-200",
    badge:  "bg-green-100 text-green-800 border-green-300",
    icon:   <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />,
    label:  "No adjustment needed",
  },
};

const EVIDENCE_COLOR: Record<string, string> = {
  A: "bg-purple-100 text-purple-800 border-purple-200",
  B: "bg-blue-100   text-blue-800   border-blue-200",
  C: "bg-slate-100  text-slate-700  border-slate-200",
  D: "bg-slate-100  text-slate-500  border-slate-200",
};

/** Deduplicate drug names for autocomplete */
function uniqueDrugs(catalog: DrugCatalogEntry[]): string[] {
  return Array.from(new Set(catalog.map(e => e.drug))).sort();
}

/** Group catalog entries by drug name (case-insensitive) */
function findDrug(catalog: DrugCatalogEntry[], name: string): DrugCatalogEntry[] {
  const n = name.toLowerCase().trim();
  return catalog.filter(e => e.drug.toLowerCase() === n);
}

/** Fuzzy match drug names for suggestions */
function matchDrugs(all: string[], query: string): string[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return all
    .filter(d => d.toLowerCase().includes(q))
    .slice(0, 8);
}

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

function PersonalisedRec({
  entry,
  userGene,
}: {
  entry: DrugCatalogEntry;
  userGene?: UserGeneResult;
}) {
  const cfg = SEVERITY_CONFIG[entry.maxSeverity] || SEVERITY_CONFIG.normal;

  return (
    <div className={`rounded-lg border p-3 ${cfg.bg}`}>
      {/* Gene + severity row */}
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Dna className="h-3.5 w-3.5 text-purple-600 shrink-0" />
          <span className="font-mono text-sm font-semibold text-purple-700">{entry.gene}</span>
          {userGene && (
            <>
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs font-mono text-gray-600">{userGene.diplotype}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full border bg-white text-gray-700">
                {userGene.phenotype}
              </span>
            </>
          )}
        </div>
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cfg.badge}`}>
          {cfg.icon}
          {cfg.label}
        </span>
      </div>

      {/* Recommendation text */}
      {entry.criticalSummary && (
        <p className="text-xs text-gray-700 leading-relaxed mb-2">
          {entry.criticalSummary}
        </p>
      )}

      {/* Meta row */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${EVIDENCE_COLOR[entry.evidenceLevel] || EVIDENCE_COLOR.C}`}>
          Evidence {entry.evidenceLevel}
        </span>
        {entry.guidelineRef && (
          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
            <BookOpen className="h-2.5 w-2.5" />
            {entry.guidelineRef}
          </span>
        )}
        {entry.drugClass && (
          <span className="text-[10px] text-muted-foreground">· {entry.drugClass}</span>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function DrugSearch({ userGenes = [], compact = false }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef  = useRef<HTMLDivElement>(null);

  const allDrugs = useMemo(() => uniqueDrugs(DRUG_CATALOG), []);

  const suggestions = useMemo(
    () => (query.length >= 2 ? matchDrugs(allDrugs, query) : []),
    [query, allDrugs],
  );

  // Current drug entries from catalog
  const drugEntries = useMemo(
    () => (selected ? findDrug(DRUG_CATALOG, selected) : []),
    [selected],
  );

  // User's phenotype for each gene
  const userGeneMap = useMemo(() => {
    const m = new Map<string, UserGeneResult>();
    for (const g of userGenes) m.set(g.gene.toUpperCase(), g);
    return m;
  }, [userGenes]);

  // Overall worst severity for selected drug
  const worstSeverity = useMemo((): DrugCatalogEntry["maxSeverity"] => {
    if (!drugEntries.length) return "normal";
    const order = ["contraindicated", "actionable", "caution", "normal"];
    return drugEntries.reduce((worst, e) => {
      return order.indexOf(e.maxSeverity) < order.indexOf(worst)
        ? e.maxSeverity
        : worst;
    }, "normal" as DrugCatalogEntry["maxSeverity"]);
  }, [drugEntries]);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selectDrug = (drug: string) => {
    setSelected(drug);
    setQuery(drug);
    setShowSuggestions(false);
  };

  const clear = () => {
    setSelected(null);
    setQuery("");
    inputRef.current?.focus();
  };

  const headerCfg = selected ? SEVERITY_CONFIG[worstSeverity] : null;
  const hasPersonal = drugEntries.some(e => userGeneMap.has(e.gene.toUpperCase()));

  return (
    <div className={compact ? "" : "space-y-4"}>
      {!compact && (
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-2 mb-0.5">
            <Pill className="h-4 w-4 text-purple-600" />
            Drug Safety Search
          </h3>
          <p className="text-xs text-muted-foreground">
            Search any medication to see how your genetics affect it
          </p>
        </div>
      )}

      {/* Search input */}
      <div ref={wrapRef} className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelected(null);
              setShowSuggestions(true);
            }}
            onFocus={() => query.length >= 2 && setShowSuggestions(true)}
            onKeyDown={e => {
              if (e.key === "Enter" && suggestions.length > 0) selectDrug(suggestions[0]);
              if (e.key === "Escape") setShowSuggestions(false);
            }}
            placeholder="e.g. warfarin, clopidogrel, ondansetron…"
            className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              onClick={clear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-gray-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Autocomplete dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
            {suggestions.map(drug => {
              const entries = findDrug(DRUG_CATALOG, drug);
              const genes   = Array.from(new Set(entries.map(e => e.gene)));
              const worst   = entries.reduce((w, e) => {
                const order = ["contraindicated", "actionable", "caution", "normal"];
                return order.indexOf(e.maxSeverity) < order.indexOf(w) ? e.maxSeverity : w;
              }, "normal" as DrugCatalogEntry["maxSeverity"]);
              const wCfg    = SEVERITY_CONFIG[worst];
              const isPersonal = entries.some(e => userGeneMap.has(e.gene.toUpperCase()));

              return (
                <button
                  key={drug}
                  onMouseDown={() => selectDrug(drug)}
                  className="w-full text-left px-4 py-2.5 hover:bg-purple-50 flex items-center justify-between gap-2 border-b last:border-b-0 border-gray-100"
                >
                  <div className="min-w-0">
                    <span className="text-sm font-medium capitalize">{drug}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {genes.map(g => <span key={g} className="font-mono mr-1">{g}</span>)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPersonal && (
                      <span className="text-[9px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200 font-semibold">
                        Your genes
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium border ${wCfg.badge}`}>
                      {wCfg.icon}
                      {worst === "normal" ? "Safe" : wCfg.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results */}
      {selected && drugEntries.length > 0 && (
        <div className="space-y-3">
          {/* Result header */}
          <div className={`rounded-lg border p-3 ${headerCfg?.bg}`}>
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <p className="text-sm font-semibold capitalize flex items-center gap-1.5">
                  <Pill className="h-4 w-4 text-purple-600" />
                  {selected}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {drugEntries[0].drugClass} ·{" "}
                  {Array.from(new Set(drugEntries.map(e => e.gene))).join(" + ")} dependent
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${headerCfg?.badge}`}>
                  {headerCfg?.icon}
                  {headerCfg?.label}
                </span>
                {hasPersonal ? (
                  <span className="text-[10px] text-purple-600 font-medium">
                    ✓ Personalised to your genotype
                  </span>
                ) : userGenes.length > 0 ? (
                  <span className="text-[10px] text-muted-foreground">
                    Gene not tested in your data
                  </span>
                ) : (
                  <span className="text-[10px] text-muted-foreground">
                    Upload DNA data for personalised results
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Per-gene rules */}
          <div className="space-y-2">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
              Gene-Drug Interactions
            </p>
            {drugEntries.map((entry, i) => (
              <PersonalisedRec
                key={`${entry.gene}-${i}`}
                entry={entry}
                userGene={userGeneMap.get(entry.gene.toUpperCase())}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state when searched but no match */}
      {query.length >= 2 && !selected && suggestions.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Pill className="h-8 w-8 opacity-20 mx-auto mb-2" />
          <p className="text-sm">No PGx data for &quot;{query}&quot;</p>
          <p className="text-xs mt-1">
            Only drugs with published CPIC or DPWG guidelines are included.
          </p>
        </div>
      )}

      {/* Idle state */}
      {!query && (
        <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
          <p className="text-xs font-medium text-gray-600 mb-2">Common searches</p>
          <div className="flex flex-wrap gap-1.5">
            {["clopidogrel","warfarin","citalopram","omeprazole","atomoxetine","ondansetron","tamoxifen","voriconazole","simvastatin","amitriptyline"].map(drug => (
              <button
                key={drug}
                onClick={() => selectDrug(drug)}
                className="text-xs px-2.5 py-1 rounded-full border border-gray-200 bg-white hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 capitalize transition-colors"
              >
                {drug}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
