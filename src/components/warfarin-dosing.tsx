"use client";

import { useState, useEffect, useMemo } from "react";
import {
  calculateWarfarinDose,
  type WarfarinInput,
  type WarfarinResult,
} from "@/lib/cdss/cpic-engine";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import {
  Pill,
  Calculator,
  Info,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Minus,
  ChevronDown,
  ChevronUp,
  BookOpen,
  ShieldAlert,
  FlaskConical,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types mirroring the analysis result shape
// ─────────────────────────────────────────────────────────────

interface GenotypeCallSummary {
  gene:      string;
  diplotype: string;
  phenotype: string;
}

interface CpicData {
  genotypeCalls: GenotypeCallSummary[];
}

// ─────────────────────────────────────────────────────────────
// Dose category config
// ─────────────────────────────────────────────────────────────

const DOSE_CATEGORY_CONFIG = {
  very_low:  { bg: "bg-blue-50",   border: "border-blue-200",  text: "text-blue-800",   bar: "bg-blue-400",   label: "Very Low Dose",  pct: 10 },
  low:       { bg: "bg-teal-50",   border: "border-teal-200",  text: "text-teal-800",   bar: "bg-teal-400",   label: "Low Dose",        pct: 30 },
  standard:  { bg: "bg-green-50",  border: "border-green-200", text: "text-green-800",  bar: "bg-green-500",  label: "Standard Dose",   pct: 60 },
  high:      { bg: "bg-amber-50",  border: "border-amber-200", text: "text-amber-800",  bar: "bg-amber-500",  label: "High Dose",       pct: 80 },
  very_high: { bg: "bg-red-50",    border: "border-red-200",   text: "text-red-800",    bar: "bg-red-500",    label: "Very High Dose",  pct: 95 },
};

// ─────────────────────────────────────────────────────────────
// Small input field
// ─────────────────────────────────────────────────────────────

function Field({
  label,
  unit,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  unit:  string;
  value: number | string;
  min:   number;
  max:   number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-gray-600">{label}</label>
      <div className="flex items-center gap-1.5 border rounded-lg px-2.5 py-1.5 bg-white focus-within:ring-2 focus-within:ring-purple-300 focus-within:border-purple-400 transition-all">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full text-sm font-semibold text-gray-800 bg-transparent outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="text-[11px] text-muted-foreground shrink-0">{unit}</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Select field
// ─────────────────────────────────────────────────────────────

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label:   string;
  value:   string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-gray-600">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="border rounded-lg px-2.5 py-1.5 text-sm text-gray-800 bg-white outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400 transition-all"
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Toggle checkbox
// ─────────────────────────────────────────────────────────────

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label:   string;
  hint?:   string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer group">
      <div
        onClick={() => onChange(!checked)}
        className={`mt-0.5 h-4 w-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
          checked ? "border-purple-500 bg-purple-500" : "border-gray-300 bg-white"
        }`}
      >
        {checked && <CheckCircle2 className="h-3 w-3 text-white" />}
      </div>
      <div>
        <p className="text-xs font-medium text-gray-700 group-hover:text-gray-900">{label}</p>
        {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
      </div>
    </label>
  );
}

// ─────────────────────────────────────────────────────────────
// Result detail modal
// ─────────────────────────────────────────────────────────────

function ResultDetailModal({
  result,
  onClose,
}: {
  result: WarfarinResult | null;
  onClose: () => void;
}) {
  if (!result) return null;
  const catCfg = DOSE_CATEGORY_CONFIG[result.doseCategory];

  return (
    <Dialog open={!!result} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm">
            <FlaskConical className="h-4 w-4 text-purple-500" />
            Warfarin Dose — Full Analysis
          </DialogTitle>
          <DialogDescription className="sr-only">
            IWPC predicted warfarin dose detail
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Primary result */}
          <div className={`rounded-xl p-4 border ${catCfg.bg} ${catCfg.border}`}>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 mb-1">
              Predicted Starting Dose (IWPC 2009)
            </p>
            <div className="flex items-end gap-3">
              <span className={`text-4xl font-bold ${catCfg.text}`}>
                {result.predictedDailyDoseMg}
              </span>
              <span className="text-sm text-gray-600 pb-1">mg / day</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              Weekly: <span className="font-semibold">{result.predictedWeeklyDoseMg} mg</span>
              &nbsp;· Range: {result.doseRangeLow}–{result.doseRangeHigh} mg/week
            </p>
            <div className="mt-3 h-2 rounded-full bg-white/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${catCfg.bar}`}
                style={{ width: `${catCfg.pct}%` }}
              />
            </div>
            <p className={`text-[11px] font-semibold mt-1 ${catCfg.text}`}>{catCfg.label}</p>
          </div>

          {/* Dose drivers */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
              <Calculator className="h-3.5 w-3.5 text-purple-500" />
              What drove this dose
            </h3>
            <div className="space-y-1.5">
              {result.drivers.map((d, i) => (
                <div key={i} className="flex items-start gap-2.5 p-2 rounded-lg bg-gray-50 border">
                  {d.direction === "lower" && <TrendingDown className="h-3.5 w-3.5 text-blue-500 mt-0.5 shrink-0" />}
                  {d.direction === "higher" && <TrendingUp className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />}
                  {d.direction === "neutral" && <Minus className="h-3.5 w-3.5 text-gray-400 mt-0.5 shrink-0" />}
                  <div>
                    <p className="text-xs font-semibold text-gray-800">{d.factor}</p>
                    <p className="text-[11px] text-gray-600 leading-relaxed">{d.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Clinical flags */}
          {result.flags.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                <ShieldAlert className="h-3.5 w-3.5 text-red-500" />
                Clinical Flags
              </h3>
              <div className="space-y-1.5">
                {result.flags.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200">
                    <AlertTriangle className="h-3.5 w-3.5 text-red-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-red-800 leading-relaxed">{f}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Algorithm reference */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
              <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
              Algorithm Reference
            </h3>
            <div className="rounded-lg p-3 bg-indigo-50 border border-indigo-100">
              <p className="text-[11px] text-indigo-900 leading-relaxed">
                <span className="font-semibold">IWPC 2009</span> — International Warfarin
                Pharmacogenetics Consortium. &ldquo;Estimation of the warfarin dose with clinical
                and pharmacogenetic data.&rdquo; <em>N Engl J Med</em> 2009;360:753–764.
                doi: 10.1056/NEJMoa0809329
              </p>
              <p className="text-[11px] text-indigo-800 mt-1.5">
                Coefficients: age in decades (−0.2614), height cm (+0.0087), weight kg (+0.0128),
                VKORC1 AG (−0.8677), VKORC1 AA (−1.6974), CYP2C9 *1/*3 (−0.9357),
                CYP2C9 *3/*3 (−2.3312), amiodarone (−0.5503), enzyme inducer (+0.3922).
              </p>
            </div>
          </section>

          {/* Disclaimer */}
          <p className="text-[10px] text-muted-foreground leading-relaxed border-t pt-3">
            {result.disclaimer}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function WarfarinDosing({
  cpicData,
}: {
  cpicData: CpicData | null;
}) {
  // ── Inputs ───────────────────────────────────────────────
  const [age,            setAge]            = useState<number>(60);
  const [heightCm,       setHeightCm]       = useState<number>(170);
  const [weightKg,       setWeightKg]       = useState<number>(75);
  const [race,           setRace]           = useState<WarfarinInput["race"]>("white");
  const [vkorc1,         setVkorc1]         = useState<WarfarinInput["vkorc1Genotype"]>("unknown");
  const [onAmiodarone,   setOnAmiodarone]   = useState(false);
  const [onEnzInduce,    setOnEnzInduce]    = useState(false);
  const [showDetail,     setShowDetail]     = useState(false);
  const [showInputs,     setShowInputs]     = useState(true);
  const [modalResult,    setModalResult]    = useState<WarfarinResult | null>(null);

  // ── Derive CYP2C9 diplotype from cpicData ────────────────
  const cyp2c9Diplotype = useMemo(() => {
    if (!cpicData?.genotypeCalls) return "*1/*1";
    const call = cpicData.genotypeCalls.find(c => c.gene === "CYP2C9");
    return call?.diplotype ?? "*1/*1";
  }, [cpicData]);

  // ── Whether warfarin is relevant (CYP2C9 or VKORC1 data) ─
  const hasWarfarinGenes = useMemo(() => {
    if (!cpicData?.genotypeCalls) return false;
    return cpicData.genotypeCalls.some(c =>
      c.gene === "CYP2C9" || c.gene === "VKORC1"
    );
  }, [cpicData]);

  // ── Compute result whenever inputs change ─────────────────
  const result = useMemo<WarfarinResult>(() => {
    return calculateWarfarinDose({
      ageDecades:        age / 10,
      heightCm,
      weightKg,
      race,
      cyp2c9Diplotype,
      vkorc1Genotype:    vkorc1,
      onAmiodarone,
      onEnzymeInducer:   onEnzInduce,
      smoker:            false,
    });
  }, [age, heightCm, weightKg, race, cyp2c9Diplotype, vkorc1, onAmiodarone, onEnzInduce]);

  const catCfg = DOSE_CATEGORY_CONFIG[result.doseCategory];
  const hasFlags = result.flags.length > 0;

  // ── VKORC1 genotype from cpicData if available ───────────
  useEffect(() => {
    if (!cpicData?.genotypeCalls) return;
    const vkorc1Call = cpicData.genotypeCalls.find(c => c.gene === "VKORC1");
    if (!vkorc1Call) return;
    // phenotype 'sensitive' → try to map to genotype proxy
    // The engine labels VKORC1 phenotype as 'Warfarin Sensitive (Low Dose Required)'
    // which corresponds to either AG or AA — default to AG as the more common
    if (
      vkorc1Call.phenotype?.toLowerCase().includes("sensitive") &&
      vkorc1 === "unknown"
    ) {
      setVkorc1("AG");
    }
  }, [cpicData]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <ResultDetailModal
        result={modalResult}
        onClose={() => setModalResult(null)}
      />

      <Card className="border-purple-100">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="text-sm flex items-center gap-2">
                <div
                  className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "#9381FF" }}
                >
                  <Calculator className="h-3.5 w-3.5 text-white" />
                </div>
                Warfarin Dose Calculator
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                IWPC 2009 pharmacogenetic algorithm · CYP2C9 + VKORC1 + clinical factors
              </CardDescription>
            </div>
            {/* Genotype badge */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              <Badge
                variant="outline"
                className="text-[10px] font-mono"
                style={{ borderColor: "#9381FF", color: "#9381FF" }}
              >
                CYP2C9 {cyp2c9Diplotype}
              </Badge>
              {hasWarfarinGenes && (
                <Badge variant="outline" className="text-[10px] text-green-700 border-green-300">
                  Genotype detected
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* ── Live result strip ─────────────────────────── */}
          <div className={`rounded-xl p-4 border ${catCfg.bg} ${catCfg.border} transition-all`}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                Predicted Starting Dose
              </p>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${catCfg.bg} ${catCfg.border} ${catCfg.text}`}
              >
                {catCfg.label}
              </span>
            </div>

            <div className="flex items-end gap-4">
              {/* Daily */}
              <div>
                <span className={`text-4xl font-bold ${catCfg.text}`}>
                  {result.predictedDailyDoseMg}
                </span>
                <span className="text-sm text-gray-600 ml-1">mg/day</span>
              </div>
              {/* Weekly */}
              <div className="pb-0.5">
                <p className="text-[10px] text-muted-foreground">Weekly</p>
                <p className="text-sm font-semibold text-gray-700">
                  {result.predictedWeeklyDoseMg} mg
                </p>
              </div>
              {/* Range */}
              <div className="pb-0.5">
                <p className="text-[10px] text-muted-foreground">Range</p>
                <p className="text-sm font-semibold text-gray-700">
                  {result.doseRangeLow}–{result.doseRangeHigh} mg/wk
                </p>
              </div>
            </div>

            {/* Gauge bar */}
            <div className="mt-3 h-2 w-full rounded-full bg-white/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${catCfg.bar}`}
                style={{ width: `${catCfg.pct}%` }}
              />
            </div>

            {/* Top drivers inline */}
            <div className="mt-2 flex items-center gap-3 flex-wrap">
              {result.drivers
                .filter(d => d.direction !== "neutral")
                .slice(0, 3)
                .map((d, i) => (
                  <span key={i} className="flex items-center gap-1 text-[10px] text-gray-600">
                    {d.direction === "lower"
                      ? <TrendingDown className="h-3 w-3 text-blue-500" />
                      : <TrendingUp className="h-3 w-3 text-amber-500" />}
                    {d.factor}
                  </span>
                ))}
            </div>
          </div>

          {/* ── Flags ─────────────────────────────────────── */}
          {hasFlags && (
            <div className="space-y-1.5">
              {result.flags.map((f, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200">
                  <AlertTriangle className="h-3.5 w-3.5 text-red-500 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-red-800 leading-relaxed">{f}</p>
                </div>
              ))}
            </div>
          )}

          {/* ── Patient inputs ────────────────────────────── */}
          <div>
            <button
              className="flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-gray-900 transition-colors mb-3"
              onClick={() => setShowInputs(v => !v)}
            >
              {showInputs
                ? <ChevronUp className="h-3.5 w-3.5" />
                : <ChevronDown className="h-3.5 w-3.5" />}
              Patient factors &amp; co-medications
            </button>

            {showInputs && (
              <div className="space-y-4 pl-1 border-l-2 border-purple-100">
                {/* Demographics row */}
                <div className="grid grid-cols-3 gap-3">
                  <Field
                    label="Age"
                    unit="years"
                    value={age}
                    min={18}
                    max={110}
                    onChange={setAge}
                  />
                  <Field
                    label="Height"
                    unit="cm"
                    value={heightCm}
                    min={100}
                    max={220}
                    onChange={setHeightCm}
                  />
                  <Field
                    label="Weight"
                    unit="kg"
                    value={weightKg}
                    min={30}
                    max={250}
                    onChange={setWeightKg}
                  />
                </div>

                {/* Race + VKORC1 row */}
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Race / Ancestry"
                    value={race}
                    options={[
                      { value: "white",   label: "White / European" },
                      { value: "asian",   label: "Asian" },
                      { value: "black",   label: "Black / African" },
                      { value: "other",   label: "Other" },
                      { value: "unknown", label: "Unknown" },
                    ]}
                    onChange={v => setRace(v as WarfarinInput["race"])}
                  />
                  <Select
                    label="VKORC1 rs9923231"
                    value={vkorc1}
                    options={[
                      { value: "GG",      label: "GG (wild-type)" },
                      { value: "AG",      label: "AG (heterozygous)" },
                      { value: "AA",      label: "AA (homozygous)" },
                      { value: "unknown", label: "Unknown" },
                    ]}
                    onChange={v => setVkorc1(v as WarfarinInput["vkorc1Genotype"])}
                  />
                </div>

                {/* CYP2C9 display (read-only from genotype call) */}
                <div className="rounded-lg p-2.5 bg-gray-50 border flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-muted-foreground">CYP2C9 diplotype</p>
                    <p className="text-xs font-mono font-semibold text-purple-700">
                      {cyp2c9Diplotype}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground italic">
                    auto-filled from your DNA
                  </span>
                </div>

                {/* Co-medications */}
                <div className="space-y-2.5">
                  <Toggle
                    label="Taking amiodarone"
                    hint="CYP2C9 inhibitor — reduces warfarin clearance by 30–50 %"
                    checked={onAmiodarone}
                    onChange={setOnAmiodarone}
                  />
                  <Toggle
                    label="Taking enzyme inducer"
                    hint="Rifampin, carbamazepine, or phenytoin — increases warfarin clearance"
                    checked={onEnzInduce}
                    onChange={setOnEnzInduce}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── Action row ───────────────────────────────── */}
          <div className="flex items-center justify-between pt-1 border-t gap-2 flex-wrap">
            <p className="text-[10px] text-muted-foreground leading-relaxed max-w-xs">
              Estimate only. INR monitoring and clinical titration required.
              <a
                href="https://doi.org/10.1056/NEJMoa0809329"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 text-purple-600 hover:underline"
              >
                IWPC 2009
              </a>
            </p>
            <Button
              size="sm"
              variant="outline"
              className="text-xs shrink-0"
              style={{ borderColor: "#9381FF", color: "#9381FF" }}
              onClick={() => setModalResult(result)}
            >
              <BookOpen className="h-3 w-3 mr-1" />
              Full analysis
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
