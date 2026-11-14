/**
 * GET /api/fhir/[analysisId]
 * Returns the user's DNA analysis as a FHIR R4 Bundle.
 * Requires Enterprise plan (fhir_export feature).
 *
 * Content-Type: application/fhir+json
 */

import { createClient }  from "@/lib/supabase/server";
import { NextResponse }   from "next/server";
import { NextRequest }    from "next/server";
import { getLatestAnalysis } from "@/lib/analyses-client";
import { hasFeatureAccess } from "@/utils/feature-access";
import {
  buildFhirBundle,
  fhirBundleToJson,
  type FhirMappingInput,
} from "@/lib/fhir/fhir-mapper";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: { analysisId: string } }
) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ── Feature gate: FHIR export is Enterprise-only ─────────
    const { data: subRow } = await supabase
      .from("subscriptions")
      .select("plan_name")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    const { data: userRow } = await supabase
      .from("users")
      .select("email")
      .eq("id", user.id)
      .single();

    if (!hasFeatureAccess(subRow?.plan_name as any, "fhir_export" as any, userRow?.email)) {
      return NextResponse.json(
        { error: "FHIR export requires an Enterprise plan." },
        { status: 403 }
      );
    }

    // ── Fetch analysis from contabo-api ───────────────────────
    const analysis = await getLatestAnalysis(user.id);
    if (!analysis || analysis.status !== "completed") {
      return NextResponse.json(
        { error: "No completed analysis found" },
        { status: 404 }
      );
    }

    const results = analysis.results || {};
    const batchInfo = results.batch_info || {};

    // ── Build variants list for FHIR ──────────────────────────
    const dnaVariants: FhirMappingInput['results']['dnaVariants'] = [];

    const sections = [
      "health_insights", "fitness_recommendations", "nutrition_advice",
      "drug_response", "reproductive_health", "exercise_genomics",
      "environmental_sensitivity", "longevity_aging", "food_sensitivities",
    ];

    for (const section of sections) {
      const s = results[section];
      if (!s || typeof s !== "object") continue;
      for (const [rsid, variant] of Object.entries(s)) {
        const v = variant as any;
        dnaVariants.push({
          rsid,
          gene:                   v.gene || undefined,
          genotype:               v.genotype || "",
          clinical_significance:  v.clinical_significance || undefined,
          risk_level:             v.risk_level || undefined,
          insight:                v.insight || v.advice || undefined,
        });
      }
    }

    // ── Build FHIR input ──────────────────────────────────────
    const fhirInput: FhirMappingInput = {
      patientId:      user.id,
      organizationId: "4dna-platform",
      results: {
        dnaVariants:  dnaVariants.slice(0, 500), // cap for FHIR bundle size
        biomarkers:   results.cdss ? undefined : undefined, // attach if present
        cpicRecommendations: results.cpic?.recommendations || undefined,
        cdssAlerts:         results.cdss?.alerts || undefined,
        therapyMatches:     results.therapy?.matches || undefined,
      },
      reportDate: analysis.updated_at || analysis.created_at || new Date().toISOString(),
    };

    // ── Generate FHIR Bundle ──────────────────────────────────
    const bundle = buildFhirBundle(fhirInput);
    const json   = fhirBundleToJson(bundle);

    // ── Return with correct FHIR Content-Type ─────────────────
    return new Response(json, {
      status: 200,
      headers: {
        "Content-Type": "application/fhir+json; charset=utf-8",
        "Content-Disposition": `attachment; filename="4dna-fhir-report-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });

  } catch (err: any) {
    console.error("[FHIR] Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
