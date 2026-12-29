"use client";

import { useEffect, useRef, useState } from "react";

const cards = [
  {
    id: "dna",
    title: "DNA Analysis Excellence",
    description:
      "3+ billion variants analyzed with 99.8% accuracy. Lightning-fast processing delivers comprehensive genomic insights in under 10 minutes   from raw VCF data to clinical-grade reports.",
    link: "Explore DNA capabilities",
    visual: "dna",
  },
  {
    id: "transcriptomics",
    title: "Transcriptomics Mastery",
    description:
      "Complete RNA-seq analysis pipeline with real-time gene expression profiling. AI-powered differential expression analysis reveals cellular function and disease mechanisms.",
    link: "Discover transcriptomics",
    visual: "transcriptomics",
  },
  {
    id: "pharmacogenomics",
    title: "Pharmacogenomics Leadership",
    description:
      "Comprehensive PGx analysis covering 150+ pharmacogenes and 400+ medications. Clinical-grade drug-gene interaction insights with FDA/PharmGKB guidelines.",
    link: "View pharmacogenomics",
    visual: "pharmacogenomics",
  },
];

// DNA Analysis Visual - Minimalistic variant stream
function DNAVisual() {
  const [progress, setProgress] = useState(0);
  const [scanning, setScanning] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => (p + 1) % 100);
      setScanning((s) => (s + 1) % 300);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const variants = [
    { chr: "1", pos: "43847896", ref: "A", alt: "G", qual: 98 },
    { chr: "7", pos: "87937664", ref: "T", alt: "C", qual: 95 },
    { chr: "13", pos: "32379461", ref: "C", alt: "T", qual: 99 },
    { chr: "17", pos: "41276044", ref: "G", alt: "A", qual: 97 },
    { chr: "19", pos: "15291386", ref: "A", alt: "T", qual: 96 },
  ];

  const activeVariant = Math.floor(progress / 20) % variants.length;

  return (
    <div className="w-full h-full p-5 font-mono flex flex-col gap-0 overflow-hidden bg-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-foreground/10">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-foreground/40 animate-pulse" />
          <span className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider">Variant Analysis</span>
        </div>
        <span className="text-[9px] text-foreground/30">3B+ processed</span>
      </div>

      {/* Scanning Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-[9px] text-foreground/40 mb-1.5">
          <span>Genome Position</span>
          <span>{Math.floor((scanning / 3) * 10000).toLocaleString()}</span>
        </div>
        <div className="relative h-1.5 bg-foreground/5 rounded-full overflow-hidden">
          <div 
            className="absolute inset-y-0 left-0 bg-foreground/20 rounded-full transition-all duration-100"
            style={{ width: `${(progress)}%` }}
          />
          <div 
            className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-foreground/40 to-transparent rounded-full"
            style={{ left: `${(scanning % 100)}%`, transform: 'translateX(-50%)' }}
          />
        </div>
      </div>

      {/* Variant Stream */}
      <div className="flex-1 flex flex-col gap-1.5 overflow-hidden">
        <div className="text-[9px] text-foreground/30 uppercase tracking-wider mb-1">Detected Variants</div>
        {variants.map((v, idx) => {
          const isActive = idx === activeVariant;
          const opacity = isActive ? '100' : idx < activeVariant ? '40' : '20';
          
          return (
            <div
              key={idx}
              className={`flex items-center justify-between p-2 border border-foreground/10 rounded transition-all duration-300 ${
                isActive ? 'bg-foreground/5 scale-[1.02]' : 'bg-foreground/[0.02]'
              }`}
              style={{ opacity: `0.${opacity}` }}
            >
              <div className="flex items-center gap-3 flex-1">
                <span className="text-[10px] text-foreground/50 w-6">chr{v.chr}</span>
                <span className="text-[9px] text-foreground/30 font-light">{v.pos}</span>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-foreground/40">{v.ref}</span>
                  <span className="text-[8px] text-foreground/20">→</span>
                  <span className="text-[10px] text-foreground/60 font-medium">{v.alt}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-foreground/30">{v.qual}%</span>
                {isActive && (
                  <div className="w-1 h-1 rounded-full bg-foreground/40 animate-pulse" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Stats */}
      <div className="mt-4 pt-3 border-t border-foreground/10 grid grid-cols-3 gap-3">
        <div>
          <div className="text-xs font-medium text-foreground/70">{(Math.floor(progress * 50000)).toLocaleString()}</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Variants</div>
        </div>
        <div>
          <div className="text-xs font-medium text-foreground/70">99.8%</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Accuracy</div>
        </div>
        <div>
          <div className="text-xs font-medium text-foreground/70">&lt;10min</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Time</div>
        </div>
      </div>
    </div>
  );
}

// Transcriptomics Visual - Gene expression levels with detailed fold changes
function TranscriptomicsVisual() {
  const [time, setTime] = useState(0);
  
  const genes = [
    { name: "BRCA1", baseline: 100, expression: 240, status: "UP" },
    { name: "TP53", baseline: 100, expression: 185, status: "UP" },
    { name: "EGFR", baseline: 100, expression: 65, status: "DOWN" },
    { name: "MYC", baseline: 100, expression: 310, status: "UP" },
    { name: "KRAS", baseline: 100, expression: 88, status: "DOWN" },
    { name: "CDK4", baseline: 100, expression: 155, status: "UP" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setTime((t) => (t + 1) % 100);
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full h-full p-5 font-mono flex flex-col gap-0 overflow-hidden bg-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-foreground/10">
        <div>
          <div className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider">RNA Expression</div>
          <div className="text-[8px] text-foreground/30 mt-0.5">Differential Analysis</div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1 h-1 rounded-full bg-foreground/40 animate-pulse" />
          <span className="text-[9px] text-foreground/30">20K+ genes</span>
        </div>
      </div>

      {/* Gene Expression Bars */}
      <div className="flex-1 flex flex-col gap-2.5 overflow-hidden">
        {genes.map((gene, idx) => {
          const isActive = (time + idx * 15) % 100 < 50;
          const foldChange = (gene.expression / gene.baseline).toFixed(2);
          
          return (
            <div key={gene.name} className="relative">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-medium text-foreground/70">{gene.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[8px] text-foreground/40">
                    {gene.status === "UP" ? "↑" : "↓"} {foldChange}x
                  </span>
                  <span className="text-[9px] text-foreground/50 w-10 text-right">
                    {gene.expression}
                  </span>
                </div>
              </div>
              <div className="relative h-2 bg-foreground/5 rounded-sm overflow-hidden">
                {/* Baseline marker */}
                <div className="absolute top-0 bottom-0 w-px bg-foreground/20 z-10" style={{ left: "33%" }} />
                {/* Expression bar */}
                <div 
                  className="absolute top-0 bottom-0 left-0 bg-foreground/30 transition-all duration-700 ease-out"
                  style={{ 
                    width: `${Math.min((gene.expression / 3), 100)}%`,
                    opacity: isActive ? 1 : 0.5
                  }}
                >
                  <div className="absolute right-0 top-0 bottom-0 w-1 bg-foreground/50" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stats Footer */}
      <div className="mt-4 pt-3 border-t border-foreground/10 grid grid-cols-3 gap-3">
        <div>
          <div className="text-xs font-medium text-foreground/70">{genes.filter(g => g.status === "UP").length}</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Upregulated</div>
        </div>
        <div>
          <div className="text-xs font-medium text-foreground/70">{genes.filter(g => g.status === "DOWN").length}</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Downregulated</div>
        </div>
        <div>
          <div className="text-xs font-medium text-foreground/70">p&lt;0.05</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Significant</div>
        </div>
      </div>
    </div>
  );
}

// Pharmacogenomics Visual - Drug-gene interaction table
function PharmacogenomicsVisual() {
  const [activeIndex, setActiveIndex] = useState(0);
  
  const drugs = [
    { name: "Warfarin", gene: "CYP2C9", genotype: "*1/*2", dose: "4.5mg", status: "Adjust" },
    { name: "Clopidogrel", gene: "CYP2C19", genotype: "*1/*1", dose: "Standard", status: "Normal" },
    { name: "Simvastatin", gene: "SLCO1B1", genotype: "*5/*5", dose: "Reduce", status: "Caution" },
    { name: "Codeine", gene: "CYP2D6", genotype: "*1/*1", dose: "Standard", status: "Normal" },
    { name: "Tacrolimus", gene: "CYP3A5", genotype: "*3/*3", dose: "Standard", status: "Monitor" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((idx) => (idx + 1) % drugs.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [drugs.length]);

  return (
    <div className="w-full h-full p-5 font-mono flex flex-col gap-0 overflow-hidden bg-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-foreground/10">
        <div>
          <div className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider">Drug-Gene Panel</div>
          <div className="text-[8px] text-foreground/30 mt-0.5">Pharmacogenomic Analysis</div>
        </div>
        <div className="px-2 py-0.5 bg-foreground/5 text-foreground/50 text-[9px] font-medium rounded border border-foreground/10">
          {drugs.length}/{drugs.length}
        </div>
      </div>

      {/* Drug Table */}
      <div className="flex-1 flex flex-col gap-0 overflow-hidden">
        {/* Table Header */}
        <div className="flex items-center gap-2 pb-2 mb-2 border-b border-foreground/10 text-[8px] text-foreground/40 uppercase tracking-wider">
          <div className="w-20">Drug</div>
          <div className="w-16">Gene</div>
          <div className="w-14">Type</div>
          <div className="flex-1">Recommendation</div>
        </div>
        
        {/* Drug Rows */}
        {drugs.map((drug, idx) => {
          const isActive = idx === activeIndex;
          
          return (
            <div
              key={drug.name}
              className={`flex items-center gap-2 py-2 border-b border-foreground/5 transition-all duration-500 ${
                isActive ? 'bg-foreground/5 -mx-2 px-2' : ''
              }`}
            >
              <div className="w-20">
                <div className="text-[10px] font-medium text-foreground/70">{drug.name}</div>
              </div>
              <div className="w-16">
                <div className="text-[9px] text-foreground/50">{drug.gene}</div>
              </div>
              <div className="w-14">
                <div className="text-[8px] text-foreground/40 font-mono">{drug.genotype}</div>
              </div>
              <div className="flex-1 flex items-center justify-between">
                <span className="text-[9px] text-foreground/50">{drug.dose}</span>
                <span className={`text-[8px] px-1.5 py-0.5 rounded border ${
                  drug.status === "Normal" ? "bg-foreground/5 border-foreground/10 text-foreground/60" :
                  drug.status === "Monitor" ? "bg-foreground/5 border-foreground/15 text-foreground/60" :
                  "bg-foreground/10 border-foreground/20 text-foreground/70"
                }`}>
                  {drug.status}
                </span>
              </div>
              {isActive && (
                <div className="ml-1 flex gap-0.5">
                  <div className="w-0.5 h-4 bg-foreground/30 rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
                  <div className="w-0.5 h-4 bg-foreground/30 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                  <div className="w-0.5 h-4 bg-foreground/30 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Stats Footer */}
      <div className="mt-4 pt-3 border-t border-foreground/10 grid grid-cols-3 gap-3">
        <div>
          <div className="text-xs font-medium text-foreground/70">150+</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Genes</div>
        </div>
        <div>
          <div className="text-xs font-medium text-foreground/70">400+</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Drugs</div>
        </div>
        <div>
          <div className="text-xs font-medium text-foreground/70">FDA</div>
          <div className="text-[8px] text-foreground/30 uppercase tracking-wider">Guidelines</div>
        </div>
      </div>
    </div>
  );
}

function CardVisual({ type }: { type: string }) {
  switch (type) {
    case "dna":               return <DNAVisual />;
    case "transcriptomics":   return <TranscriptomicsVisual />;
    case "pharmacogenomics":  return <PharmacogenomicsVisual />;
    default:                  return <DNAVisual />;
  }
}

function FrontierCard({ card, index, isVisible }: { card: (typeof cards)[0]; index: number; isVisible: boolean }) {
  return (
    <div
      className={`group flex flex-col h-full border border-gray-300 hover:border-gray-400 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}
      style={{ transitionDelay: `${index * 120}ms` }}
    >
      <div className="flex flex-col p-7 gap-3 flex-shrink-0">
        <h3 className="text-base font-medium leading-snug">{card.title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
        <a href="#" className="inline-flex items-center gap-1.5 text-sm font-mono text-foreground/55 hover:text-foreground transition-colors duration-200 mt-1 group/link">
          {card.link}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="group-hover/link:translate-x-0.5 transition-transform duration-200">
            <path d="M2.5 6h7M6 2.5L9.5 6 6 9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </a>
      </div>
      <div className="flex-1 min-h-[280px] border-t border-gray-300 bg-foreground/[0.02] overflow-hidden">
        <CardVisual type={card.visual} />
      </div>
    </div>
  );
}

export function FrontierSection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="relative py-24 lg:py-32">
      <div className="w-full px-3 lg:px-4">
        <div className="mb-10 lg:mb-14">
          <h2 className={`text-3xl lg:text-4xl font-display tracking-tight transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            Stay on the frontier
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-foreground/10 md:grid-rows-1">
          {cards.map((card, index) => (
            <div key={card.id} className="flex" style={{ backgroundColor: "#FFFFFF" }}>
              <FrontierCard card={card} index={index} isVisible={isVisible} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
