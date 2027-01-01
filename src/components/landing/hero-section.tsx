"use client";

import { useEffect, useState } from "react";
import { DNAHelixDesktop } from "./dna-helix-desktop";
import { DNAHelixMobile } from "./dna-helix-mobile";

export function HeroSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [letterTransitions, setLetterTransitions] = useState<number[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setIsVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    // Start letter transitions after initial fade-in + 4 second wait
    const startDelay = 4000; // 4 seconds wait with intore font visible
    const letterDelay = 50; // Delay between each letter transition
    // Total characters including spaces: 11 (line 1) + 14 (line 2) = 25
    const totalChars = 25;
    
    const transitions: number[] = [];
    for (let index = 0; index < totalChars; index++) {
      const timer = setTimeout(() => {
        setLetterTransitions(prev => [...prev, index]);
      }, startDelay + index * letterDelay);
      transitions.push(timer as unknown as number);
    }

    return () => {
      transitions.forEach(timer => clearTimeout(timer));
    };
  }, []);

  return (
    <section
      className="relative overflow-hidden"
      style={{ height: "100dvh", minHeight: "600px", backgroundColor: "#FFFFFF" }}
    >
      {/* Nav offset spacer */}
      <div className="h-9 md:h-[36px]" />

      {/* BACKGROUND GRID LINES - Hidden on mobile */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full hidden md:block"
        xmlns="http://www.w3.org/2000/svg"
      >
        <line x1="33.33%" y1="0" x2="33.33%" y2="100%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        <line x1="0" y1="33.33%" x2="100%" y2="33.33%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        <line x1="0" y1="66.66%" x2="100%" y2="66.66%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
      </svg>

      {/* MOBILE LAYOUT - Stack vertically on small screens */}
      <div className="md:hidden flex flex-col h-full px-4 py-6">
        {/* Heading */}
        <div
          className={`transition-all duration-700 delay-100 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <h1 className="text-foreground leading-[1.1] tracking-tight text-4xl sm:text-5xl font-normal">
            <div>From DNA</div>
            <div>To The Clinic.</div>
          </h1>
        </div>

        {/* Middle section with DNA Helix and Number */}
        <div className="flex-1 flex items-center justify-between py-6">
          {/* DNA Helix - positioned on the left */}
          <div
            className={`transition-all duration-1000 delay-300 -ml-4 ${
              isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
          >
            <DNAHelixMobile width={180} height={140} />
          </div>

          {/* Number indicator - positioned on the right */}
          <div
            className={`transition-opacity duration-700 delay-200 self-end translate-y-12 ${
              isVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <span className="text-5xl sm:text-6xl font-light text-foreground/30 tracking-tighter leading-none">01</span>
          </div>
        </div>

        {/* Title and Description */}
        <div
          className={`space-y-4 transition-all duration-1000 delay-400 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <h2 className="text-base font-normal text-foreground">FourDNA</h2>
          <div className="text-xs text-foreground/70 leading-relaxed space-y-3">
            <p>
              Advanced genetic analysis with AI-powered insights across your entire genome. Automated variant interpretation with accuracy within seconds. Our platform processes complex genomic data in real-time. Clinical-grade precision meets cutting-edge artificial intelligence technology.
            </p>
            <p>
              Comprehensive health reports with personalized recommendations. Every genetic marker analyzed and exportable for clinical submissions. Actionable insights tailored to your unique genetic profile. Secure data management compliant with healthcare industry standards.
            </p>
          </div>
        </div>
      </div>

      {/* DESKTOP LAYOUT - Split left/right on larger screens */}
      <div className="hidden md:block h-full">
        {/* LEFT HALF */}
        <div className="absolute bottom-0 left-0 overflow-hidden" style={{ top: "36px", width: "50%" }}>
          {/* Large heading */}
          <div
            className={`absolute px-4 lg:pl-6 transition-all duration-700 delay-100 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
            style={{ left: "0", top: "12%", width: "auto" }}
          >
            <h1
              className="text-foreground leading-[1.1] tracking-tight"
              style={{ fontSize: "clamp(2rem, 6vw, 6.3125rem)", fontWeight: 400 }}
            >
              <div className="whitespace-nowrap">
                {["F", "r", "o", "m", " ", "D", "N", "A", " ", "T", "o"].map((char, index) => (
                  <span
                    key={`line1-${index}`}
                    className="inline-block transition-all duration-500"
                    style={{
                      fontFamily: letterTransitions.includes(index) ? "inherit" : 'var(--font-intore, sans-serif)',
                      transform: letterTransitions.includes(index) ? "scale(1)" : "scale(1.05)",
                    }}
                  >
                    {char === " " ? "\u00A0" : char}
                  </span>
                ))}
              </div>
              <div className="whitespace-nowrap">
                {["T", "o", " ", "T", "h", "e", " ", "C", "l", "i", "n", "i", "c", "."].map((char, index) => {
                  const globalIndex = index + 11;
                  return (
                    <span
                      key={`line2-${index}`}
                      className="inline-block transition-all duration-500"
                      style={{
                        fontFamily: letterTransitions.includes(globalIndex) ? "inherit" : 'var(--font-intore, sans-serif)',
                        transform: letterTransitions.includes(globalIndex) ? "scale(1)" : "scale(1.05)",
                      }}
                    >
                      {char === " " ? "\u00A0" : char}
                    </span>
                  );
                })}
              </div>
            </h1>
          </div>

          {/* 3D DNA Helix */}
          <div
            className={`absolute transition-all duration-1000 delay-300 ${
              isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
            style={{ bottom: "5%", left: "2%", width: "min(40%, 300px)", height: "auto" }}
          >
            <DNAHelixDesktop width={400} height={250} />
          </div>
        </div>

        {/* RIGHT HALF */}
        <div className="absolute bottom-0 right-0 flex flex-col" style={{ top: "36px", width: "50%" }}>
          {/* Number */}
          <div
            className={`absolute transition-opacity duration-700 ${isVisible ? "opacity-100" : "opacity-0"}`}
            style={{ top: "12%", right: "10%" }}
          >
            <span className="text-[clamp(3rem,8vw,8rem)] font-light text-foreground/30 tracking-tighter leading-none">01</span>
          </div>

          {/* Title label */}
          <div
            className={`absolute transition-all duration-1000 delay-200 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
            style={{ top: "58%", right: "10%", left: "15%" }}
          >
            <h2 className="text-base lg:text-[17px] font-normal text-foreground mb-8">FourDNA</h2>
          </div>

          {/* Description paragraphs */}
          <div
            className={`absolute transition-all duration-1000 delay-400 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
            style={{ bottom: "2%", right: "10%", left: "15%" }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 text-xs lg:text-[13px] text-foreground/70 leading-[1.6]">
              <p>
                Advanced genetic analysis with AI-powered insights across your entire genome. Automated variant interpretation with accuracy within seconds. Our platform processes complex genomic data in real-time. Clinical-grade precision meets cutting-edge artificial intelligence technology.
              </p>
              <p>
                Comprehensive health reports with personalized recommendations. Every genetic marker analyzed and exportable for clinical submissions. Actionable insights tailored to your unique genetic profile. Secure data management compliant with healthcare industry standards.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
