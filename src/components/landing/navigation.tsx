"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import Image from "next/image";

const navLinks = [
  { name: "FEATURES", href: "#features" },
  { name: "HOW IT WORKS", href: "#how-it-works" },
  { name: "GET STARTED", href: "#cta" },
];

export function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="fixed z-50 top-0 left-0 right-0">
      <nav className="h-9 relative" style={{ backgroundColor: "#FFFFFF" }}>
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <line x1="33.33%" y1="0" x2="33.33%" y2="100%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
          <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#9a9a9a" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="2 2" />
        </svg>

        {/* Desktop */}
        <div className="hidden lg:grid h-full w-full" style={{ gridTemplateColumns: "1fr 2.3fr 1.7fr 1.7fr" }}>
          <div className="flex items-center pl-4 pr-5 h-full">
            <a href="#" className="flex items-center -mt-1">
              <Image src="/logo.png" alt="4DNA Logo" width={64} height={64} className="flex-shrink-0" />
            </a>
          </div>
          <div className="flex items-center px-8 h-full">
            <a href="#features" className="text-[9px] font-mono tracking-[0.18em] text-foreground/35 hover:text-foreground/70 transition-colors duration-300">
              FEATURES
            </a>
          </div>
          <div className="flex items-center px-8 h-full">
            <a href="#how-it-works" className="text-[9px] font-mono tracking-[0.18em] text-foreground/35 hover:text-foreground/70 transition-colors duration-300">
              HOW IT WORKS
            </a>
          </div>
          <div className="flex items-center justify-end pr-4 h-full">
            <a href="#cta" className="text-[9px] font-mono tracking-[0.18em] text-foreground/35 hover:text-foreground/70 transition-colors duration-300">
              GET STARTED
            </a>
          </div>
        </div>

        {/* Mobile */}
        <div className="flex lg:hidden items-center justify-between px-6 h-full">
          <a href="#" className="flex items-center gap-2">
            <Image src="/logo.png" alt="4DNA Logo" width={64} height={64} className="flex-shrink-0" />
          </a>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-1.5" aria-label="Toggle menu">
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile full-screen menu */}
      <div
        className={`lg:hidden fixed inset-0 z-40 transition-all duration-500 ${isMobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        style={{ top: 36, backgroundColor: "#FFFFFF" }}
      >
        <div className="flex flex-col px-8 pt-12 gap-8">
          {navLinks.map((link, i) => (
            <a
              key={link.name}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`text-xl font-mono text-foreground transition-all duration-500 ${isMobileMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
              style={{ transitionDelay: isMobileMenuOpen ? `${i * 75}ms` : "0ms" }}
            >
              {link.name}
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}
