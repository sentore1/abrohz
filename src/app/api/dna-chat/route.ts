import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLatestAnalysis } from "@/lib/analyses-client";

export const runtime = "nodejs";
export const maxDuration = 60;

// ─────────────────────────────────────────────────────────────
// Build a compact DNA context string from analysis results.
//
// Strategy:
//   1. Prioritise sections relevant to the current question
//   2. Hard-cap at MAX_CHARS to stay well under Groq's 6k-token limit
//   3. For each section, prefer high/medium risk variants first
// ─────────────────────────────────────────────────────────────
const MAX_VARIANTS_PER_SECTION = 5;   // 5 × 9 sections = 45 lines max
const MAX_CONTEXT_CHARS        = 6_000; // ~1 500 tokens   safe for all models

// Keywords that hint which sections are most relevant to a question
const SECTION_KEYWORDS: Record<string, string[]> = {
  food_sensitivities:       ["milk", "lactose", "dairy", "gluten", "wheat", "food", "eat", "drink", "intolerance", "sensitivity", "digest"],
  nutrition_advice:         ["vitamin", "nutrient", "diet", "supplement", "omega", "iron", "folate", "nutrition", "eat", "food"],
  drug_response:            ["drug", "medication", "medicine", "pill", "prescription", "caffeine", "alcohol", "metabolize", "pharmacol"],
  health_insights:          ["health", "disease", "risk", "heart", "cancer", "diabetes", "condition", "cardiovascular", "blood"],
  fitness_recommendations:  ["exercise", "sport", "gym", "workout", "strength", "endurance", "muscle", "training", "athlete"],
  exercise_genomics:        ["exercise", "sport", "gym", "workout", "strength", "endurance", "muscle", "training", "athlete", "performance"],
  longevity_aging:          ["age", "aging", "longevity", "lifespan", "telomere", "older", "live longer"],
  environmental_sensitivity:["uv", "sun", "light", "noise", "allerg", "pollution", "chemical", "environment", "sensitive"],
  reproductive_health:      ["fertility", "pregnant", "reproduction", "hormone", "estrogen", "testosterone", "folic"],
};

function rankSections(question: string): string[] {
  const q = question.toLowerCase();
  const all = Object.keys(SECTION_KEYWORDS);

  const scored = all.map((section) => ({
    section,
    score: SECTION_KEYWORDS[section].filter((kw) => q.includes(kw)).length,
  }));

  // Sections with hits first (desc score), then the rest in original order
  const hits    = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  const rest    = scored.filter((s) => s.score === 0);
  return [...hits, ...rest].map((s) => s.section);
}

const SECTION_LABELS: Record<string, string> = {
  health_insights:          "Health Insights",
  fitness_recommendations:  "Fitness",
  nutrition_advice:         "Nutrition",
  drug_response:            "Drug Response",
  reproductive_health:      "Reproductive Health",
  exercise_genomics:        "Exercise Genomics",
  environmental_sensitivity:"Environmental Sensitivity",
  longevity_aging:          "Longevity & Aging",
  food_sensitivities:       "Food Sensitivities",
};

function buildDnaContext(results: any, lastQuestion = ""): string {
  if (!results) return "No DNA analysis results available.";

  const lines: string[] = [];

  const batchInfo = results.batch_info;
  if (batchInfo) {
    lines.push(
      `Variants analysed: ${batchInfo.total_variants?.toLocaleString() ?? "unknown"} (${batchInfo.db_coverage_pct ?? "?"}% DB coverage)`,
      ""
    );
  }

  const orderedSections = rankSections(lastQuestion);

  for (const key of orderedSections) {
    const section = results[key];
    if (!section || typeof section !== "object") continue;

    // Sort entries: high risk first, then medium, then others
    const RISK_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2, unknown: 3 };
    const entries = Object.entries(section)
      .filter(([, v]) => v && typeof v === "object")
      .sort(([, a]: any, [, b]: any) => {
        const ra = RISK_ORDER[a.risk_level ?? "unknown"] ?? 3;
        const rb = RISK_ORDER[b.risk_level ?? "unknown"] ?? 3;
        return ra - rb;
      })
      .slice(0, MAX_VARIANTS_PER_SECTION);

    if (entries.length === 0) continue;

    lines.push(`=== ${SECTION_LABELS[key] ?? key} ===`);
    for (const [rsid, variant] of entries) {
      const v = variant as any;
      const insight =
        v.insight ?? v.advice ?? v.recommendation ?? v.response ??
        v.performance ?? v.sensitivity ?? v.aging_factor ?? "";
      if (!insight) continue;
      const genotype = v.genotype ?? "?";
      const gene     = v.gene ? ` (${v.gene})` : "";
      const risk     = v.risk_level && v.risk_level !== "unknown" ? ` [${v.risk_level}]` : "";
      // Truncate very long individual insights
      const shortInsight = insight.length > 200 ? insight.slice(0, 197) + "…" : insight;
      lines.push(`• ${rsid}${gene} ${genotype}${risk}: ${shortInsight}`);
    }
    lines.push("");

    // Stop adding sections once we've hit the character budget
    if (lines.join("\n").length >= MAX_CONTEXT_CHARS) break;
  }

  const ctx = lines.join("\n");
  return ctx.length > MAX_CONTEXT_CHARS ? ctx.slice(0, MAX_CONTEXT_CHARS) + "\n…(truncated)" : ctx;
}

