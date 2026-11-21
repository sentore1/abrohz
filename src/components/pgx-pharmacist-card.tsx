"use client";

/**
 * PgxPharmacistCard
 * Generates a printable one-page PDF pharmacogenomics summary
 * designed to be handed to a pharmacist, surgeon, or clinician
 * before a procedure or prescription.
 *
 * Content:
 *   - Patient-facing header (name, date, disclaimer)
 *   - Critical alerts (contraindicated drugs)
 *   - Gene status table (all tested + not-assessed genes)
 *   - Drugs requiring caution or avoidance
 *   - Emergency / anaesthesia flags
 *   - Footer with QR-code placeholder and disclaimer
 */

import { useState } from "react";
import { Button } from "./ui/button";
import { Download, Loader2, CreditCard } from "lucide-react";

export interface PharmacistCardGene {
  gene:         string;
  diplotype:    string;
  phenotype:    string;
  actionLevel:  "contraindicated" | "major" | "minor" | "normal" | "informational";
  avoid:        string[];
  useWithCaution: string[];
  safeToUse:    string[];
  callConfidence?: "high" | "reduced";
  notAssessed?: boolean;
}

interface Props {
  genes:         PharmacistCardGene[];
  uncoveredGenes?: string[];
  patientName?:  string;
  disabled?:     boolean;
}

