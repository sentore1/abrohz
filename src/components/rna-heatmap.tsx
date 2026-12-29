"use client";

/**
 * RnaHeatmap
 * Top-N differentially expressed genes displayed as a colour-coded heatmap.
 *
 * Layout: genes on Y-axis, single sample column on X-axis.
 * Colour encodes log₂FC magnitude and direction:
 *   deep red  → strongly upregulated   (log2FC ≥ +2)
 *   light red → mildly upregulated     (log2FC +1 to +2)
 *   white     → near-zero / normal
 *   light blue→ mildly downregulated   (log2FC −1 to −2)
 *   deep blue → strongly downregulated (log2FC ≤ −2)
 *
 * When log2FC is unavailable, TPM-based z-scores are used.
 *
 * Uses pure SVG   no additional chart library needed.
 */

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface HeatmapGene {
  gene_id:    string;
  gene_name?: string;
  log2fc?:    number | null;
  tpm?:       number | null;
  padj?:      number | null;
  significance_tier?: string;
  expression_level?: string;
}

// ─────────────────────────────────────────────────────────────
// Colour scale: value in [−1, 1] → hex colour
// −1 = deep blue, 0 = white, +1 = deep red
// ─────────────────────────────────────────────────────────────

function valueToColor(v: number): string {
  // Clamp to [−1, 1]
  const t = Math.max(-1, Math.min(1, v));
  if (t >= 0) {
    // white → red
    const r = 255;
    const g = Math.round(255 * (1 - t));
    const b = Math.round(255 * (1 - t));
    return `rgb(${r},${g},${b})`;
  } else {
    // white → blue
    const r = Math.round(255 * (1 + t));
    const g = Math.round(255 * (1 + t));
    const b = 255;
    return `rgb(${r},${g},${b})`;
  }
}

// ─────────────────────────────────────────────────────────────
// Normalise a list of values to [−1, 1] for colour mapping
// ─────────────────────────────────────────────────────────────

