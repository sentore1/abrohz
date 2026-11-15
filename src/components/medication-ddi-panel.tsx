"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import {
  Pill, Plus, X, AlertTriangle, ShieldAlert,
  Info, CheckCircle2, ArrowRight, Loader2,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface DrugInteraction {
  drug1: string; drug2: string; severity: string;
  mechanism: string; description: string; recommendation: string;
  evidence: string; manageable: boolean; monitorParam: string;
}

interface DdiResult {
  interactions: DrugInteraction[];
  criticalPairs: string[];
  summary: string;
  highestSeverity: string;
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-100 text-red-800 border-red-300",
  danger:   "bg-orange-100 text-orange-800 border-orange-300",
  warning:  "bg-amber-100 text-amber-800 border-amber-300",
  caution:  "bg-blue-100 text-blue-800 border-blue-300",
  info:     "bg-gray-100 text-gray-700 border-gray-200",
};

// ─────────────────────────────────────────────────────────────
// Common drug suggestions
// ─────────────────────────────────────────────────────────────

const COMMON_DRUGS = [
  "warfarin","aspirin","clopidogrel","metformin","atorvastatin",
  "simvastatin","omeprazole","amiodarone","fluconazole","metoprolol",
  "codeine","tramadol","fluoxetine","sertraline","paroxetine",
  "rifampicin","isoniazid","efavirenz","dolutegravir","tenofovir",
  "tamoxifen","ibuprofen","naproxen","clarithromycin","azithromycin",
  "ciprofloxacin","metronidazole","tacrolimus","cyclosporine",
  "azathioprine","mercaptopurine","irinotecan","fluorouracil",
  "capecitabine","methadone","bupropion","carbamazepine","phenytoin",
  "haloperidol","linezolid","gentamicin","tobramycin","dapsone",
];

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