export default function PgxPharmacistCard({ genes, uncoveredGenes = [], patientName, disabled }: Props) {
  const [generating, setGenerating] = useState(false);

  const generate = async () => {
    if (disabled || !genes.length) return;
    setGenerating(true);

    try {
      const jsPDF = (await import("jspdf")).default;
      const doc   = new jsPDF({ unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const L     = 12;   // left margin
      const R     = pageW - 12;
      const maxW  = R - L;
      let y       = 14;

      const checkPage = (need = 8) => {
        if (y + need > pageH - 16) { doc.addPage(); y = 14; }
      };

      const rule = (color: [number, number, number] = [200, 180, 240]) => {
        doc.setDrawColor(...color);
        doc.setLineWidth(0.3);
        doc.line(L, y, R, y);
        y += 3;
      };

      // ── EMERGENCY BANNER ────────────────────────────────────
      doc.setFillColor(100, 50, 150);
      doc.rect(0, 0, pageW, 22, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("PHARMACOGENOMICS ALERT CARD", L, 10);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.text("Show this card to any prescriber, pharmacist, or anaesthetist before receiving medication.", L, 16);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, R, 10, { align: "right" });
      if (patientName) doc.text(`Patient: ${patientName}`, R, 16, { align: "right" });
      y = 28;

      // ── CRITICAL SECTION ────────────────────────────────────
      const critical = genes.filter(g => g.actionLevel === "contraindicated");
      const caution  = genes.filter(g => g.actionLevel === "major" || g.actionLevel === "minor");

      if (critical.length > 0) {
        doc.setFillColor(254, 226, 226);
        doc.rect(L, y, maxW, 7, "F");
        doc.setTextColor(185, 28, 28);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("⚠ CONTRAINDICATED — DO NOT PRESCRIBE THESE DRUGS", L + 2, y + 5);
        y += 10;

        for (const g of critical) {
          if (g.avoid.length === 0) continue;
          checkPage(10);
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(185, 28, 28);
          doc.text(`${g.gene} (${g.phenotype}):`, L + 2, y);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(60, 60, 60);
          doc.text(g.avoid.join(", "), L + 40, y);
          y += 6;
        }
        y += 2;
      }

      // ── CAUTION DRUGS ───────────────────────────────────────
      if (caution.length > 0) {
        checkPage(10);
        doc.setFillColor(255, 237, 213);
        doc.rect(L, y, maxW, 7, "F");
        doc.setTextColor(154, 52, 18);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("DOSE ADJUSTMENT REQUIRED FOR THESE DRUGS", L + 2, y + 5);
        y += 10;

        for (const g of caution) {
          const drugs = [...g.avoid, ...g.useWithCaution].filter(Boolean);
          if (drugs.length === 0) continue;
          checkPage(10);
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(154, 52, 18);
          doc.text(`${g.gene} (${g.phenotype}):`, L + 2, y);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(60, 60, 60);
          const drugsStr = drugs.join(", ");
          const lines = doc.splitTextToSize(drugsStr, maxW - 42);
          doc.text(lines, L + 42, y);
          y += Math.max(6, lines.length * 4 + 2);
        }
        y += 2;
      }

      // ── GENE STATUS TABLE ────────────────────────────────────
      checkPage(16);
      rule([180, 160, 220]);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 50, 150);
      doc.text("GENE STATUS TABLE", L, y);
      y += 6;

      // Table header
      doc.setFillColor(240, 235, 255);
      doc.rect(L, y - 1, maxW, 6, "F");
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(60, 40, 100);
      doc.text("Gene",      L + 1,       y + 3.5);
      doc.text("Diplotype",  L + 20,      y + 3.5);
      doc.text("Phenotype",  L + 50,      y + 3.5);
      doc.text("Action",     L + 100,     y + 3.5);
      doc.text("Call",       R - 18,      y + 3.5, { align: "right" });
      y += 7;

      const ACTION_COLORS: Record<string, [number, number, number]> = {
        contraindicated: [185, 28,  28],
        major:           [154, 52,  18],
        minor:           [146, 64,  14],
        normal:          [22,  101, 52],
        informational:   [100, 100, 100],
      };

      for (const g of genes) {
        checkPage(7);
        const isEven = genes.indexOf(g) % 2 === 0;
        if (isEven) {
          doc.setFillColor(249, 247, 255);
          doc.rect(L, y - 1, maxW, 6, "F");
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 50, 150);
        doc.text(g.gene, L + 1, y + 3);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        doc.text(g.diplotype || "—", L + 20, y + 3);
        doc.text((g.phenotype || "Unknown").slice(0, 25), L + 50, y + 3);

        const col = ACTION_COLORS[g.actionLevel] || ACTION_COLORS.informational;
        doc.setTextColor(...col);
        doc.setFont("helvetica", "bold");
        doc.text(
          g.actionLevel === "contraindicated" ? "CONTRAINDICATED" :
          g.actionLevel === "major"            ? "Major adjustment" :
          g.actionLevel === "minor"            ? "Minor adjustment" :
          g.actionLevel === "normal"           ? "No adjustment"    : "Informational",
          L + 100, y + 3
        );

        // Call confidence
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.5);
        if (g.callConfidence === "reduced") {
          doc.setTextColor(154, 52, 18);
          doc.text("⚠ Reduced", R - 1, y + 3, { align: "right" });
        } else {
          doc.setTextColor(22, 101, 52);
          doc.text("✓ High", R - 1, y + 3, { align: "right" });
        }

        y += 6;
      }

      // Not-assessed genes
      if (uncoveredGenes.length > 0) {
        checkPage(10);
        y += 2;
        doc.setFont("helvetica", "italic");
        doc.setFontSize(7.5);
        doc.setTextColor(120, 120, 120);
        const notTestedStr = `Not assessed (rsID absent from data): ${uncoveredGenes.join(", ")}`;
        const ntLines = doc.splitTextToSize(notTestedStr, maxW);
        checkPage(ntLines.length * 4 + 2);
        doc.text(ntLines, L, y);
        y += ntLines.length * 4 + 2;
      }

      // ── SAFE DRUGS (green section) ──────────────────────────
      const safeGenes = genes.filter(g => g.safeToUse.length > 0 && g.actionLevel !== "contraindicated");
      if (safeGenes.length > 0) {
        checkPage(14);
        y += 2;
        rule([160, 220, 160]);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(22, 101, 52);
        doc.text("SAFE TO USE (no genetic dose adjustment needed)", L, y);
        y += 6;

        for (const g of safeGenes) {
          checkPage(7);
          doc.setFontSize(8);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(22, 101, 52);
          doc.text(`${g.gene}:`, L + 1, y);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(50, 50, 50);
          const safeStr = g.safeToUse.slice(0, 8).join(", ") + (g.safeToUse.length > 8 ? " ..." : "");
          doc.text(safeStr, L + 22, y);
          y += 5;
        }
      }

      // ── ANAESTHESIA / EMERGENCY NOTES ───────────────────────
      const emergencyGenes = genes.filter(g =>
        g.gene === "RYR1" || g.gene === "CACNA1S" ||
        g.gene === "DPYD" || g.gene === "TPMT" || g.gene === "NUDT15" ||
        (g.gene === "G6PD" && g.actionLevel !== "normal") ||
        (g.gene === "HLA-B" && g.actionLevel !== "normal") ||
        (g.gene === "HLA-A" && g.actionLevel !== "normal")
      );

      if (emergencyGenes.length > 0) {
        checkPage(14);
        y += 2;
        rule([220, 160, 160]);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(185, 28, 28);
        doc.text("EMERGENCY / ANAESTHESIA NOTES", L, y);
        y += 6;

        const emergencyNotes: Record<string, string> = {
          "RYR1":   "MALIGNANT HYPERTHERMIA RISK — Avoid volatile anaesthetics (halothane, sevoflurane, desflurane, isoflurane) and succinylcholine. Use TIVA (total intravenous anaesthesia). Alert anaesthetist immediately.",
          "CACNA1S":"MALIGNANT HYPERTHERMIA RISK — See RYR1 note. Avoid volatile anaesthetics. TIVA only.",
          "DPYD":   "DPYD deficiency — Avoid fluorouracil/capecitabine. Life-threatening toxicity risk.",
          "TPMT":   "TPMT deficiency — Avoid standard thiopurine doses (azathioprine, mercaptopurine, thioguanine). Severe myelosuppression risk.",
          "NUDT15": "NUDT15 deficiency — Avoid standard thiopurine doses in Asian patients. Severe myelosuppression risk.",
          "G6PD":   "G6PD deficiency — Avoid oxidative drugs: primaquine, dapsone, rasburicase, nitrofurantoin, high-dose aspirin.",
          "HLA-B":  "HLA-B variant — Check CPIC report for specific allele. May indicate abacavir, allopurinol, or carbamazepine hypersensitivity risk.",
          "HLA-A":  "HLA-A variant — Check CPIC report for carbamazepine hypersensitivity risk (SJS/DRESS).",
        };

        for (const g of emergencyGenes) {
          const note = emergencyNotes[g.gene];
          if (!note) continue;
          checkPage(10);
          doc.setFontSize(8);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(185, 28, 28);
          doc.text(`${g.gene}:`, L + 1, y);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(60, 60, 60);
          const noteLines = doc.splitTextToSize(note, maxW - 18);
          checkPage(noteLines.length * 4 + 3);
          doc.text(noteLines, L + 18, y);
          y += noteLines.length * 4 + 3;
        }
      }

      // ── FOOTER ───────────────────────────────────────────────
      const totalPages = (doc.internal as any).getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        const fy = pageH - 10;
        doc.setFontSize(6.5);
        doc.setTextColor(140, 140, 140);
        doc.setFont("helvetica", "normal");
        doc.text(
          "FOR INFORMATIONAL PURPOSES ONLY — NOT A SUBSTITUTE FOR CLINICAL JUDGEMENT. Source: 4DNA Pharmacogenomics · cpicpgx.org",
          pageW / 2, fy, { align: "center" }
        );
        doc.text(`Page ${p}/${totalPages}`, R, fy, { align: "right" });
        doc.setDrawColor(200, 180, 240);
        doc.setLineWidth(0.3);
        doc.line(L, fy - 3, R, fy - 3);
      }

      doc.save(`4dna-pharmacist-card-${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (err) {
      console.error("Pharmacist card generation failed:", err);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      className="text-xs border-purple-300 hover:bg-purple-50"
      onClick={generate}
      disabled={disabled || generating || !genes.length}
      title="Download a one-page PDF to show pharmacists and clinicians"
    >
      {generating
        ? <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
        : <CreditCard className="h-3 w-3 mr-1.5" />}
      Pharmacist Card
    </Button>
  );
}
