/**
 * GET /api/fhir/[analysisId]
 * Returns the user's PGx analysis as a FHIR R4 Bundle.
 *
 * Uses pgxReportToFhirJson() from pgx-report-generator   the structured
 * per-gene PgxReport (with diplotypes, phenotypes, drug lists, alerts)
 * rather than the flat AI section JSON used previously.
 *
 * Content-Type: application/fhir+json
 * Feature gate: Enterprise plan (fhir_export) OR superadmin
 */

import { createClient }       from "@/lib/supabase/server";
import { NextResponse }        from "next/server";
import { NextRequest }         from "next/server";
import { getLatestAnalysis }   from "@/lib/analyses-client";
import { hasFeatureAccess }    from "@/utils/feature-access";
import { pgxReportToFhirJson } from "@/lib/cdss/pgx-report-generator";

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

    // ── Feature gate: Enterprise plan or superadmin ───────────
    const { data: subRow } = await supabase
      .from("subscriptions")
      .select("plan_name")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing"])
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
        {
          error:  "FHIR export requires an Enterprise plan.",
          loinc:  "81247-9",
          detail: "Upgrade at /pricing to export FHIR R4 pharmacogenomic bundles.",
        },
        { status: 403 }
      );
    }

    // ── Fetch completed analysis ──────────────────────────────
    const analysis = await getLatestAnalysis(user.id);
    if (!analysis || analysis.status !== "completed") {
      return NextResponse.json(
        { error: "No completed analysis found for this user." },
        { status: 404 }
      );
    }

    const results = analysis.results || {};

    // ── Use pgx_report if available (preferred path) ──────────
    if (results.pgx_report) {
      const fhirJson = pgxReportToFhirJson(results.pgx_report, user.id);
      const json     = JSON.stringify(fhirJson, null, 2);
      const date     = new Date(analysis.updated_at || analysis.created_at).toISOString().split("T")[0];

      return new Response(json, {
        status:  200,
        headers: {
          "Content-Type":        "application/fhir+json; charset=utf-8",
          "Content-Disposition": `attachment; filename="4dna-pgx-fhir-${date}.json"`,
          "X-FHIR-Version":      "R4",
          "X-FHIR-Profile":      "http://hl7.org/fhir/uv/genomics-reporting/StructureDefinition/genomics-report",
          "X-Source":            "pgx_report",
        },
      });
    }

    // ── Fallback: build a minimal FHIR Bundle from CPIC calls ──
    // Used when pgx_report was not generated (older analyses).
    const cpic   = results.cpic   || {};
    const cdss   = results.cdss   || {};
    const therapy = results.therapy || {};

    const genotypeCalls: Array<{ gene: string; diplotype: string; phenotype: string }> =
      cpic.genotypeCalls || [];

    const bundle = {
      resourceType: "Bundle",
      type:         "collection",
      id:           `fallback-${analysis.id}`,
      timestamp:    new Date().toISOString(),
      meta: {
        profile: ["http://hl7.org/fhir/uv/genomics-reporting/StructureDefinition/genomics-report"],
        tag: [{ code: "fallback", display: "pgx_report not available   built from cpic.genotypeCalls" }],
      },
      entry: [
        // DiagnosticReport resource
        {
          resource: {
            resourceType: "DiagnosticReport",
            id:           analysis.id,
            status:       "final",
            code: {
              coding: [{ system: "http://loinc.org", code: "81247-9", display: "Pharmacogenomics report" }],
            },
            subject:    { reference: `Patient/${user.id}` },
            issued:     analysis.updated_at || analysis.created_at,
            conclusion: `${genotypeCalls.length} pharmacogenomic gene(s) analysed.`,
            result:     genotypeCalls.map((_: any, i: number) => ({
              reference: `Observation/${analysis.id}-gene-${i}`,
            })),
          },
        },
        // One Observation per gene call
        ...genotypeCalls.map((gc: any, i: number) => ({
          resource: {
            resourceType: "Observation",
            id:           `${analysis.id}-gene-${i}`,
            status:       "final",
            category: [{
              coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: "laboratory" }],
            }],
            code: {
              coding: [{ system: "http://loinc.org", code: "79716-7", display: "Pharmacogenomics" }],
              text: `${gc.gene} Pharmacogenomics`,
            },
            subject:     { reference: `Patient/${user.id}` },
            valueString: gc.phenotype,
            component: [
              { code: { text: "Gene" },      valueString: gc.gene },
              { code: { text: "Diplotype" }, valueString: gc.diplotype },
              { code: { text: "Phenotype" }, valueString: gc.phenotype },
            ],
          },
        })),
        // Contraindicated drugs (from CDSS)
        ...(cdss.contraindicatedDrugs?.length > 0 ? [{
          resource: {
            resourceType: "Observation",
            id:           `${analysis.id}-contraindications`,
            status:       "final",
            code: {
              coding: [{ system: "http://loinc.org", code: "51968-6", display: "Genetic disease analysis" }],
              text: "Contraindicated medications",
            },
            subject: { reference: `Patient/${user.id}` },
            valueString: cdss.contraindicatedDrugs.join(", "),
            interpretation: [{
              coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation", code: "A", display: "Abnormal" }],
            }],
          },
        }] : []),
      ],
    };

    const json = JSON.stringify(bundle, null, 2);
    const date = new Date(analysis.updated_at || analysis.created_at).toISOString().split("T")[0];

    return new Response(json, {
      status:  200,
      headers: {
        "Content-Type":        "application/fhir+json; charset=utf-8",
        "Content-Disposition": `attachment; filename="4dna-pgx-fhir-${date}.json"`,
        "X-FHIR-Version":      "R4",
        "X-Source":            "cpic_fallback",
      },
    });

  } catch (err: any) {
    console.error("[FHIR] Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