export default function MedicationDdiPanel() {
  const [inputValue, setInputValue]       = useState("");
  const [medications, setMedications]     = useState<string[]>([]);
  const [ddiResult, setDdiResult]         = useState<DdiResult | null>(null);
  const [checking, setChecking]           = useState(false);
  const [suggestions, setSuggestions]     = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // ── Autocomplete ────────────────────────────────────────
  const handleInputChange = (val: string) => {
    setInputValue(val);
    if (val.length >= 2) {
      const matches = COMMON_DRUGS.filter(d => d.toLowerCase().includes(val.toLowerCase()) && !medications.includes(d));
      setSuggestions(matches.slice(0, 6));
      setShowSuggestions(matches.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const addMedication = (drug: string) => {
    const clean = drug.trim().toLowerCase();
    if (clean && !medications.includes(clean)) {
      setMedications(prev => [...prev, clean]);
    }
    setInputValue("");
    setSuggestions([]);
    setShowSuggestions(false);
    setDdiResult(null);
  };

  const removeMedication = (drug: string) => {
    setMedications(prev => prev.filter(m => m !== drug));
    setDdiResult(null);
  };

  // ── DDI Check ───────────────────────────────────────────
  const checkInteractions = async () => {
    if (medications.length < 2) return;
    setChecking(true);
    try {
      const res = await fetch("/api/check-ddi", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ medications }),
      });
      if (res.ok) {
        const data = await res.json();
        setDdiResult(data);
      }
    } catch (err) {
      console.error("DDI check failed:", err);
    } finally {
      setChecking(false);
    }
  };

  // ── Render ───────────────────────────────────────────────
  const severityIcon = (s: string) => {
    if (s === "critical" || s === "danger") return <ShieldAlert className="h-4 w-4 text-red-600" />;
    if (s === "warning")                    return <AlertTriangle className="h-4 w-4 text-amber-600" />;
    return <Info className="h-4 w-4 text-blue-500" />;
  };

  return (
    <div className="space-y-4">
      {/* Input section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Pill className="h-4 w-4 text-purple-600" />
            My Current Medications
          </CardTitle>
          <CardDescription className="text-xs">
            Enter your medications to check for drug-drug interactions based on your genetic profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Medication chips */}
          {medications.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {medications.map(med => (
                <Badge key={med} variant="secondary" className="text-xs flex items-center gap-1 pl-2 pr-1">
                  {med}
                  <button onClick={() => removeMedication(med)} className="hover:text-red-600 transition-colors ml-1">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}

          {/* Input + autocomplete */}
          <div className="relative">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Input
                  placeholder="Type a medication name..."
                  value={inputValue}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && inputValue.trim()) addMedication(inputValue); }}
                  className="text-sm"
                />
                {showSuggestions && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                    {suggestions.map(s => (
                      <button
                        key={s} onClick={() => addMedication(s)}
                        className="w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 capitalize"
                      >{s}</button>
                    ))}
                  </div>
                )}
              </div>
              <Button size="sm" variant="outline" onClick={() => inputValue.trim() && addMedication(inputValue)}
                disabled={!inputValue.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Common drug quick-add */}
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Common medications:</p>
            <div className="flex flex-wrap gap-1">
              {["warfarin","aspirin","clopidogrel","omeprazole","atorvastatin","metformin","fluoxetine","rifampicin","efavirenz","isoniazid"].map(d => (
                !medications.includes(d) && (
                  <button key={d} onClick={() => addMedication(d)}
                    className="text-[10px] px-2 py-0.5 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-gray-300 transition-colors capitalize">
                    {d}
                  </button>
                )
              ))}
            </div>
          </div>

          {/* Check button */}
          <Button
            className="w-full text-sm"
            onClick={checkInteractions}
            disabled={medications.length < 2 || checking}
          >
            {checking
              ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Checking interactions...</>
              : <><ArrowRight className="h-4 w-4 mr-2" />Check Drug Interactions ({medications.length} drugs)</>
            }
          </Button>
          {medications.length === 1 && (
            <p className="text-xs text-center text-muted-foreground">Add at least one more medication to check interactions.</p>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {ddiResult && (
        <Card className={ddiResult.interactions.length > 0 ? "border-amber-200" : "border-green-200"}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              {ddiResult.interactions.length > 0
                ? <AlertTriangle className="h-4 w-4 text-amber-600" />
                : <CheckCircle2 className="h-4 w-4 text-green-600" />}
              Drug Interaction Results
            </CardTitle>
            <CardDescription className="text-xs">{ddiResult.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {ddiResult.interactions.length === 0 ? (
              <div className="flex items-center gap-2 p-3 rounded border-0" style={{ backgroundColor: '#D5B9B2' }}>
                <CheckCircle2 className="h-4 w-4 text-gray-800 shrink-0" />
                <p className="text-sm text-gray-800">No significant interactions detected between your current medications.</p>
              </div>
            ) : (
              ddiResult.interactions.map((ddi, i) => (
                <div key={i} className="border rounded-lg p-3 bg-white space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {severityIcon(ddi.severity)}
                      <div>
                        <p className="text-sm font-semibold text-gray-900 capitalize">
                          {ddi.drug1} + {ddi.drug2}
                        </p>
                        <p className="text-xs text-muted-foreground">{ddi.mechanism}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${SEVERITY_COLORS[ddi.severity] || SEVERITY_COLORS.info}`}>
                      {ddi.severity}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 leading-relaxed">{ddi.description}</p>

                  <div className="p-2 rounded bg-purple-50 border border-purple-100">
                    <p className="text-xs text-purple-900 font-medium">Recommendation: {ddi.recommendation}</p>
                  </div>

                  {ddi.monitorParam && (
                    <p className="text-[10px] text-muted-foreground">Monitor: {ddi.monitorParam}</p>
                  )}

                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {ddi.evidence}
                    </Badge>
                    {!ddi.manageable && (
                      <Badge className="text-[10px] bg-red-600 hover:bg-red-700">Avoid combination</Badge>
                    )}
                    {ddi.manageable && (
                      <Badge variant="outline" className="text-[10px] text-green-600 border-green-300">Manageable</Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
