import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { analyzeWithContabo, type VariantLookupInput } from "@/lib/variant-client";

/**
 * GET /api/export-all-variants?analysis_id=XXX
 * 
 * Exports ALL variants (no filtering) as CSV for download.
 * This allows users to see complete results without storage bloat.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const analysisId = searchParams.get("analysis_id");

    if (!analysisId) {
      return NextResponse.json({ error: "analysis_id required" }, { status: 400 });
    }

    // Get the analysis (includes original_genetic_data if file was ≤ 10K variants)
    const { getLatestAnalysis } = await import("@/lib/analyses-client");
    const analysis = await getLatestAnalysis(user.id);

    if (!analysis || analysis.id !== analysisId) {
      return NextResponse.json({ error: "Analysis not found" }, { status: 404 });
    }

    const originalData = analysis.results?.original_genetic_data;

    if (!originalData) {
      return NextResponse.json({ 
        error: "Original data not available (file too large or too old)" 
      }, { status: 404 });
    }

    // Re-run analysis without filtering
    const variantInputs: VariantLookupInput[] = Object.entries(originalData).map(([rsid, data]: [string, any]) => ({
      rsid,
      chromosome: data.chromosome,
      position: data.position,
      genotype: data.genotype,
    }));

    const contaboResponse = await analyzeWithContabo(variantInputs, user.id);

    if (!contaboResponse) {
      return NextResponse.json({ 
        error: "Database not available" 
      }, { status: 503 });
    }

    // Generate CSV with ALL results (no filtering)
    const csv = generateCSV(contaboResponse.results);

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="all-variants-${analysisId}.csv"`,
      },
    });

  } catch (error) {
    console.error("Error exporting variants:", error);
    return NextResponse.json({ error: "Failed to export" }, { status: 500 });
  }
}

function generateCSV(results: any[]): string {
  const headers = [
    'rsid',
    'chromosome',
    'position',
    'genotype',
    'gene_symbol',
    'clinical_significance',
    'risk_level',
    'primary_condition',
    'allele_frequency',
    'source'
  ];

  const rows = results.map(v => [
    v.rsid || '',
    v.chromosome || '',
    v.position || '',
    v.genotype || '',
    v.gene_symbol || '',
    v.clinical_significance || '',
    v.risk_level || '',
    v.primary_condition || '',
    v.allele_frequency || '',
    v.source || 'database'
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(escapeCSV).join(','))
  ].join('\n');

  return csvContent;
}

function escapeCSV(value: any): string {
  const str = String(value || '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
