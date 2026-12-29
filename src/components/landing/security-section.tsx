"use client";

import { useEffect, useState, useRef } from "react";
import { Shield, Lock, Eye, FileCheck, Server, Key, AlertTriangle, RefreshCw, Globe, Database, Cpu, Activity } from "lucide-react";

const colLeft = [
  { icon: Shield,        title: "Genetic Privacy First",        description: "Your DNA data is encrypted at the molecular level with zero-knowledge architecture." },
  { icon: Lock,          title: "Chromosome Protection",        description: "Every base pair secured with military-grade encryption standards." },
  { icon: Eye,           title: "Genomic Anonymization",        description: "Advanced de-identification ensures your genetic identity stays private." },
  { icon: FileCheck,     title: "DNA Data Rights",              description: "You own your genome. Full control over access, sharing, and deletion." },
  { icon: Server,        title: "Isolated Sequencing",          description: "Each genetic analysis runs in a completely isolated secure environment." },
  { icon: Key,           title: "Biometric Authentication",     description: "Multi-factor authentication protects your most personal data." },
  { icon: AlertTriangle, title: "Mutation Monitoring",          description: "Real-time alerts for unauthorized access to your genetic information." },
  { icon: RefreshCw,     title: "Continuous Genetic Updates",   description: "Your DNA analysis evolves as new research emerges." },
];

const colRight = [
  { icon: Globe,     title: "Global DNA Standards",         description: "Compliant with international genomic data protection regulations." },
  { icon: Database,  title: "Genetic Audit Trail",          description: "Complete transparency every access to your DNA is logged and traceable." },
  { icon: Cpu,       title: "Quantum-Ready Security",       description: "Future-proof encryption that protects against emerging threats." },
  { icon: Activity,  title: "24/7 Genome Monitoring",       description: "Round-the-clock protection for your most valuable biological asset." },
  { icon: Lock,      title: "Hereditary Data Shield",       description: "Protects not just your DNA, but family genetic information too." },
  { icon: Shield,    title: "Penetration-Proof Vaults",     description: "Your genomic data stored in fortified digital vaults." },
  { icon: Eye,       title: "Transparent Processing",       description: "See exactly how your DNA is analyzed and who has access." },
  { icon: FileCheck, title: "Genetic Data Sovereignty",     description: "Your DNA stays in your chosen location never shared without consent." },
];

const certifications = ["DNA Encrypted", "Genome Protected", "Bio-Secure", "Gene Safe", "Privacy First"];

