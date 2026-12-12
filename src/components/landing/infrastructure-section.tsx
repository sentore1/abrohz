"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";

export function InfrastructureSection() {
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
    <section ref={sectionRef} className="relative py-24 lg:py-32 overflow-hidden">
      <div className="w-full px-3 lg:px-4">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          <div className={`transition-all duration-700 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-8"}`}>
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">
              <span className="w-8 h-px bg-foreground/30" />
              Infrastructure
            </span>
            <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-8">
              Fast, secure,
              <br />
              everywhere.
            </h2>
            <p className="text-xl text-muted-foreground leading-relaxed mb-12">
              Analyze once, access globally. Our infrastructure spans 17 strategic data centers 
              across 6 continents, ensuring sub-50ms response times for 99% of users worldwide.
            </p>
            <div className="grid grid-cols-3 gap-8">
              <div>
                <div className="text-4xl lg:text-5xl font-display mb-2">17+</div>
                <div className="text-sm text-muted-foreground">Edge locations</div>
              </div>
              <div>
                <div className="text-4xl lg:text-5xl font-display mb-2">99.99%</div>
                <div className="text-sm text-muted-foreground">Guaranteed uptime</div>
              </div>
              <div>
                <div className="text-4xl lg:text-5xl font-display mb-2">&lt;50ms</div>
                <div className="text-sm text-muted-foreground">Avg. response time</div>
              </div>
            </div>
          </div>

          <div className={`transition-all duration-700 delay-200 ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}`}>
            <Image
              src="/images/fourdnaplate.png"
              alt="4DNA Plate"
              width={280}
              height={280}
              className="w-1/2 h-auto object-contain mx-auto"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
