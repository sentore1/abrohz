"use client";

/**
 * VolcanoPlot
 * Interactive differential expression volcano plot.
 * X-axis: log₂ fold-change
 * Y-axis: −log₁₀(padj)
 *
 * Uses recharts ScatterChart. Each dot is one gene, coloured by:
 *   red    — significantly upregulated   (padj < 0.05, log2FC ≥ 1)
 *   blue   — significantly downregulated (padj < 0.05, log2FC ≤ −1)
 *   orange — significant small change    (padj < 0.05, |log2FC| < 1)
 *   gray   — not significant
 *
 * Threshold lines drawn as reference areas / reference lines.
 */

import { useMemo, useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
  Label,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface VolcanoGene {
  gene_id:   string;
  gene_name?: string;
  log2fc:    number;
  padj:      number;
  tpm?:      number | null;
}

interface PlotPoint {
  x:         number;   // log2FC
  y:         number;   // -log10(padj)
  gene_id:   string;
  gene_name: string;
  log2fc:    number;
  padj:      number;
  tpm?:      number | null;
  category:  "up" | "down" | "sig_small" | "ns";
}

// ─────────────────────────────────────────────────────────────
// Colour map
// ─────────────────────────────────────────────────────────────

const CATEGORY_COLOR: Record<PlotPoint["category"], string> = {
  up:        "#ef4444",   // red-500
  down:      "#3b82f6",   // blue-500
  sig_small: "#f97316",   // orange-500
  ns:        "#cbd5e1",   // slate-300
};

const CATEGORY_LABEL: Record<PlotPoint["category"], string> = {
  up:        "Upregulated (sig.)",
  down:      "Downregulated (sig.)",
  sig_small: "Sig. small change",
  ns:        "Not significant",
};

// ─────────────────────────────────────────────────────────────
// Custom tooltip
// ─────────────────────────────────────────────────────────────

function VolcanoTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d: PlotPoint = payload[0]?.payload;
  if (!d) return null;

  const padjStr = d.padj < 0.001
    ? d.padj.toExponential(2)
    : d.padj.toFixed(4);

  const color = CATEGORY_COLOR[d.category];

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-xs max-w-[220px]">
      <p className="font-semibold text-gray-900 mb-1 font-mono">
        {d.gene_name !== d.gene_id ? `${d.gene_name} (${d.gene_id})` : d.gene_id}
      </p>
      <div className="space-y-0.5">
        <p>
          <span className="text-gray-500">log₂FC: </span>
          <span className={`font-mono font-medium ${d.log2fc > 0 ? "text-red-600" : "text-blue-600"}`}>
            {d.log2fc > 0 ? "+" : ""}{d.log2fc.toFixed(3)}
          </span>
        </p>
        <p>
          <span className="text-gray-500">padj: </span>
          <span className="font-mono">{padjStr}</span>
        </p>
        <p>
          <span className="text-gray-500">−log₁₀(padj): </span>
          <span className="font-mono">{d.y.toFixed(2)}</span>
        </p>
        {d.tpm !== undefined && d.tpm !== null && (
          <p>
            <span className="text-gray-500">TPM: </span>
            <span className="font-mono">{Number(d.tpm).toFixed(2)}</span>
          </p>
        )}
        <div className="mt-1.5 pt-1.5 border-t border-gray-100">
          <span
            className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium text-white"
            style={{ backgroundColor: color }}
          >
            {CATEGORY_LABEL[d.category]}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

interface VolcanoPlotProps {
  genes:          VolcanoGene[];
  /** padj threshold line (default 0.05) */
  padjThreshold?: number;
  /** |log2FC| threshold line (default 1) */
  log2fcThreshold?: number;
  /** Label top N most significant genes (default 15) */
  labelTopN?: number;
}

export default function VolcanoPlot({
  genes,
  padjThreshold  = 0.05,
  log2fcThreshold = 1,
  labelTopN      = 15,
}: VolcanoPlotProps) {
  const [hoveredGene, setHoveredGene] = useState<string | null>(null);

  // ── Build plot points ──────────────────────────────────────
  const { points, counts, yMax, xAbsMax } = useMemo(() => {
    const pts: PlotPoint[] = [];
    let nUp = 0, nDown = 0, nSigSmall = 0, nNs = 0;

    for (const g of genes) {
      // Skip genes without both required fields
      if (g.log2fc === undefined || g.log2fc === null) continue;
      if (g.padj   === undefined || g.padj   === null) continue;
      // Guard against padj = 0 (would give Infinity)
      const safePadj = Math.max(g.padj, 1e-300);
      const y = -Math.log10(safePadj);

      let category: PlotPoint["category"];
      const sig = g.padj < padjThreshold;
      const big = Math.abs(g.log2fc) >= log2fcThreshold;

      if (sig && big && g.log2fc > 0)  { category = "up";        nUp++; }
      else if (sig && big && g.log2fc < 0) { category = "down";  nDown++; }
      else if (sig && !big)             { category = "sig_small"; nSigSmall++; }
      else                              { category = "ns";        nNs++; }

      pts.push({
        x: g.log2fc,
        y,
        gene_id:   g.gene_id,
        gene_name: g.gene_name || g.gene_id,
        log2fc:    g.log2fc,
        padj:      g.padj,
        tpm:       g.tpm,
        category,
      });
    }

    // Compute axis bounds with 10% padding
    const ys  = pts.map(p => p.y);
    const xs  = pts.map(p => Math.abs(p.x));
    const yMx = Math.ceil((Math.max(...ys,  1)) * 1.1);
    const xMx = Math.ceil((Math.max(...xs, 2)) * 1.1);

    return {
      points: pts,
      counts: { up: nUp, down: nDown, sig_small: nSigSmall, ns: nNs },
      yMax:    yMx,
      xAbsMax: xMx,
    };
  }, [genes, padjThreshold, log2fcThreshold]);

  // ── Top-N gene labels (most significant, picked from sig genes) ─
  const labelledIds = useMemo(() => {
    return new Set(
      [...points]
        .filter(p => p.category !== "ns")
        .sort((a, b) => b.y - a.y)        // highest −log10(padj) first
        .slice(0, labelTopN)
        .map(p => p.gene_id)
    );
  }, [points, labelTopN]);

  // Significance threshold y value
  const yThreshold = -Math.log10(padjThreshold);

  if (points.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16 text-muted-foreground text-sm">
          No differential expression data available. Upload a DESeq2 or edgeR results table to see the volcano plot.
        </CardContent>
      </Card>
    );
  }

  // Split into four scatter series so recharts can colour them independently
  const series: Array<{ key: PlotPoint["category"]; data: PlotPoint[] }> = [
    { key: "ns",        data: points.filter(p => p.category === "ns") },
    { key: "sig_small", data: points.filter(p => p.category === "sig_small") },
    { key: "down",      data: points.filter(p => p.category === "down") },
    { key: "up",        data: points.filter(p => p.category === "up") },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div>
            <CardTitle className="text-sm sm:text-base flex items-center gap-2">
              <span className="text-purple-600">◉</span>
              Volcano Plot
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              log₂ fold-change vs statistical significance · hover a point for details ·
              dashed lines: padj = {padjThreshold}, |log₂FC| = {log2fcThreshold}
            </CardDescription>
          </div>

          {/* Legend + counts */}
          <div className="flex flex-wrap gap-2 text-[10px]">
            {([
              { cat: "up",        icon: <TrendingUp   className="h-3 w-3" />, label: `Up (${counts.up})`,       color: "text-red-600"    },
              { cat: "down",      icon: <TrendingDown className="h-3 w-3" />, label: `Down (${counts.down})`,   color: "text-blue-600"   },
              { cat: "sig_small", icon: <AlertTriangle className="h-3 w-3" />, label: `Sig. small (${counts.sig_small})`, color: "text-orange-600" },
              { cat: "ns",        icon: <Minus        className="h-3 w-3" />, label: `NS (${counts.ns})`,       color: "text-slate-400"  },
            ] as const).map(({ cat, icon, label, color }) => (
              <span key={cat} className={`flex items-center gap-1 ${color}`}>
                {icon}{label}
              </span>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 10, right: 30, bottom: 30, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />

            <XAxis
              type="number"
              dataKey="x"
              domain={[-xAbsMax, xAbsMax]}
              tickCount={9}
              tick={{ fontSize: 11 }}
              stroke="#94a3b8"
            >
              <Label
                value="log₂ fold-change"
                position="insideBottom"
                offset={-18}
                style={{ fontSize: 11, fill: "#64748b" }}
              />
            </XAxis>

            <YAxis
              type="number"
              dataKey="y"
              domain={[0, yMax]}
              tickCount={7}
              tick={{ fontSize: 11 }}
              stroke="#94a3b8"
            >
              <Label
                value="−log₁₀(padj)"
                angle={-90}
                position="insideLeft"
                offset={15}
                style={{ fontSize: 11, fill: "#64748b" }}
              />
            </YAxis>

            {/* padj threshold line */}
            <ReferenceLine
              y={yThreshold}
              stroke="#f97316"
              strokeDasharray="5 3"
              strokeWidth={1.5}
              label={{ value: `padj=${padjThreshold}`, position: "right", fontSize: 10, fill: "#f97316" }}
            />

            {/* log2FC threshold lines */}
            <ReferenceLine
              x={log2fcThreshold}
              stroke="#94a3b8"
              strokeDasharray="5 3"
              strokeWidth={1.5}
            />
            <ReferenceLine
              x={-log2fcThreshold}
              stroke="#94a3b8"
              strokeDasharray="5 3"
              strokeWidth={1.5}
            />

            <Tooltip content={<VolcanoTooltip />} cursor={false} />

            {/* Render each category as a separate Scatter for independent colouring */}
            {series.map(({ key, data }) => (
              <Scatter
                key={key}
                name={CATEGORY_LABEL[key]}
                data={data}
                isAnimationActive={false}
              >
                {data.map((entry) => {
                  const isLabelled = labelledIds.has(entry.gene_id);
                  const isHovered  = hoveredGene === entry.gene_id;
                  const baseColor  = CATEGORY_COLOR[key];
                  const opacity    = key === "ns" ? 0.35 : 0.8;
                  const r          = isHovered ? 7 : isLabelled ? 5 : key === "ns" ? 3 : 4;
                  return (
                    <Cell
                      key={entry.gene_id}
                      fill={baseColor}
                      fillOpacity={isHovered ? 1 : opacity}
                      stroke={isLabelled || isHovered ? baseColor : "none"}
                      strokeWidth={isHovered ? 2 : 1}
                      r={r}
                      onMouseEnter={() => setHoveredGene(entry.gene_id)}
                      onMouseLeave={() => setHoveredGene(null)}
                    />
                  );
                })}
              </Scatter>
            ))}
          </ScatterChart>
        </ResponsiveContainer>

        {/* Top labelled genes key */}
        {labelledIds.size > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-[10px] text-muted-foreground font-medium mb-1.5">
              Top {labelledIds.size} most significant genes
            </p>
            <div className="flex flex-wrap gap-1.5">
              {points
                .filter(p => labelledIds.has(p.gene_id))
                .sort((a, b) => b.y - a.y)
                .map(p => (
                  <span
                    key={p.gene_id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border cursor-default"
                    style={{
                      backgroundColor: CATEGORY_COLOR[p.category] + "18",
                      borderColor:     CATEGORY_COLOR[p.category] + "60",
                      color:           CATEGORY_COLOR[p.category],
                    }}
                    onMouseEnter={() => setHoveredGene(p.gene_id)}
                    onMouseLeave={() => setHoveredGene(null)}
                  >
                    {p.gene_name}
                    <span className="opacity-60">
                      {p.log2fc > 0 ? `+${p.log2fc.toFixed(1)}` : p.log2fc.toFixed(1)}
                    </span>
                  </span>
                ))
              }
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