export function SecuritySection() {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef   = useRef<HTMLElement>(null);
  const col1Ref   = useRef<HTMLDivElement>(null);
  const col2Ref  = useRef<HTMLDivElement>(null);
  const col3Ref  = useRef<HTMLDivElement>(null);
  const col4Ref  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      const rect    = sectionRef.current.getBoundingClientRect();
      const winH    = window.innerHeight;
      const total   = rect.height + winH;
      const elapsed = winH - rect.top;
      const progress = Math.min(Math.max(elapsed / total, 0), 1);
      const range   = 220;
      if (col1Ref.current)  col1Ref.current.style.transform  = `translateY(${(progress - 0.5) *  range}px)`;
      if (col2Ref.current)  col2Ref.current.style.transform = `translateY(${(progress - 0.5) * -range}px)`;
      if (col3Ref.current)  col3Ref.current.style.transform  = `translateY(${(progress - 0.5) *  range * 0.7}px)`;
      if (col4Ref.current)  col4Ref.current.style.transform = `translateY(${(progress - 0.5) * -range * 0.7}px)`;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <section id="security" ref={sectionRef} className="relative py-24 lg:py-32 bg-foreground/[0.02] overflow-hidden">
      <div className="w-full px-3 lg:px-4">
        <div className="grid lg:grid-cols-2 gap-12 mb-16 lg:mb-20">
          <div className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight">
              Your DNA is
              <br />
              <span className="text-muted-foreground">non-negotiable.</span>
            </h2>
          </div>
          <div className={`text-right transition-all duration-700 delay-200 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}`}>
            <h3 className="text-3xl lg:text-5xl font-intore uppercase tracking-tight font-bold">
              YOUR DNA IS
              <br />
              <span className="text-muted-foreground">NON-NEGOTIABLE.</span>
            </h3>
          </div>
        </div>

        <div className={`transition-all duration-700 mb-16 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">Security</span>
          <p className="text-xl text-muted-foreground leading-relaxed mb-12 max-w-2xl">
            Enterprise-grade genomic security isn&apos;t optional. It&apos;s built into every layer
            of our platform, from infrastructure to application.
          </p>
          <div className="flex flex-wrap gap-0 items-center">
            {certifications.map((cert, i) => (
              <div key={cert} className="flex items-center">
                <span
                  className={`px-2.5 py-1 text-xs font-mono transition-all duration-500 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                  style={{ transitionDelay: `${i * 50 + 200}ms` }}
                >
                  {cert}
                </span>
                {i < certifications.length - 1 && (
                  <span className="text-gray-300 mx-1">|</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-0 overflow-hidden" style={{ maxHeight: "480px" }}>
          <div ref={col1Ref} className="flex flex-col gap-0 will-change-transform" style={{ transition: "transform 0.15s cubic-bezier(0.25,0.1,0.25,1)" }}>
            {colLeft.slice(0, 4).map((f, i) => (
              <div key={f.title} className={`p-5 border border-gray-300 hover:border-gray-400 transition-all duration-500 group ${isVisible ? "opacity-100" : "opacity-0"}`} style={{ transitionDelay: `${i * 60}ms` }}>
                <div className="flex items-start gap-3">
                  <f.icon className="w-4 h-4 shrink-0 mt-0.5 text-foreground/50" />
                  <div>
                    <h3 className="text-sm font-medium mb-0.5">{f.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{f.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div ref={col2Ref} className="flex flex-col gap-0 will-change-transform mt-10" style={{ transition: "transform 0.15s cubic-bezier(0.25,0.1,0.25,1)" }}>
            {colLeft.slice(4, 8).map((f, i) => (
              <div key={f.title} className={`p-5 border border-gray-300 hover:border-gray-400 transition-all duration-500 group ${isVisible ? "opacity-100" : "opacity-0"}`} style={{ transitionDelay: `${i * 60 + 150}ms` }}>
                <div className="flex items-start gap-3">
                  <f.icon className="w-4 h-4 shrink-0 mt-0.5 text-foreground/50" />
                  <div>
                    <h3 className="text-sm font-medium mb-0.5">{f.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{f.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div ref={col3Ref} className="flex flex-col gap-0 will-change-transform" style={{ transition: "transform 0.15s cubic-bezier(0.25,0.1,0.25,1)" }}>
            {colRight.slice(0, 4).map((f, i) => (
              <div key={f.title} className={`p-5 border border-gray-300 hover:border-gray-400 transition-all duration-500 group ${isVisible ? "opacity-100" : "opacity-0"}`} style={{ transitionDelay: `${i * 60 + 300}ms` }}>
                <div className="flex items-start gap-3">
                  <f.icon className="w-4 h-4 shrink-0 mt-0.5 text-foreground/50" />
                  <div>
                    <h3 className="text-sm font-medium mb-0.5">{f.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{f.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div ref={col4Ref} className="flex flex-col gap-0 will-change-transform mt-10" style={{ transition: "transform 0.15s cubic-bezier(0.25,0.1,0.25,1)" }}>
            {colRight.slice(4, 8).map((f, i) => (
              <div key={f.title} className={`p-5 border border-gray-300 hover:border-gray-400 transition-all duration-500 group ${isVisible ? "opacity-100" : "opacity-0"}`} style={{ transitionDelay: `${i * 60 + 450}ms` }}>
                <div className="flex items-start gap-3">
                  <f.icon className="w-4 h-4 shrink-0 mt-0.5 text-foreground/50" />
                  <div>
                    <h3 className="text-sm font-medium mb-0.5">{f.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{f.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
