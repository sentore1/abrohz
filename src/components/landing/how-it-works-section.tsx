"use client";

import { useEffect, useRef, useState } from "react";

const steps = [
  {
    number: "I",
    title: "Upload your DNA file",
    description: "Connect your genetic data in minutes. We support 23andMe, AncestryDNA, and other major providers.",
    code: `import { dna } from '@4dna/sdk'
import { FileSource } from '@4dna/sources'

// Initialize upload
dna.upload({
  source: 'your-dna-file.txt',
  format: 'auto',
  validate: true,
  timeout: 5000,
})

// Verify upload
dna.verify().then(() => {
  console.log('File processed successfully')
})`,
  },
  {
    number: "II",
    title: "AI analyzes your genome",
    description: "Our AI engine scans millions of genetic variants and cross-references peer-reviewed research.",
    code: `import { dna } from '@4dna/sdk'

// Run analysis
dna.analyze('genome', {
  categories: [
    'health_risks',
    'fitness',
    'nutrition',
    'traits'
  ],
  onProgress: (pct) => {
    console.log(\`Analyzed \${pct}%\`)
  },
  confidence: 0.95,
})`,
  },
  {
    number: "III",
    title: "Receive personalized insights",
    description: "Get actionable health insights in under 30 seconds. Your results are secure, private, and yours.",
    code: `import { dna } from '@4dna/sdk'

// Get insights
const results = await dna.insights({
  user: 'current',
  format: 'detailed',
  include: ['risks', 'traits'],
})

console.log(\`Found \${results.variants} variants\`)
console.log(\`\${results.insights} insights ready\`)

// Insights ready in 2.1s`,
  },
];

