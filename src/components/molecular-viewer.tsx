"use client";

/**
 * MolecularViewer
 *
 * Interactive 3D protein structure viewer using 3Dmol.js (loaded from CDN).
 * Shows the enzyme structure with:
 *   - Heme group (for CYPs) coloured red
 *   - User's variant residue positions highlighted in orange
 *   - Active site residues in cyan
 *   - Drug molecule overlay (from PubChem 3D SDF)
 *
 * The viewer is loaded dynamically — 3Dmol.js is only fetched when the
 * user opens this component, keeping the page lightweight.
 *
 * PDB structures are fetched from RCSB PDB API.
 * Drug 3D structures are fetched from PubChem REST API.
 */

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Loader2, Box, ZoomIn, ZoomOut, RotateCw, Atom, Info } from "lucide-react";
import {
  getGeneStructure,
  type GeneStructure,
  type VariantResidue,
} from "@/data/pgx-structures";

// ─────────────────────────────────────────────────────────────
// Dynamic 3Dmol.js loader
// ─────────────────────────────────────────────────────────────

let _3dmolLoaded: Promise<any> | null = null;

function load3Dmol(): Promise<any> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if ((window as any).$3Dmol) return Promise.resolve((window as any).$3Dmol);

  if (_3dmolLoaded) return _3dmolLoaded;

  _3dmolLoaded = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://3Dmol.org/build/3Dmol-min.js";
    script.async = true;
    script.onload = () => resolve((window as any).$3Dmol);
    script.onerror = () => reject(new Error("Failed to load 3Dmol.js from CDN"));
    document.head.appendChild(script);
  });

  return _3dmolLoaded;
}

// ─────────────────────────────────────────────────────────────
// Component props
// ─────────────────────────────────────────────────────────────

interface Props {
  gene:       string;
  /** rsIDs the user actually carries (to highlight those specific positions) */
  userRsids?: string[];
  /** Optional drug name to show as overlay */
  drugName?:  string;
}

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