function normaliseValues(vals: number[]): number[] {
  const absMax = Math.max(...vals.map(Math.abs), 0.001);
  return vals.map(v => v / absMax);
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

interface RnaHeatmapProps {
  genes:    HeatmapGene[];
  topN?:    number;    // default 50
  sampleLabel?: string; // default "Sample"
}

export default function RnaHeatmap({
  genes,
  topN         = 50,
  sampleLabel  = "Sample",
}: RnaHeatmapProps) {
  const [hoveredGene, setHoveredGene] = useState<string | null>(null);

  // ── Select and sort top N genes ──────────────────────────
  const topGenes = useMemo<HeatmapGene[]>(() => {
    const hasLog2fc = genes.some(g => g.log2fc != null);

    const scored = genes.map(g => ({
      ...g,
      _score: hasLog2fc
        ? Math.abs(g.log2fc ?? 0)
        : Math.abs(g.tpm ?? 0),
    }));

    // If DE data: significant genes first, then rank by |log2FC|
    if (hasLog2fc) {
      scored.sort((a, b) => {
        const aSig = a.padj != null && a.padj < 0.05 ? 0 : 1;
        const bSig = b.padj != null && b.padj < 0.05 ? 0 : 1;
        if (aSig !== bSig) return aSig - bSig;
        return b._score - a._score;
      });
    } else {
      scored.sort((a, b) => b._score - a._score);
    }

    return scored.slice(0, topN);
  }, [genes, topN]);

  // ── Compute normalised colour values ────────────────────
  const { normValues, hasLog2fc } = useMemo(() => {
    const hasL2 = topGenes.some(g => g.log2fc != null);
    const raw   = topGenes.map(g =>
      hasL2 ? (g.log2fc ?? 0) : (g.tpm ?? 0)
    );
    return { normValues: normaliseValues(raw), hasLog2fc: hasL2 };
  }, [topGenes]);

  if (topGenes.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          No expression data available for heatmap. Upload a file with log₂FC or TPM values.
        </CardContent>
      </Card>
    );
  }

  // ── SVG layout constants ─────────────────────────────────
  const CELL_H      = 22;    // height per gene row
  const CELL_W      = 48;    // width of the value cell
  const LABEL_W     = 130;   // gene name column width
  const PADJ_W      = 56;    // padj column width
  const VAL_W       = 72;    // log2FC/TPM text column
  const HEADER_H    = 36;    // top header row height
  const LEGEND_H    = 28;    // bottom legend height

  const svgW = LABEL_W + CELL_W + PADJ_W + VAL_W + 8;
  const svgH = HEADER_H + topGenes.length * CELL_H + LEGEND_H + 8;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div>
            <CardTitle className="text-sm sm:text-base flex items-center gap-2">
              <span className="text-purple-600">▦</span>
              Expression Heatmap
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Top {topGenes.length} genes by {hasLog2fc ? "|log₂FC|" : "TPM"} ·
              {hasLog2fc ? " colour = log₂FC" : " colour = TPM (normalised)"}
              · hover a row for details
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            {/* Colour legend */}
            <div className="flex items-center gap-1">
              <div style={{ background: "rgb(0,0,255)", width: 10, height: 10, borderRadius: 2 }} />
              <span>Down</span>
            </div>
            <div className="flex items-center gap-1">
              <div style={{ background: "rgb(255,255,255)", width: 10, height: 10, borderRadius: 2, border: "1px solid #e2e8f0" }} />
              <span>Neutral</span>
            </div>
            <div className="flex items-center gap-1">
              <div style={{ background: "rgb(255,0,0)", width: 10, height: 10, borderRadius: 2 }} />
              <span>Up</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="overflow-x-auto">
        <svg
          width={svgW}
          height={svgH}
          className="font-mono select-none"
          style={{ display: "block" }}
        >
          {/* ── Column headers ── */}
          <text x={LABEL_W + 2} y={HEADER_H - 8} fontSize={10} fill="#64748b" textAnchor="start">
            {hasLog2fc ? "log��FC" : "TPM"}
          </text>
          <text x={LABEL_W + CELL_W + 4} y={HEADER_H - 8} fontSize={10} fill="#64748b" textAnchor="start">
            {hasLog2fc ? "padj" : ""}
          </text>
          <text x={svgW - 4} y={HEADER_H - 8} fontSize={10} fill="#64748b" textAnchor="end">
            {sampleLabel}
          </text>

          {/* ── Gene rows ── */}
          {topGenes.map((gene, i) => {
            const y       = HEADER_H + i * CELL_H;
            const norm    = normValues[i];
            const color   = valueToColor(norm);
            const isHov   = hoveredGene === gene.gene_id;
            const bgColor = isHov ? "#f8f4ff" : i % 2 === 0 ? "#fafafa" : "#ffffff";
            const dispName= gene.gene_name && gene.gene_name !== gene.gene_id
              ? gene.gene_name
              : gene.gene_id;

            const valNum  = hasLog2fc ? gene.log2fc : gene.tpm;
            const valStr  = valNum != null
              ? (hasLog2fc
                  ? `${Number(valNum) > 0 ? "+" : ""}${Number(valNum).toFixed(2)}`
                  : Number(valNum).toFixed(1))
              : " ";

            const padjStr = gene.padj != null
              ? (gene.padj < 0.001 ? gene.padj.toExponential(1) : gene.padj.toFixed(3))
              : "";

            const tierColor =
              gene.significance_tier === "***" ? "#ef4444" :
              gene.significance_tier === "**"  ? "#f97316" :
              gene.significance_tier === "*"   ? "#eab308" : "#94a3b8";

            return (
              <g
                key={gene.gene_id}
                onMouseEnter={() => setHoveredGene(gene.gene_id)}
                onMouseLeave={() => setHoveredGene(null)}
                style={{ cursor: "default" }}
              >
                {/* Row background */}
                <rect x={0} y={y} width={svgW} height={CELL_H} fill={bgColor} />

                {/* Gene name */}
                <text
                  x={LABEL_W - 6}
                  y={y + CELL_H / 2 + 4}
                  fontSize={isHov ? 11 : 10}
                  fill={isHov ? "#7c3aed" : "#334155"}
                  textAnchor="end"
                  fontWeight={isHov ? "600" : "400"}
                >
                  {dispName.length > 14 ? dispName.slice(0, 13) + "…" : dispName}
                </text>

                {/* Colour cell */}
                <rect
                  x={LABEL_W}
                  y={y + 2}
                  width={CELL_W}
                  height={CELL_H - 4}
                  fill={color}
                  rx={3}
                  stroke={isHov ? "#7c3aed" : "#e2e8f0"}
                  strokeWidth={isHov ? 1.5 : 0.5}
                />

                {/* Value label inside cell */}
                <text
                  x={LABEL_W + CELL_W / 2}
                  y={y + CELL_H / 2 + 4}
                  fontSize={9}
                  fill={Math.abs(norm) > 0.5 ? "#ffffff" : "#334155"}
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {valStr}
                </text>

                {/* padj */}
                {padjStr && (
                  <text
                    x={LABEL_W + CELL_W + 4}
                    y={y + CELL_H / 2 + 4}
                    fontSize={9}
                    fill={tierColor}
                    textAnchor="start"
                    fontWeight="500"
                  >
                    {padjStr}
                    {gene.significance_tier && gene.significance_tier !== "NS" && gene.significance_tier !== "no_test"
                      ? ` ${gene.significance_tier}`
                      : ""}
                  </text>
                )}

                {/* Expression level label */}
                <text
                  x={svgW - 4}
                  y={y + CELL_H / 2 + 4}
                  fontSize={9}
                  fill="#64748b"
                  textAnchor="end"
                >
                  {gene.expression_level ?? ""}
                </text>

                {/* Hover tooltip line */}
                {isHov && (
                  <rect
                    x={0}
                    y={y}
                    width={3}
                    height={CELL_H}
                    fill="#7c3aed"
                    rx={1}
                  />
                )}
              </g>
            );
          })}

          {/* ── Bottom legend bar ── */}
          {(() => {
            const legendY = HEADER_H + topGenes.length * CELL_H + 8;
            const steps   = 20;
            const barW    = CELL_W;
            const barH    = 8;
            return (
              <g>
                {Array.from({ length: steps }, (_, i) => (
                  <rect
                    key={i}
                    x={LABEL_W + (i / steps) * barW}
                    y={legendY}
                    width={barW / steps + 0.5}
                    height={barH}
                    fill={valueToColor(-1 + (2 * i) / (steps - 1))}
                  />
                ))}
                <text x={LABEL_W}            y={legendY + barH + 10} fontSize={8} fill="#64748b" textAnchor="middle">−max</text>
                <text x={LABEL_W + barW / 2} y={legendY + barH + 10} fontSize={8} fill="#64748b" textAnchor="middle">0</text>
                <text x={LABEL_W + barW}     y={legendY + barH + 10} fontSize={8} fill="#64748b" textAnchor="middle">+max</text>
              </g>
            );
          })()}
        </svg>
      </CardContent>
    </Card>
  );
}