export function HowItWorksSection() {
  const [activeStep, setActiveStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-24 lg:py-32 text-white overflow-hidden"
      style={{ backgroundColor: "#2C2C2C" }}
    >
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(-45deg, transparent, transparent 40px, currentColor 40px, currentColor 41px)`
        }} />
      </div>

      <div className="relative z-10 w-full px-3 lg:px-4">
        <div className="mb-16 lg:mb-24">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-white/50 mb-6">Process</span>
          <h2 className={`text-2xl lg:text-3xl font-display tracking-tight transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            Three steps.
            <br />
            <span className="text-white/50">Infinite discoveries.</span>
          </h2>
        </div>

        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">
          <div className="space-y-0">
            {steps.map((step, index) => (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStep(index)}
                className={`w-full text-left py-8 border-b border-white/10 transition-all duration-500 group ${activeStep === index ? "opacity-100" : "opacity-40 hover:opacity-70"}`}
              >
                <div className="flex items-start gap-6">
                  <span className="font-display text-3xl text-white/30">{step.number}</span>
                  <div className="flex-1">
                    <h3 className="text-2xl lg:text-3xl font-display mb-3 group-hover:translate-x-2 transition-transform duration-300">{step.title}</h3>
                    <p className="text-white/60 leading-relaxed">{step.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="lg:sticky lg:top-32 self-start">
            <div className="border border-white/10 overflow-hidden rounded" style={{ background: 'rgba(255,255,255,0.03)' }}>
              {/* Dashboard Content based on active step */}
              <div className="p-6 min-h-[420px]">
                {activeStep === 0 && (
                  <div className="space-y-4 dashboard-reveal">
                    {/* Stats Grid - Improved with icons */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="relative rounded p-2.5 border border-white/10 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-2 -bottom-2 opacity-[0.03] pointer-events-none">
                          <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                              <svg className="w-2.5 h-2.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                            </div>
                            <div className="text-[9px] text-white/50 uppercase tracking-wide">Files</div>
                          </div>
                          <div className="text-xl font-bold text-white">1</div>
                        </div>
                      </div>
                      
                      <div className="relative rounded p-2.5 border border-white/10 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-2 -bottom-2 opacity-[0.03] pointer-events-none">
                          <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                              <svg className="w-2.5 h-2.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <div className="text-[9px] text-white/50 uppercase tracking-wide">Status</div>
                          </div>
                          <div className="flex items-center gap-1">
                            <div className="w-1 h-1 rounded-full bg-white animate-pulse" />
                            <span className="text-xs font-semibold text-white">Ready</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="relative rounded p-2.5 border border-white/10 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-2 -bottom-2 opacity-[0.03] pointer-events-none">
                          <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                              <svg className="w-2.5 h-2.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                              </svg>
                            </div>
                            <div className="text-[9px] text-white/50 uppercase tracking-wide">Size</div>
                          </div>
                          <div className="text-xl font-bold text-white">1.2<span className="text-xs text-white/60 ml-0.5">MB</span></div>
                        </div>
                      </div>
                    </div>

                    {/* Main File Card - Improved compact design */}
                    <div className="rounded border border-white/10 overflow-hidden">
                      {/* Card Header */}
                      <div className="px-3 py-2.5 border-b border-white/10 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded flex items-center justify-center border border-white/10">
                            <svg className="w-3.5 h-3.5 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <div className="text-xs font-medium text-white">dna_raw_data.txt</div>
                            <div className="text-[9px] text-white/40 flex items-center gap-1">
                              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Uploaded 2 min ago
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-medium border border-white/10">
                          <svg className="w-2.5 h-2.5 text-white/80" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          <span className="text-white/90">Verified</span>
                        </div>
                      </div>

                      {/* Card Body - Compact data grid with icons */}
                      <div className="p-3">
                        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                          <div className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                              </svg>
                              Variants
                            </div>
                            <span className="text-xs font-semibold text-white">665,124</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              Format
                            </div>
                            <span className="text-xs font-medium text-white/90">Raw v5</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                              </svg>
                              Genotyped
                            </div>
                            <span className="text-xs font-semibold text-white">99.8%</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                              </svg>
                              Quality
                            </div>
                            <span className="text-xs font-medium text-white/90">Excellent</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                              </svg>
                              Build
                            </div>
                            <span className="text-xs font-medium text-white/90">GRCh37</span>
                          </div>
                          <div className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] text-white/50">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                              Encrypted
                            </div>
                            <span className="text-xs font-medium text-white/90">AES-256</span>
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="px-3 pb-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[9px] text-white/50">Processing</span>
                          <span className="text-[9px] text-white/70 font-medium">100%</span>
                        </div>
                        <div className="relative w-full h-1 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full rounded-full progress-bar bg-white/80" style={{ width: '100%' }} />
                        </div>
                      </div>
                    </div>

                    {/* Additional Info Cards */}
                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <div className="rounded p-2.5 border border-white/10">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                            <svg className="w-2.5 h-2.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                            </svg>
                          </div>
                          <span className="text-[9px] text-white/50 uppercase tracking-wide">Coverage</span>
                        </div>
                        <div className="text-sm font-bold text-white">98.7%</div>
                        <div className="text-[9px] text-white/40">Genome mapped</div>
                      </div>
                      
                      <div className="rounded p-2.5 border border-white/10">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                            <svg className="w-2.5 h-2.5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <span className="text-[9px] text-white/50 uppercase tracking-wide">Processed</span>
                        </div>
                        <div className="text-sm font-bold text-white">1.4s</div>
                        <div className="text-[9px] text-white/40">Upload time</div>
                      </div>
                    </div>

                    {/* Footer Note */}
                    <div className="flex items-center justify-between px-3 py-2 rounded border border-white/[0.08] mt-3">
                      <span className="text-[10px] text-white/40">Supported providers</span>
                      <span className="text-[10px] text-white/60 font-medium">23andMe • Ancestry • MyHeritage • FTDNA</span>
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="space-y-3 dashboard-reveal">
                    {/* Large Icon Header - No Title */}
                    <div className="flex flex-col items-center justify-center pb-2">
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center border border-white/10 mb-2">
                        <svg className="w-6 h-6 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                      </div>
                      <div className="text-xs text-white/50 text-center">Processing 665,124 variants</div>
                    </div>
                    
                    {/* Stats Grid - Quick Overview */}
                    <div className="grid grid-cols-3 gap-2 mb-1">
                      <div className="relative rounded p-2 border border-white/10 overflow-hidden">
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center gap-1 mb-1">
                            <div className="w-3.5 h-3.5 rounded flex items-center justify-center border border-white/10">
                              <svg className="w-2 h-2 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <span className="text-[9px] text-white/50 uppercase tracking-wide">Time</span>
                          </div>
                          <div className="text-sm font-bold text-white">~30s</div>
                          <div className="text-[8px] text-white/40">Remaining</div>
                        </div>
                      </div>
                      
                      <div className="relative rounded p-2 border border-white/10 overflow-hidden">
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center gap-1 mb-1">
                            <div className="w-3.5 h-3.5 rounded flex items-center justify-center border border-white/10">
                              <svg className="w-2 h-2 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <span className="text-[9px] text-white/50 uppercase tracking-wide">Done</span>
                          </div>
                          <div className="text-sm font-bold text-white">2/4</div>
                          <div className="text-[8px] text-white/40">Categories</div>
                        </div>
                      </div>
                      
                      <div className="relative rounded p-2 border border-white/10 overflow-hidden">
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center gap-1 mb-1">
                            <div className="w-3.5 h-3.5 rounded flex items-center justify-center border border-white/10">
                              <svg className="w-2 h-2 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                              </svg>
                            </div>
                            <span className="text-[9px] text-white/50 uppercase tracking-wide">Found</span>
                          </div>
                          <div className="text-sm font-bold text-white">107</div>
                          <div className="text-[8px] text-white/40">Insights</div>
                        </div>
                      </div>
                    </div>

                    {/* Overall Progress Card - Compact */}
                    <div className="rounded p-3 border border-white/10">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                          </svg>
                          <span className="text-xs text-white/60">Overall Progress</span>
                        </div>
                        <span className="text-xs font-semibold text-white">50%</span>
                      </div>
                      <div className="relative w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full bg-white/70" style={{ width: '50%' }} />
                      </div>
                    </div>
                    
                    {/* Category Cards - Improved compact design */}
                    <div className="space-y-2">
                      {/* Completed - Health */}
                      <div className="relative rounded p-2.5 border border-white/10 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-3 h-3 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                              <span className="text-xs font-medium text-white">Health Risks</span>
                            </div>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/80">Complete</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] pl-7">
                            <span className="text-white/40">12,847 variants</span>
                            <span className="text-white/70 font-medium">47 insights</span>
                          </div>
                        </div>
                      </div>

                      {/* Completed - Nutrition */}
                      <div className="relative rounded p-2.5 border border-white/10 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-3 h-3 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                              <span className="text-xs font-medium text-white">Nutrition</span>
                            </div>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/80">Complete</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] pl-7">
                            <span className="text-white/40">8,392 variants</span>
                            <span className="text-white/70 font-medium">28 insights</span>
                          </div>
                        </div>
                      </div>

                      {/* Active - Fitness */}
                      <div className="relative rounded p-2.5 border border-white/20 overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)' }}>
                        {/* Large background icon */}
                        <div className="absolute -right-1 -bottom-1 opacity-[0.03] pointer-events-none">
                          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded flex items-center justify-center border border-white/20">
                                <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              </div>
                              <span className="text-xs font-medium text-white">Fitness & Performance</span>
                            </div>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white font-medium">73%</span>
                          </div>
                          <div className="pl-7 space-y-1">
                            <div className="relative w-full h-1 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full rounded-full progress-bar-animated bg-white/80" style={{ width: '73%' }} />
                            </div>
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-white/40">6,124 of 8,431 variants</span>
                              <span className="text-white/70 font-medium">32 insights</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Queued - Traits */}
                      <div className="relative rounded p-2.5 border border-white/10 opacity-50 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-3 h-3 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </div>
                              <span className="text-xs font-medium text-white/70">Traits & Ancestry</span>
                            </div>
                            <span className="text-[9px] text-white/40">Queued</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* New - Pharmacogenomics (Queued) */}
                      <div className="relative rounded p-2.5 border border-white/10 opacity-50 overflow-hidden">
                        {/* Large background icon */}
                        <div className="absolute -right-1 -bottom-1 opacity-[0.02] pointer-events-none">
                          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                          </svg>
                        </div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-3 h-3 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </div>
                              <span className="text-xs font-medium text-white/70">Drug Response</span>
                            </div>
                            <span className="text-[9px] text-white/40">Queued</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="space-y-4 dashboard-reveal">
                    {/* Results Header */}
                    <div className="rounded p-4 backdrop-blur-md border border-white/10">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-start gap-2">
                          <div className="w-8 h-8 rounded flex items-center justify-center backdrop-blur-sm border border-white/10">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-white mb-0.5">Analysis Complete</div>
                            <div className="text-[10px] text-white/60 flex items-center gap-1">
                              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                                <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                              </svg>
                              127 personalized insights
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded backdrop-blur-sm border border-white/10">
                          <div className="w-1 h-1 rounded-full bg-white animate-pulse" />
                          <span className="text-[10px] font-medium text-white">Ready</span>
                        </div>
                      </div>
                      
                      {/* Quick Stats with Icons */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="group relative rounded p-2 backdrop-blur-sm transition-all hover:scale-105 cursor-pointer border border-white/10 overflow-hidden">
                          {/* Large background icon */}
                          <div className="absolute -right-1 -bottom-1 opacity-[0.03] pointer-events-none">
                            <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                            </svg>
                          </div>
                          <div className="relative z-10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-2.5 h-2.5 text-white/90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                </svg>
                              </div>
                              <div className="text-[10px] font-medium text-white/60">Health</div>
                            </div>
                            <div className="text-xl font-bold text-white">47</div>
                            <div className="text-[9px] text-white/40">insights</div>
                          </div>
                        </div>
                        
                        <div className="group relative rounded p-2 backdrop-blur-sm transition-all hover:scale-105 cursor-pointer border border-white/10 overflow-hidden">
                          {/* Large background icon */}
                          <div className="absolute -right-1 -bottom-1 opacity-[0.03] pointer-events-none">
                            <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                          </div>
                          <div className="relative z-10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-2.5 h-2.5 text-white/90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                              </div>
                              <div className="text-[10px] font-medium text-white/60">Fitness</div>
                            </div>
                            <div className="text-xl font-bold text-white">52</div>
                            <div className="text-[9px] text-white/40">insights</div>
                          </div>
                        </div>
                        
                        <div className="group relative rounded p-2 backdrop-blur-sm transition-all hover:scale-105 cursor-pointer border border-white/10 overflow-hidden">
                          {/* Large background icon */}
                          <div className="absolute -right-1 -bottom-1 opacity-[0.03] pointer-events-none">
                            <svg className="w-14 h-14 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                            </svg>
                          </div>
                          <div className="relative z-10">
                            <div className="flex items-center gap-1.5 mb-1">
                              <div className="w-4 h-4 rounded flex items-center justify-center border border-white/10">
                                <svg className="w-2.5 h-2.5 text-white/90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                                </svg>
                              </div>
                              <div className="text-[10px] font-medium text-white/60">Nutrition</div>
                            </div>
                            <div className="text-xl font-bold text-white">28</div>
                            <div className="text-[9px] text-white/40">insights</div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Additional Stats Row */}
                      <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                        <div className="flex items-center gap-1 text-white/50">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>Processed in 2.3s</span>
                        </div>
                        <div className="flex items-center gap-1 text-white/50">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                          </svg>
                          <span>665K variants</span>
                        </div>
                      </div>
                    </div>

                    {/* Insight List - Clean table format */}
                    <div className="rounded border border-white/10 overflow-hidden bg-white/[0.03]">
                      <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02]">
                        <span className="text-xs font-medium text-white">Top Insights</span>
                      </div>

                      <div className="divide-y divide-white/[0.08]">
                        <div className="px-4 py-3 hover:bg-white/[0.02] transition-colors cursor-pointer">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded border border-white/10 flex items-center justify-center bg-white/[0.03] flex-shrink-0 mt-0.5">
                              <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium text-white mb-0.5">Cardiovascular Health</div>
                              <div className="text-[10px] text-white/40 mb-2">12 markers • APOE, LPA, PCSK9</div>
                              <div className="text-[11px] text-white/60 leading-relaxed">Moderate attention recommended for cholesterol management</div>
                            </div>
                          </div>
                        </div>

                        <div className="px-4 py-3 hover:bg-white/[0.02] transition-colors cursor-pointer">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded border border-white/10 flex items-center justify-center bg-white/[0.03] flex-shrink-0 mt-0.5">
                              <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium text-white mb-0.5">Endurance Performance</div>
                              <div className="text-[10px] text-white/40 mb-2">8 markers • ACE, ACTN3, PPARA</div>
                              <div className="text-[11px] text-white/60 leading-relaxed">Enhanced aerobic capacity and endurance potential</div>
                            </div>
                          </div>
                        </div>

                        <div className="px-4 py-3 hover:bg-white/[0.02] transition-colors cursor-pointer">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded border border-white/10 flex items-center justify-center bg-white/[0.03] flex-shrink-0 mt-0.5">
                              <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium text-white mb-0.5">Lactose Metabolism</div>
                              <div className="text-[10px] text-white/40 mb-2">3 markers • LCT gene</div>
                              <div className="text-[11px] text-white/60 leading-relaxed">Full lactase persistence - normal dairy digestion</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Stats */}
                    <div className="flex items-center justify-between px-3 py-2 rounded bg-white/[0.03] border border-white/[0.08]">
                      <span className="text-[10px] text-white/40">Analysis time: 2.3s</span>
                      <button className="text-[10px] text-white/80 hover:text-white font-medium">View All →</button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dashboard Footer */}
              <div className="px-6 py-3 border-t border-white/10 flex items-center justify-between backdrop-blur-sm" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <div className="text-[10px] text-white/50 flex items-center gap-1.5">
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Encrypted & Private
                </div>
                <button className="text-[10px] text-white/90 hover:text-white transition-colors font-medium flex items-center gap-1 group">
                  Full Report
                  <svg className="h-3 w-3 transform group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .dashboard-reveal {
          opacity: 0;
          transform: translateY(20px);
          animation: dashboardReveal 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes dashboardReveal {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .progress-bar {
          animation: progressGrow 1.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes progressGrow {
          from {
            width: 0%;
          }
        }
        .progress-bar-animated {
          animation: progressPulse 2s ease-in-out infinite;
        }
        @keyframes progressPulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </section>
  );
}
