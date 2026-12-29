"use client";

import { ArrowUpRight } from "lucide-react";
import { usePathname } from "next/navigation";

const footerLinks = {
  Company: [
    { name: "About", href: "/about" },
    { name: "Careers", href: "/careers" },
    { name: "Blog", href: "/blog" },
    { name: "Press", href: "/press" },
    { name: "Partners", href: "/partners" },
    { name: "Contact", href: "mailto:004dna@gmail.com" },
    { name: "Community", href: "/community" },
  ],
  Product: [
    { name: "Features", href: "/features" },
    { name: "How it works", href: "/howitworks" },
    { name: "Pricing", href: "/pricing" },
    { name: "Dashboard", href: "/dashboard" },
    { name: "API", href: "/api" },
    { name: "Integrations", href: "/integrations" },
  ],
  Resources: [
    { name: "Science", href: "/science" },
    { name: "Research", href: "/research" },
    { name: "Supported Tests", href: "/supported-dna-tests" },
    { name: "Help Center", href: "/help" },
    { name: "FAQ", href: "/faq" },
    { name: "Support", href: "/support" },
    { name: "System Status", href: "/status" },
  ],
  Legal: [
    { name: "Privacy", href: "/policy" },
    { name: "Terms", href: "/terms" },
    { name: "Security", href: "/datasecurity" },
    { name: "Compliance", href: "/compliance" },
    { name: "Cookie Policy", href: "/cookies" },
    { name: "Medical Disclaimer", href: "/disclaimer" },
    { name: "Data Protection", href: "/data-protection" },
  ],
};

const socialLinks = [
  { name: "Instagram", href: "https://instagram.com/fourdna" },
];

export function FooterSection() {
  const pathname = usePathname();

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // Only handle anchor links when on landing page
    if (href.startsWith('/#') && pathname === '/') {
      // Let default behavior handle scroll on landing page
      return;
    }
    // For anchor links when NOT on landing page, redirect to landing page
    if (href.startsWith('/#') && pathname !== '/') {
      e.preventDefault();
      window.location.href = href;
    }
  };

  return (
    <footer className="relative" style={{ backgroundColor: '#0083FF' }}>
      <div className="relative z-10 w-full px-3 lg:px-4">
        <div className="py-16 lg:py-24">
          <div className="flex flex-col md:flex-row justify-between gap-12">
            <div className="md:w-auto md:flex-1 shrink-0">
              <a href="/" className="inline-flex items-center gap-2 mb-6">
                <span className="text-2xl font-semibold text-white" style={{ fontFamily: 'var(--font-comfortaa, sans-serif)' }}>FourDNA</span>
              </a>
              <p className="text-2xl lg:text-4xl text-white leading-relaxed font-intore uppercase font-bold mb-6">
                The platform for genetic insights. Analyze, understand, and act on your DNA with unprecedented precision.
              </p>
              <p className="text-[12px] text-white/80 leading-relaxed font-normal">
                The platform for genetic insights. Analyze, understand, and act on your DNA with unprecedented precision. Our advanced genomic analysis platform combines cutting-edge artificial intelligence with clinical-grade sequencing technology to deliver personalized health insights that matter. We process billions of genetic markers to identify variants, predict health risks, and provide actionable recommendations tailored to your unique genetic profile. From cardiovascular health to metabolic efficiency, athletic performance to nutrition optimization, our comprehensive DNA analysis covers every aspect of your wellbeing. With enterprise-grade security, HIPAA compliance, and zero-knowledge architecture, your genetic data remains private and protected. Join thousands of individuals who have already discovered their genetic potential and transformed their approach to personalized health and wellness.
              </p>
            </div>
            <div className="flex flex-col gap-12">
              <div className="grid grid-cols-2 gap-x-16 gap-y-12">
                {["Company", "Product", "Resources", "Legal"].map((title) => (
                  <div key={title}>
                    <h3 className="text-sm font-medium mb-6 text-white">{title}</h3>
                    <ul className="space-y-2">
                      {footerLinks[title as keyof typeof footerLinks].map((link) => (
                        <li key={link.name}>
                          <a
                            href={link.href}
                            onClick={(e) => handleLinkClick(e, link.href)}
                            className="text-sm text-white/80 hover:text-white transition-colors inline-flex items-center gap-2"
                          >
                            {link.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="flex gap-6">
                {socialLinks.map((link) => (
                  <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-white/80 hover:text-white transition-colors flex items-center gap-1 group"
                  >
                    {link.name}
                    <ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/70 font-alice">© 2027 FourDNA CCode 156527738. All rights reserved. FourDNA and the FourDNA logo are registered trademarks. This platform is intended for informational and research purposes. Genetic analysis results should be discussed with qualified healthcare professionals.</p>
          <div className="flex items-center gap-4">
            <p className="text-sm font-intore uppercase font-bold text-white/80">© 2027 FourDNA CCode 156527738. All rights reserved.</p>
            <span className="flex items-center gap-2 text-sm text-white/80">
              <span className="w-2 h-2 rounded-full bg-white/80" />
              All systems operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
