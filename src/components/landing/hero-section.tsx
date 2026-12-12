"use client";

import { useEffect, useState } from "react";
import { DNAHelix3D } from "./dna-helix-3d";

export function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setIsVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <section
      className="relative overflow-hidden"
      style={{ height: "100dvh", minHeight: "600px", backgroundColor: "#FFFFFF" }}
    >
      {/* Nav offset spacer — keeps content below nav */}
      <div style={{ height: "36px" }} />

      {/* ══════════════════════════════
          BACKGROUND GRID LINES
          Dotted lines forming a layout grid across the hero
      ══════════════════════════════ */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Vertical line 1 — 33% */}
        <line x1="33.33%" y1="0" x2="33.33%" y2="100%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        {/* Vertical line 2 — 50% */}
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        {/* Horizontal line 1 — 33% */}
        <line x1="0" y1="33.33%" x2="100%" y2="33.33%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        {/* Horizontal line 2 — 66% */}
        <line x1="0" y1="66.66%" x2="100%" y2="66.66%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
      </svg>

      {/* ══════════════════════════════
          LEFT HALF
      ══════════════════════════════ */}
      <div
        className="absolute bottom-0 left-0 overflow-hidden"
        style={{ top: "36px", width: "50%" }}
      >
        {/* Large heading - top left */}
        <div
          className={`absolute pl-6 transition-all duration-700 delay-100 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ 
            left: "0",
            top: "12%",
            width: "auto"
          }}
        >
          <h1
            className="text-foreground leading-[1.1] tracking-tight"
            style={{ 
              fontSize: "clamp(3rem, 8vw, 6.5rem)",
              fontWeight: 400
            }}
          >
            <div style={{ whiteSpace: "nowrap" }}>From -196°C</div>
            <div style={{ whiteSpace: "nowrap" }}>To The Clinic.</div>
          </h1>
        </div>

        {/* 3D DNA Helix - bottom left */}
        <div
          className={`absolute transition-all duration-1000 delay-300 ${
            isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
          style={{
            bottom: "5%",
            left: "6%",
            width: "min(40%, 300px)",
            height: "auto",
          }}
        >
          <DNAHelix3D width={300} height={250} />
        </div>
      </div>

      {/* ══════════════════════════════
          RIGHT HALF
      ══════════════════════════════ */}
      <div
        className="absolute bottom-0 right-0 flex flex-col"
        style={{ top: "36px", width: "50%" }}
      >
        {/* Number - top right */}
        <div
          className={`absolute transition-opacity duration-700 ${
            isVisible ? "opacity-100" : "opacity-0"
          }`}
          style={{ top: "12%", right: "10%" }}
        >
          <span className="text-[clamp(4rem,10vw,8rem)] font-light text-foreground/30 tracking-tighter leading-none">
            01
          </span>
        </div>

        {/* Title label - positioned below the 01 */}
        <div
          className={`absolute transition-all duration-1000 delay-200 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ top: "58%", right: "10%", left: "15%" }}
        >
          <h2 className="text-[17px] font-normal text-foreground mb-8">
            The 4DNA Platform
          </h2>
        </div>

        {/* Description paragraphs - bottom right in 2-column grid */}
        <div
          className={`absolute transition-all duration-1000 delay-400 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ bottom: "2%", right: "10%", left: "15%" }}
        >
          <div className="grid grid-cols-2 gap-12 text-[13px] text-foreground/70 leading-[1.6]">
            <p>
              Advanced genetic analysis with AI-powered insights across your entire genome. Automated variant interpretation with accuracy within seconds. Our platform processes complex genomic data in real-time. Clinical-grade precision meets cutting-edge artificial intelligence technology.
            </p>
            <p>
              Comprehensive health reports with personalized recommendations. Every genetic marker analyzed and exportable for clinical submissions. Actionable insights tailored to your unique genetic profile. Secure data management compliant with healthcare industry standards.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
