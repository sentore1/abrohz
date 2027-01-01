"use client";

import { useState, useEffect, useRef } from "react";
import { Copy, Check } from "lucide-react";

const codeExamples = [
  {
    label: "Sequence",
    code: `> Analyzing genomic sequence...
ATCGTAGACCGTATCGGCTATTAGCCGAATCGTAGACCGTGCT
TAGCATCTGGCATAGCCGATAATCGGCTTAGCATCTGGCACGT
GCTAATCGTTAGCCGTATCGTAGAGGCATTCGATCGCCGTGTA
CGATTAGCAATCGGCATAGCATCTCCGTAAGCTAGCGGCAGAT

✓ 3.2 billion base pairs
✓ 23 chromosome pairs verified`,
  },
  {
    label: "Variants",
    code: `> Scanning for genetic variants

Gene: BRCA1 (Chromosome 17)
Position: 43,044,295
Reference: G → Variant: A

Status: Pathogenic variant detected
Confidence: 99.7%`,
  },
  {
    label: "Insights",
    code: `> Generating health insights

■■■■■■■■■■ Cardiovascular: Low Risk
■■■■■■■□□□ Diabetes: Moderate  
■■■■■■■■■■ Athletic: High Response
■■■□□□□□□□ Caffeine: Slow Metabolizer

✓ 847 actionable insights found`,
  },
];

const features = [
  { title: "DNA-First Design",     description: "Built specifically for genomic data processing." },
  { title: "Helix Architecture",   description: "Double-strand redundancy ensures reliability." },
  { title: "Gene-Level Privacy",   description: "Every nucleotide encrypted and protected." },
  { title: "Molecular Efficiency", description: "Optimized like your genome no waste." },
];

const codeAnimationStyles = `
  .dev-code-line {
    opacity: 0;
    transform: translateX(-8px);
    animation: devLineReveal 0.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  @keyframes devLineReveal { to { opacity: 1; transform: translateX(0); } }
  .dev-code-char {
    opacity: 0;
    filter: blur(8px);
    animation: devCharReveal 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }
  @keyframes devCharReveal { to { opacity: 1; filter: blur(0); } }
`;

export function DevelopersSection() {
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(codeExamples[activeTab].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="developers" ref={sectionRef} className="relative py-16 md:py-24 lg:py-32 overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: codeAnimationStyles }} />
      <div className="w-full px-4 md:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 md:gap-16 lg:gap-24 items-start">
          <div className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
            <span className="inline-flex items-center gap-3 text-xs md:text-sm font-mono text-muted-foreground mb-4 md:mb-6">For developers</span>
            <h2 className="text-3xl md:text-4xl lg:text-6xl font-display tracking-tight mb-6 md:mb-8">
              Built by scientists.
              <br />
              <span className="text-muted-foreground">For developers.</span>
            </h2>
            <p className="text-base md:text-lg lg:text-xl text-muted-foreground mb-8 md:mb-12 leading-relaxed">
              A thoughtfully designed SDK that gets out of your way. 
              Integrate DNA analysis into your app with intuitive APIs and exceptional documentation.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
              {features.map((feature, index) => (
                <div
                  key={feature.title}
                  className={`transition-all duration-500 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                  style={{ transitionDelay: `${index * 50 + 200}ms` }}
                >
                  <h3 className="font-medium mb-1 text-sm md:text-base">{feature.title}</h3>
                  <p className="text-xs md:text-sm text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className={`lg:sticky lg:top-32 transition-all duration-700 delay-200 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}`}>
            <div className="border border-gray-300 rounded-lg overflow-hidden">
              <div className="flex items-center border-b border-gray-300 overflow-x-auto">
                {codeExamples.map((example, idx) => (
                  <button key={example.label} type="button" onClick={() => setActiveTab(idx)}
                    className={`px-4 md:px-6 py-3 md:py-4 text-xs md:text-sm font-mono transition-colors relative whitespace-nowrap ${activeTab === idx ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {example.label}
                    {activeTab === idx && <span className="absolute bottom-0 left-0 right-0 h-px bg-foreground" />}
                  </button>
                ))}
                <div className="flex-1" />
                <button type="button" onClick={handleCopy} className="px-3 md:px-4 py-3 md:py-4 text-muted-foreground hover:text-foreground transition-colors shrink-0" aria-label="Copy code">
                  {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <div className="p-4 md:p-6 lg:p-8 font-mono text-xs md:text-sm bg-foreground/[0.01] min-h-[200px] md:min-h-[220px] overflow-x-auto">
                <pre className="text-foreground/80">
                  {codeExamples[activeTab].code.split('\n').map((line, lineIndex) => (
                    <div key={`${activeTab}-${lineIndex}`} className="leading-loose dev-code-line" style={{ animationDelay: `${lineIndex * 80}ms` }}>
                      <span className="inline-flex">
                        {line.split('').map((char, charIndex) => (
                          <span key={`${activeTab}-${lineIndex}-${charIndex}`} className="dev-code-char" style={{ animationDelay: `${lineIndex * 80 + charIndex * 15}ms` }}>
                            {char === ' ' ? '\u00A0' : char}
                          </span>
                        ))}
                      </span>
                    </div>
                  ))}
                </pre>
              </div>
            </div>
            <div className="mt-4 md:mt-6 flex items-center gap-4 md:gap-6 text-xs md:text-sm">
              <a href="/help" className="text-foreground hover:underline underline-offset-4">Read the docs</a>
              <span className="text-foreground/20">|</span>
              <a href="/dashboard" className="text-muted-foreground hover:text-foreground underline underline-offset-4">Start for free</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