// ─────────────────────────────────────────────────────────────
// POST /api/dna-chat
// Body: { messages: { role: string; content: string }[] }
// Returns: { reply: string; provider: string }
// ─────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    // ── Auth ──────────────────────────────────────────────────
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ── Parse body ────────────────────────────────────────────
    const body = await request.json();
    const messages: { role: string; content: string }[] = body.messages ?? [];

    if (!messages.length) {
      return NextResponse.json({ error: "No messages provided" }, { status: 400 });
    }

    // ── Fetch user's DNA analysis   required before anything ─
    const analysis = await getLatestAnalysis(user.id);

    // Hard gate: refuse if no completed results exist
    if (!analysis || analysis.status !== "completed" || !analysis.results) {
      return NextResponse.json(
        { error: "No completed DNA analysis found. Upload your DNA file first." },
        { status: 422 }
      );
    }

    // Use the last user message to prioritise relevant sections
    const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const dnaContext = buildDnaContext(analysis.results, lastQuestion);
    const hasResults = true;

    // ── Build system prompt ───────────────────────────────────
    const systemPrompt = `You are a friendly, knowledgeable DNA health assistant for fourdna.com.
You have access to this user's personal genetic analysis results.
Answer questions in plain, conversational language   no jargon unless asked.
Always clarify that your answers are informational, not medical advice.
If the user asks something not covered by their DNA data, say so honestly.

USER'S DNA ANALYSIS SUMMARY:
${dnaContext}`;

    // ── Call Groq with multi-key rotation ─────────────────────

    const chatMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    // ── Collect all configured Groq keys ─────────────────────
    const groqKeys = [
      process.env.GROQ_API_KEY,
      process.env.GROQ_API_KEY_2,
      process.env.GROQ_API_KEY_3,
      process.env.GROQ_API_KEY_4,
    ].filter((k): k is string => !!k && !k.startsWith("your_"));

    // ── Model preference order ────────────────────────────────
    const GROQ_MODELS = [
      "groq/compound",
      "openai/gpt-oss-20b",
      "qwen/qwen3.6-27b",
      "groq/compound-mini",
    ];

    // Try every key × every model   move to the next key on 429
    for (const key of groqKeys) {
      for (const model of GROQ_MODELS) {
        let groqRes: Response;
        try {
          groqRes = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${key}`,
              },
              body: JSON.stringify({
                model,
                messages: chatMessages,
                max_tokens: 1024,
                temperature: 0.7,
              }),
              signal: AbortSignal.timeout(20_000),
            }
          );
        } catch (fetchErr: any) {
          console.error(`[dna-chat] fetch error (key …${key.slice(-4)}, ${model}):`, fetchErr.message);
          break; // network error   skip this key entirely
        }

        if (groqRes.ok) {
          const data = await groqRes.json();
          return NextResponse.json({
            reply: data.choices[0].message.content,
            provider: "groq",
            model,
          });
        }

        const errText = await groqRes.text().catch(() => "");
        console.error(`[dna-chat] key …${key.slice(-4)} / ${model} → HTTP ${groqRes.status}:`, errText.slice(0, 120));

        if (groqRes.status === 429 || groqRes.status === 413) {
          // Rate-limited or payload too large   try next model
          continue;
        }
        if (groqRes.status === 404 || groqRes.status === 503) {
          // Model unavailable on this key   try next model
          continue;
        }
        // Any other error (401, 400…)   bad key or bad request, skip key
        break;
      }
    }

    return NextResponse.json(
      { error: "All AI providers are currently rate-limited. Please try again in a moment." },
      { status: 503 }
    );
  } catch (error: any) {
    console.error("[dna-chat] Unhandled error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
