"use client";

/**
 * PgxFhirExport
 * Downloads a FHIR R4 Bundle (JSON) containing the user's
 * pharmacogenomic DiagnosticReport and Observation resources.
 *
 * Uses the existing fhir-mapper.ts buildFhirBundle() function.
 * The bundle can be imported into any FHIR-compatible EHR.
 */

import { useState } from "react";
import { Button }   from "./ui/button";
import { Download, Loader2 } from "lucide-react";
import {
  buildFhirBundle,
  fhirBundleToJson,
  type FhirMappingInput,
} from "@/lib/fhir/fhir-mapper";
import type { CpicRecommendation } from "@/lib/cdss/cpic-engine";

interface Props {
  userId:        string;
  genotypeCalls: Array<{ gene: string; diplotype: string; phenotype: string }>;
  cpicRecs?:     CpicRecommendation[];
  disabled?:     boolean;
}

export default function PgxFhirExport({ userId, genotypeCalls, cpicRecs = [], disabled }: Props) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (disabled || !genotypeCalls.length) return;
    setExporting(true);

    try {
      // Map genotype calls to FHIR-compatible variant format
      const dnaVariants: FhirMappingInput["results"]["dnaVariants"] =
        genotypeCalls.map(gc => ({
          rsid:                  gc.gene,          // gene name used as identifier
          gene:                  gc.gene,
          genotype:              gc.diplotype,
          clinical_significance: gc.phenotype,
          risk_level:            "unknown",
          insight:               `${gc.gene} ${gc.phenotype} (${gc.diplotype})`,
        }));

      const input: FhirMappingInput = {
        patientId:      userId,
        organizationId: "4dna-platform",
        results: {
          dnaVariants,
          cpicRecommendations: cpicRecs,
        },
        reportDate: new Date().toISOString(),
      };

      const bundle = buildFhirBundle(input);
      const json   = fhirBundleToJson(bundle);

      // Download as .json file
      const blob = new Blob([json], { type: "application/fhir+json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `4dna-pgx-fhir-r4-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("FHIR export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      className="text-xs border-purple-300 hover:bg-purple-50"
      onClick={handleExport}
      disabled={disabled || exporting || !genotypeCalls.length}
      title="Export as FHIR R4 Bundle (JSON) for EHR integration"
    >
      {exporting
        ? <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
        : <Download className="h-3 w-3 mr-1.5" />}
      FHIR R4 Export
    </Button>
  );
}
