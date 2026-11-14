/**
 * GET /api/hl7/[analysisId]
 * Returns the user's DNA analysis as an HL7 v2.5 ORU_R01 message.
 * Requires Enterprise plan (hl7_export feature).
 *
 * Content-Type: application/hl7-v2
 */

import { createClient }  from "@/lib/supabase/server";
import { NextRequest }    from "next/server";
import { NextResponse }   from "next/server";
import { getLatestAnalysis } from "@/lib/analyses-client";
import { hasFeatureAccess } from "@/utils/feature-access";
import { buildHl7Message, validateHl7Message } from "@/lib/fhir/hl7-builder";
import type { FhirMappingInput }  from "@/lib/fhir/fhir-mapper";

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

    // ── Feature gate ─────────────────────────────────────────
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

    if (!hasFeatureAccess(subRow?.plan_name as any, "hl7_export" as any, userRow?.email)) {
      return NextResponse.json({ error: "HL7 export requires an Enterprise plan." }, { status: 403 });
    }

    // ── Fetch analysis ────────────────────────────────────────
    const analysis = await getLatestAnalysis(user.id);
    if (!analysis || analysis.status !== "completed") {
      return NextResponse.json({ error: "No completed analysis found" }, { status: 404 });
    }

    const results = analysis.results || {};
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
          gene:                  v.gene || undefined,
          genotype:              v.genotype || "",
          clinical_significance: v.clinical_significance || undefined,
          risk_level:            v.risk_level || undefined,
          insight:               v.insight || undefined,
        });
      }
    }

    const fhirInput: FhirMappingInput = {
      patientId:      user.id,
      organizationId: "4dna-platform",
      results: {
        dnaVariants:         dnaVariants.slice(0, 300),
        cpicRecommendations: results.cpic?.recommendations || undefined,
        cdssAlerts:          results.cdss?.alerts || undefined,
        therapyMatches:      results.therapy?.matches || undefined,
      },
      reportDate: analysis.updated_at || new Date().toISOString(),
    };

    // ── Build HL7 message ─────────────────────────────────────
    const { searchParams } = new URL(request.url);
    const message = buildHl7Message(fhirInput, {
      sendingApplication:   "4DNA",
      sendingFacility:       searchParams.get("facility") || "4DNA-LAB",
      receivingApplication:  searchParams.get("receivingApp") || "EHR",
      receivingFacility:    searchParams.get("receivingFacility") || "HOSPITAL",
      messageType:          "ORU_R01",
    });

    // Validate
    const validation = validateHl7Message(message.raw);
    if (!validation.valid) {
      console.error("[HL7] Invalid message:", validation.errors);
    }

    return new Response(message.raw, {
      status: 200,
      headers: {
        "Content-Type": "application/hl7-v2; charset=utf-8",
        "Content-Disposition": `attachment; filename="4dna-hl7-${message.control_id}.hl7"`,
        "X-HL7-Control-ID": message.control_id,
        "X-HL7-Valid": String(validation.valid),
      },
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
