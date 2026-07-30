/**
 * GET /api/export-csv
 * Returns the user's latest DNA analysis as a CSV file download.
 * Flattens all 9 sections into rows: rsid, category, genotype, gene,
 * risk_level, clinical_significance, insight, recommendations
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { getLatestAnalysis } from "@/lib/analyses-client";

const SECTIONS = [
  ["health_insights",           "Health"],
  ["fitness_recommendations",   "Fitness"],
  ["nutrition_advice",          "Nutrition"],
  ["drug_response",             "Drug Response"],
  ["reproductive_health",       "Reproductive Health"],
  ["exercise_genomics",         "Exercise Genomics"],
  ["environmental_sensitivity", "Environmental Sensitivity"],
  ["longevity_aging",           "Longevity & Aging"],
  ["food_sensitivities",        "Food Sensitivities"],
] as const;

function escapeCsv(value: string | undefined | null): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // Wrap in quotes if contains comma, quote, or newline
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Read from local PostgreSQL
    const analysis = await getLatestAnalysis(user.id);

    if (!analysis || analysis.status !== 'completed') {
      return NextResponse.json({ error: "No completed analysis found" }, { status: 404 });
    }

    const results = analysis.results as Record<string, any>;
    const date    = new Date(analysis.created_at).toISOString().split("T")[0];

    // Build CSV rows
    const header = [
      "rsid", "category", "genotype", "gene",
      "risk_level", "clinical_significance",
      "insight", "related_conditions", "recommendations",
    ].join(",");

    const rows: string[] = [header];

    for (const [sectionKey, categoryLabel] of SECTIONS) {
      const section = results[sectionKey];
      if (!section || typeof section !== "object") continue;

      for (const [rsid, variant] of Object.entries(section)) {
        if (!variant || typeof variant !== "object") continue;
        const v = variant as any;

        const insight    = v.insight || v.advice || v.recommendation || "";
        const conditions = Array.isArray(v.related_conditions)
          ? v.related_conditions.join("; ")
          : "";
        const recs = Array.isArray(v.recommendations)
          ? v.recommendations.join("; ")
          : "";

        rows.push([
          escapeCsv(rsid),
          escapeCsv(categoryLabel),
          escapeCsv(v.genotype),
          escapeCsv(v.gene),
          escapeCsv(v.risk_level),
          escapeCsv(v.clinical_significance),
          escapeCsv(insight),
          escapeCsv(conditions),
          escapeCsv(recs),
        ].join(","));
      }
    }

    const csv = rows.join("\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type":        "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="4dna-report-${date}.csv"`,
        "Cache-Control":       "no-store",
      },
    });

  } catch (err) {
    console.error("CSV export error:", err);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
