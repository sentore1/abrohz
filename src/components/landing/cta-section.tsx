"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { BookingModal } from "./booking-modal";
import { WaitlistModal } from "./waitlist-modal";

export function CtaSection() {
  const [isVisible, setIsVisible] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [waitlistModalOpen, setWaitlistModalOpen] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.2 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePosition({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <section id="cta" ref={sectionRef} className="relative py-16 md:py-24 lg:py-32 overflow-hidden">
      <div className="w-full px-4 md:px-6 lg:px-8 max-w-7xl mx-auto">
        <div
          className={`relative transition-all duration-1000 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          onMouseMove={handleMouseMove}
        >
          <div
            className="absolute inset-0 opacity-10 pointer-events-none transition-opacity duration-300 hidden md:block"
            style={{ background: `radial-gradient(600px circle at ${mousePosition.x}% ${mousePosition.y}%, rgba(0,0,0,0.15), transparent 40%)` }}
          />
          <div className="relative z-10 py-12 md:py-16 lg:py-24">
            <div className="flex flex-col lg:flex-row items-start justify-between gap-8 md:gap-12">
              <div className="flex-1">
                <h2 className="text-3xl md:text-4xl lg:text-7xl font-display tracking-tight mb-6 md:mb-8 leading-tight lg:leading-[0.95]">
                  Ready to unlock
                  <br />
                  your genetic potential?
                </h2>
              </div>
              <div className="flex-1 lg:max-w-xl">
                <p className="text-base md:text-lg lg:text-xl text-muted-foreground mb-8 md:mb-12 leading-relaxed">
                  Join thousands of people discovering personalized health insights from their DNA. 
                  Start free, learn infinitely.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3">
                  <Button
                    size="sm"
                    className="bg-foreground hover:bg-foreground/90 text-background px-6 h-10 sm:h-9 text-sm rounded-full group w-full sm:w-auto"
                    onClick={() => setWaitlistModalOpen(true)}
                  >
                    Get early access
                    <ArrowRight className="w-3.5 h-3.5 ml-2 transition-transform group-hover:translate-x-1" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-10 sm:h-9 px-6 text-sm border-foreground/20 hover:bg-foreground/5 w-full sm:w-auto"
                    onClick={() => setBookingModalOpen(true)}
                  >
                    Book a demo
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <BookingModal open={bookingModalOpen} onOpenChange={setBookingModalOpen} />
      <WaitlistModal open={waitlistModalOpen} onOpenChange={setWaitlistModalOpen} />
    </section>
  );
}