export default function MolecularViewer({ gene, userRsids = [], drugName }: Props) {
  const [structure, setStructure] = useState<GeneStructure | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [selectedDrug, setSelectedDrug] = useState<string | null>(drugName || null);
  const [showDrug, setShowDrug]   = useState(!!drugName);
  const [style, setStyle]         = useState<"cartoon" | "surface" | "stick">("cartoon");
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef    = useRef<any>(null);

  // ── Load structure data ────────────────────────────────────
  useEffect(() => {
    const s = getGeneStructure(gene);
    if (!s) {
      setError(`No 3D structure available for ${gene}.`);
      setLoading(false);
      return;
    }
    setStructure(s);
    setLoading(false);
  }, [gene]);

  // ── Render 3D structure ───────────────────────────────────
  const renderStructure = async (drugToFetch?: string) => {
    if (!structure || !containerRef.current) return;

    setError(null);
    try {
      const $3Dmol = await load3Dmol();
      if (!$3Dmol) throw new Error("3Dmol.js not available");

      // Clear previous viewer
      if (viewerRef.current) {
        viewerRef.current.clear();
      }

      const viewer = $3Dmol.createViewer(containerRef.current, {
        backgroundColor: "#f8f7ff",
        antialias: true,
      });
      viewerRef.current = viewer;

      // ── Load protein from PDB or AlphaFold ──────────────
      if (structure.pdbId) {
        // Fetch from RCSB PDB
        const pdbUrl = `https://files.rcsb.org/download/${structure.pdbId}.pdb`;
        const pdbRes = await fetch(pdbUrl);
        if (!pdbRes.ok) throw new Error(`Failed to fetch PDB ${structure.pdbId}`);
        const pdbData = await pdbRes.text();
        viewer.addModel(pdbData, "pdb");
      } else if (structure.alphafoldId || structure.uniprotId) {
        // ── Fetch from AlphaFold API (free, no key, 260M proteins) ──
        // Always call the prediction API first to get the real versioned URL.
        // The API returns the latest model version — hardcoding v4/v6 breaks when
        // the database updates.
        const uniprotId = structure.uniprotId;
        let pdbUrl: string | null = null;

        try {
          const apiRes = await fetch(
            `https://alphafold.ebi.ac.uk/api/prediction/${uniprotId}`
          );
          if (apiRes.ok) {
            const apiData: any[] = await apiRes.json();
            // Use the first entry (canonical isoform) and read pdbUrl directly
            pdbUrl = apiData?.[0]?.pdbUrl || null;
          }
        } catch {
          // API fetch failed — fall back to constructing URL with known ID
        }

        // Fallback: construct URL from alphafoldId if API didn't return a URL
        if (!pdbUrl && structure.alphafoldId) {
          // Try v6 first (current as of 2025), then v4 as fallback
          pdbUrl = `https://alphafold.ebi.ac.uk/files/${structure.alphafoldId}-model_v6.pdb`;
        }

        if (!pdbUrl) {
          throw new Error(`No AlphaFold structure available for ${structure.gene}`);
        }

        try {
          const afRes = await fetch(pdbUrl);
          if (afRes.ok) {
            viewer.addModel(await afRes.text(), "pdb");
          } else {
            // Try v4 as final fallback
            const fallbackUrl = pdbUrl.replace('model_v6', 'model_v4');
            const afResV4 = await fetch(fallbackUrl);
            if (afResV4.ok) {
              viewer.addModel(await afResV4.text(), "pdb");
            } else {
              throw new Error(`AlphaFold structure file not found for ${structure.gene}`);
            }
          }
        } catch (fetchErr: any) {
          throw new Error(`Failed to fetch AlphaFold structure for ${structure.gene}: ${fetchErr.message}`);
        }
      } else {
        throw new Error(`No structure available for ${structure.gene}`);
      }

      // ── Apply protein style ──────────────────────────────
      const model = viewer.getModel(0);

      if (style === "cartoon") {
        viewer.setStyle({}, { cartoon: { color: "#9381FF", opacity: 0.85 } });
      } else if (style === "surface") {
        viewer.setStyle({}, { cartoon: { color: "#c4c0e8", opacity: 0.3 } });
        viewer.addSurface($3Dmol.SurfaceType.VDW, {
          color: "#e8e4ff",
          opacity: 0.5,
        });
      } else {
        viewer.setStyle({}, { stick: { colorscheme: "cyanCarbon", radius: 0.15 } });
      }

      // ── Highlight heme group (HEM residue in CYPs) ───────
      viewer.setStyle({ resn: "HEM" }, {
        stick: { color: "#cc3333", radius: 0.2 },
        sphere: { color: "#cc3333", scale: 0.3 },
      });

      // ── Highlight active site residues ──────────────────
      if (structure.activeSiteResidues) {
        for (const pos of structure.activeSiteResidues) {
          viewer.setStyle({ residuei: pos }, {
            cartoon: { color: "#22d3ee" },
            stick:   { color: "#22d3ee", radius: 0.25 },
          });
        }
      }

      // ── Highlight variant residues the user carries ───────
      for (const variant of structure.variants) {
        const userHas = userRsids.some(rs =>
          rs.toLowerCase() === variant.rsid.toLowerCase()
        );

        // Show ALL known missense variants, but mark user's in red
        const color = userHas ? "#ef4444" : "#f59e0b"; // red for user's variant, amber for others

        viewer.setStyle({ residuei: variant.position }, {
          cartoon: { color, thickness: 1.2 },
          sphere: { color, scale: 1.0 },
        });

        // Add label for user's variants
        if (userHas) {
          viewer.addLabel(
            `${variant.refAA}${variant.position}${variant.altAA} (${variant.allele})`,
            {
              fontSize: 11,
              fontColor: "#ef4444",
              backgroundColor: "rgba(255,255,255,0.9)",
              borderColor: "#ef4444",
              borderThickness: 1,
              position: { x: 0, y: 0, z: 5 },
              showBackground: true,
            },
            { residuei: variant.position }
          );
        }
      }

      // ── Load drug molecule if requested ───────────────────
      if (drugToFetch) {
        const drugData = structure.substrateDrugs.find(
          d => d.name.toLowerCase() === drugToFetch.toLowerCase()
        );
        if (drugData) {
          try {
            const sdfUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${drugData.pubchemCid}/SDF?record_type=3d`;
            const sdfRes = await fetch(sdfUrl);
            if (sdfRes.ok) {
              const sdfData = await sdfRes.text();
              const drugModel = viewer.addModel(sdfData, "sdf");
              drugModel.setStyle({}, {
                stick: { colorscheme: "greenCarbon", radius: 0.2 },
                sphere: { color: "#22c55e", scale: 0.4 },
              });
            }
          } catch {
            console.warn("Drug molecule fetch failed (non-fatal)");
          }
        }
      }

      // ── Finalise ──────────────────────────────────────────
      viewer.zoomTo();
      viewer.zoom(1.5, 800);
      viewer.render();
    } catch (err: any) {
      console.error("MolecularViewer render error:", err);
      setError(err.message || "Failed to load 3D structure");
    }
  };

  // ── Re-render when gene, style, or drug changes ────────────
  useEffect(() => {
    if (structure && !loading) {
      renderStructure(showDrug ? (selectedDrug || undefined) : undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structure, loading, style, showDrug, selectedDrug]);

  // ── Cleanup ──────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (viewerRef.current) {
        try { viewerRef.current.clear(); } catch {}
        viewerRef.current = null;
      }
    };
  }, []);

  // ── Control handlers ──────────────────────────────────────
  const zoomIn  = () => viewerRef.current?.zoom(0.8, 300);
  const zoomOut = () => viewerRef.current?.zoom(1.25, 300);
  const reset   = () => {
    viewerRef.current?.zoomTo();
    viewerRef.current?.zoom(1.5, 800);
    viewerRef.current?.render();
  };

  // ── Render ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-purple-100">
        <CardContent className="py-6 flex items-center gap-2 text-muted-foreground">
          <Info className="h-4 w-4" />
          <p className="text-xs">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!structure) return null;

  const userVariants = structure.variants.filter(v =>
    userRsids.some(rs => rs.toLowerCase() === v.rsid.toLowerCase())
  );

  return (
    <div className="space-y-3">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h4 className="text-xs font-semibold flex items-center gap-1.5 text-purple-700">
            <Atom className="h-3.5 w-3.5" />
            {structure.geneName} — 3D Structure
          </h4>
          {structure.pdbId && (
            <a
              href={`https://www.rcsb.org/structure/${structure.pdbId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-purple-500 hover:underline"
            >
              PDB: {structure.pdbId} ↗
            </a>
          )}
          {structure.alphafoldId && (
            <a
              href={`https://alphafold.ebi.ac.uk/entry/${structure.uniprotId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-purple-500 hover:underline"
            >
              AlphaFold: {structure.alphafoldId} ↗
            </a>
          )}
        </div>

        {/* Style toggle */}
        <div className="flex gap-1">
          {(["cartoon", "surface", "stick"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStyle(s)}
              className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                style === s
                  ? "bg-purple-600 text-white border-purple-600"
                  : "bg-white text-gray-500 border-gray-200 hover:bg-purple-50"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* ── 3D Viewer ── */}
      <div className="relative rounded-lg overflow-hidden border border-purple-100 bg-[#f8f7ff]">
        <div ref={containerRef} className="w-full h-[340px]" />

        {/* Zoom controls overlay */}
        <div className="absolute top-2 right-2 flex flex-col gap-1">
          <button onClick={zoomIn}  className="bg-white/80 hover:bg-white text-purple-600 rounded p-1 shadow-sm border border-purple-100" title="Zoom in">
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button onClick={zoomOut} className="bg-white/80 hover:bg-white text-purple-600 rounded p-1 shadow-sm border border-purple-100" title="Zoom out">
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button onClick={reset}   className="bg-white/80 hover:bg-white text-purple-600 rounded p-1 shadow-sm border border-purple-100" title="Reset view">
            <RotateCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Legend overlay */}
        <div className="absolute bottom-2 left-2 bg-white/80 rounded px-2 py-1 space-y-0.5 text-[9px]">
          {structure.activeSiteResidues && (
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
              <span className="text-gray-600">Active site</span>
            </div>
          )}
          {structure.variants.map((v, i) => {
            const userHas = userRsids.some(rs => rs.toLowerCase() === v.rsid.toLowerCase());
            return (
              <div key={i} className="flex items-center gap-1">
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: userHas ? "#ef4444" : "#f59e0b" }}
                />
                <span className={userHas ? "text-red-600 font-medium" : "text-gray-500"}>
                  {v.refAA}{v.position}{v.altAA} ({v.allele})
                  {userHas && " ✓ Your variant"}
                </span>
              </div>
            );
          })}
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
            <span className="text-gray-600">Heme (CYP active centre)</span>
          </div>
          {showDrug && (
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
              <span className="text-gray-600">Drug molecule</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Description ── */}
      <p className="text-[10px] text-muted-foreground leading-relaxed">
        {structure.description}
      </p>

      {/* ── User's variant details ── */}
      {userVariants.length > 0 && (
        <div className="rounded-lg p-2.5 bg-red-50 border border-red-200 space-y-1.5">
          <p className="text-[10px] font-semibold text-red-700">
            Your variant{userVariants.length > 1 ? "s" : ""} on this protein:
          </p>
          {userVariants.map((v, i) => (
            <div key={i} className="text-[10px] text-red-800">
              <span className="font-mono font-semibold">
                {v.refAA}{v.position}{v.altAA} ({v.allele})
              </span>
              <span className="ml-1">— {v.effect}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Drug selector ── */}
      {structure.substrateDrugs.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <input
              type="checkbox"
              id={`show-drug-${structure.gene}`}
              checked={showDrug}
              onChange={e => {
                setShowDrug(e.target.checked);
                if (e.target.checked && !selectedDrug) {
                  setSelectedDrug(structure.substrateDrugs[0].name);
                }
              }}
              className="h-3 w-3"
            />
            <label htmlFor={`show-drug-${structure.gene}`} className="text-[10px] text-gray-600">
              Show drug molecule overlay
            </label>
          </div>

          {showDrug && (
            <select
              value={selectedDrug || ""}
              onChange={e => setSelectedDrug(e.target.value)}
              className="text-[10px] border border-gray-200 rounded px-2 py-1 w-full bg-white"
            >
              {structure.substrateDrugs.map(d => (
                <option key={d.name} value={d.name}>
                  {d.name} ({d.drugClass})
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
