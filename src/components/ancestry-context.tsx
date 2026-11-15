"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Globe, AlertTriangle, Info } from "lucide-react";

interface AncestryContextData {
  gene: string;
  ancestry: string;
  prevalence: string;
  clinicalNote: string;
  extraContext: string;
  priority: string;
}

const ANCESTRY_LABELS: Record<string, string> = {
  sub_saharan_african: "Sub-Saharan African",
  east_asian: "East Asian",
  south_asian: "South Asian",
  european: "European",
  latin_american: "Latin American",
  middle_eastern: "Middle Eastern",
  ashkenazi_jewish: "Ashkenazi Jewish",
  southeast_asian: "Southeast Asian",
  mixed: "Mixed Ancestry",
  unknown: "Unknown",
};

export default function AncestryContext() {
  const [ancestry, setAncestry] = useState<string>("");
  const [contexts, setContexts] = useState<AncestryContextData[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/analyze-dna", { credentials: "include" });
        if (!res.ok) return;
        const d = await res.json();
        if (d.status === "completed" && d.results?.pgx_report?.geneCards) {
          // Try to infer ancestry from existing data (future: from ancestry analysis)
          // For now, default to showing context for all ancestries
          const cards = d.results.pgx_report.geneCards;
          const allContexts: AncestryContextData[] = [];

          // Pull ancestry contexts from pgx_report if available
          if (d.results.pgx_report?.ancestryContexts) {
            setContexts(d.results.pgx_report.ancestryContexts);
          }
          setAncestry(d.results.pgx_report?.inferredAncestry || "");
        }
      } catch { /* non-fatal */ }
      finally { setLoading(false); }
    }
    fetchData();
  }, []);

  if (loading || contexts.length === 0) {
    // Show informational card explaining the feature
    return (
      <Card className="border-0" style={{ backgroundColor: '#9381FF' }}>
        <CardContent className="pt-4">
          <div className="flex items-start gap-2">
            <Globe className="h-4 w-4 text-white mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-white">Ancestry-Aware PGx</p>
              <p className="text-[11px] text-white/80 mt-1">
                Many pharmacogenomic variants have different frequencies and clinical significance depending on your ancestry.
                For example, CYP2B6*6 affects 30-40% of Africans but only 15-20% of Europeans — and the efavirenz toxicity risk is much higher in African populations.
              </p>
              <p className="text-[11px] text-white/60 mt-1">
                Ancestry-specific context will appear here once ancestry analysis is available.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Globe className="h-4 w-4 text-blue-500" />
          Ancestry-Aware PGx Context
          {ancestry && (
            <Badge variant="outline" className="text-[10px] ml-1">
              {ANCESTRY_LABELS[ancestry] || ancestry}
            </Badge>
          )}
        </CardTitle>
        <CardDescription className="text-xs">
          Population-specific clinical notes for your pharmacogenomic findings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {contexts.map((ctx, i) => (
          <div key={i} className={`border rounded-lg p-3 ${ctx.priority === 'high' ? 'border-amber-200 bg-amber-50' : 'border-gray-200 bg-white'}`}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-sm font-mono font-semibold text-purple-700">{ctx.gene}</span>
              <Badge variant="outline" className={`text-[10px] ${ctx.priority === 'high' ? 'text-amber-700 border-amber-300' : ''}`}>
                {ctx.priority === 'high' ? '⚠️ High Priority' : ctx.priority === 'medium' ? '⚡ Medium' : 'ℹ️ Low'}
              </Badge>
            </div>

            <p className="text-xs text-gray-600 mb-1">
              <span className="font-medium">Prevalence:</span> {ctx.prevalence}
            </p>

            <p className="text-xs text-gray-700 leading-relaxed mb-1">{ctx.clinicalNote}</p>

            {ctx.extraContext && (
              <p className="text-[11px] text-muted-foreground italic">{ctx.extraContext}</p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
