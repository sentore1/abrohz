"use client";

import { useState, useEffect, useRef } from "react";
import { ArrowRight, Play, Pause, RotateCcw, Menu, X, Grid3X3, MoreHorizontal, Target, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function Home() {
  const [isAnimating, setIsAnimating] = useState(true);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [hoveredVariant, setHoveredVariant] = useState<any>(null);
  const [showContent, setShowContent] = useState(false);
  const [isDNAHovered, setIsDNAHovered] = useState(false);
  const [showButtons, setShowButtons] = useState(false);
  const [showFooter, setShowFooter] = useState(false);
  const [showOtherPages, setShowOtherPages] = useState(false);
  const [hoveredPage, setHoveredPage] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [footerScroll, setFooterScroll] = useState(0);
  const [footerHoveredPage, setFooterHoveredPage] = useState<string | null>(null);
  const [modalPosition, setModalPosition] = useState(0);
  const animationRef = useRef<number>();
  const timeoutRef = useRef<NodeJS.Timeout>();
  const feedbackTimeoutRef = useRef<NodeJS.Timeout>();
  const footerRef = useRef<HTMLDivElement>(null);

  // Animation effect for DNA helix rotation
  useEffect(() => {
    if (!isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    const animate = () => {
      setRotation((prev) => prev + animationSpeed);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating, animationSpeed]);

  // DNA Helix Generation Function
  const generateDNAHelix = () => {
    const helixHeight = 400;
    const centerX = 250;
    const radius = 90;
    const turns = 3;
    const totalPoints = 120;

    const strand1Points = [];
    const strand2Points = [];

    for (let i = 0; i <= totalPoints; i++) {
      const progress = i / totalPoints;
      const angle1 = (progress * turns * 360 + rotation) * (Math.PI / 180);
      const angle2 =
        (progress * turns * 360 + rotation + 180) * (Math.PI / 180);

      const y = progress * helixHeight;

      strand1Points.push({
        x: centerX + Math.cos(angle1) * radius,
        y: y,
        z: Math.sin(angle1) * radius,
      });

      strand2Points.push({
        x: centerX + Math.cos(angle2) * radius,
        y: y,
        z: Math.sin(angle2) * radius,
      });
    }

    return { strand1Points, strand2Points, helixHeight };
  };

  // Sample genetic variants for demonstration
  const sampleVariants = [
    { rsId: "rs1815739", category: "Fitness", impact: "high", color: "#10B981", description: "Associated with muscle fiber composition and athletic performance. May influence power vs endurance capabilities." },
    { rsId: "rs4680", category: "Cognitive", impact: "medium", color: "#10B981", description: "Affects dopamine metabolism in the brain, influencing cognitive function and stress response." },
    { rsId: "rs1801282", category: "Metabolism", impact: "high", color: "#10B981", description: "Related to fat metabolism and insulin sensitivity. May affect weight management and diabetes risk." },
    { rsId: "rs7903146", category: "Diabetes", impact: "high", color: "#10B981", description: "Strong association with type 2 diabetes risk and glucose metabolism regulation." },
    { rsId: "rs1800497", category: "Behavior", impact: "medium", color: "#10B981", description: "Influences dopamine receptor density, affecting reward-seeking behavior and addiction susceptibility." },
    { rsId: "rs662799", category: "Cardiovascular", impact: "low", color: "#10B981", description: "Minor influence on cholesterol levels and cardiovascular health markers." },
    { rsId: "rs1042713", category: "Respiratory", impact: "medium", color: "#10B981", description: "Affects beta-2 adrenergic receptor function, influencing asthma risk and bronchodilator response." },
    { rsId: "rs1800629", category: "Inflammation", impact: "high", color: "#10B981", description: "Regulates inflammatory response and may influence autoimmune disease susceptibility." },
  ];

  // Get variant position along the helix
  const getVariantHelixPosition = (variantIndex: number, totalVariants: number) => {
    if (totalVariants <= 1) return { x: 250, y: 250, z: 0 };

    const progress = variantIndex / (totalVariants - 1);
    const angle = (progress * 3 * 360 + rotation) * (Math.PI / 180);
    const y = progress * 400;

    return {
      x: 250 + Math.cos(angle) * 100,
      y: y,
      z: Math.sin(angle) * 100,
    };
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-2 sm:p-4">
      {/* Feedback Icon */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
        <div className="relative">
          <div className="cursor-pointer transition-all" onMouseEnter={() => {setShowFeedback(true); if(feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);}} onMouseLeave={() => {feedbackTimeoutRef.current = setTimeout(() => setShowFeedback(false), 300);}}>
            <Target className="w-4 h-4 text-blue-600" />
          </div>
          {showFeedback && (
            <div className="absolute right-0 bottom-full mb-2 bg-white rounded-2xl p-4 shadow-lg border border-gray-200 w-64" onMouseEnter={() => {if(feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);}} onMouseLeave={() => {setShowFeedback(false);}}>
              {feedbackSent ? (
                <div className="text-center py-8">
                  <div className="text-green-600 text-lg font-semibold mb-2">✓ Success!</div>
                  <p className="text-sm text-gray-600">Your feedback has been sent.</p>
                </div>
              ) : (
                <>
                  <textarea id="feedbackMessage" placeholder="Type your message here." className="w-full h-24 p-3 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3" />
                  <button
                    onClick={() => {
                      window.open('https://instagram.com/abrohz', '_blank');
                      setFeedbackSent(true);
                      setTimeout(() => {
                        setFeedbackSent(false);
                        setShowFeedback(false);
                      }, 2000);
                    }}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    Send Feedback
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl w-full relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 items-center">
          {/* Left Content */}
          <div className="space-y-4 sm:space-y-6 relative px-2 sm:px-0">

            <div className="transition-all duration-500 opacity-100 translate-y-0">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light text-gray-900">
                Unlock Your<br />Genetic Potential
              </h1>
              
              <p className="text-sm sm:text-base text-gray-600 mt-3 sm:mt-4">
                Discover personalized health insights from your DNA.
              </p>
            </div>
            
            <div className="space-y-3 sm:space-y-4 transition-all duration-500 translate-y-0" onMouseEnter={() => {if (timeoutRef.current) clearTimeout(timeoutRef.current); setShowButtons(true);}} onMouseLeave={() => {timeoutRef.current = setTimeout(() => {setShowButtons(false); setShowOtherPages(false); setShowPreview(false); setHoveredPage(null);}, 2000);}}>
              <Link
                href="/dashboard"
                className="inline-flex items-center px-5 py-2.5 sm:px-6 sm:py-3 text-sm sm:text-base text-white bg-blue-600 rounded-full hover:bg-blue-700 hover:scale-105 transition-all relative overflow-hidden group"
              >
                <span className="relative z-10 flex items-center">
                  Start Analysis
                  <ArrowRight className="ml-2 w-3 h-3 sm:w-4 sm:h-4" />
                </span>
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-700 ease-in-out"></span>
              </Link>
              
              <div className={`flex flex-wrap gap-2 transition-all duration-300 ${showButtons ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                <Link href="/features" className={`inline-block px-3 py-1 sm:px-4 sm:py-1 text-xs sm:text-sm border border-gray-200 rounded-full transition-all text-center relative overflow-hidden group ${hoveredPage === 'features' ? 'bg-gray-200 text-gray-800 scale-110' : 'text-gray-600 hover:bg-gray-50 hover:scale-105'}`} onMouseEnter={() => {if(window.innerWidth >= 1024) {setHoveredPage('features'); setShowPreview(true);}}}>
                  <span className="relative z-10">View Features</span>
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gray-200/50 to-transparent group-hover:translate-x-full transition-transform duration-700 ease-in-out"></span>
                </Link>
                <Link href="/pricing" className={`inline-block px-3 py-1 sm:px-4 sm:py-1 text-xs sm:text-sm border border-gray-200 rounded-full transition-all text-center relative overflow-hidden group ${hoveredPage === 'pricing' ? 'bg-gray-200 text-gray-800 scale-110' : 'text-gray-600 hover:bg-gray-50 hover:scale-105'}`} onMouseEnter={() => {if(window.innerWidth >= 1024) {setHoveredPage('pricing'); setShowPreview(true);}}}>
                  <span className="relative z-10">See Pricing</span>
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gray-200/50 to-transparent group-hover:translate-x-full transition-transform duration-700 ease-in-out"></span>
                </Link>
                <button 
                  className="inline-block px-3 py-1 sm:px-4 sm:py-1 text-xs sm:text-sm text-gray-500 border border-gray-200 rounded-full hover:bg-gray-50 hover:scale-105 transition-all text-center lg:block hidden relative overflow-hidden group"
                  onMouseEnter={() => setShowOtherPages(true)}
                >
                  <span className="relative z-10">Other Pages <span className="text-[8px] text-white bg-blue-600 px-1 py-0.5 rounded-full ml-1">more</span></span>
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-gray-200/50 to-transparent group-hover:translate-x-full transition-transform duration-700 ease-in-out"></span>
                </button>
                
                <Link href="/science" className="inline-block lg:hidden px-2 py-0.5 text-[10px] text-gray-500 border border-gray-100 rounded-full hover:bg-gray-50 transition-all text-center">
                  About
                </Link>
                <Link href="mailto:004dna@gmail.com" className="inline-block lg:hidden px-2 py-0.5 text-[10px] text-gray-500 border border-gray-100 rounded-full hover:bg-gray-50 transition-all text-center">
                  Contact
                </Link>
                <Link href="/help" className="inline-block lg:hidden px-2 py-0.5 text-[10px] text-gray-500 border border-gray-100 rounded-full hover:bg-gray-50 transition-all text-center">
                  Help
                </Link>
                <Link href="/policy" className="inline-block lg:hidden px-2 py-0.5 text-[10px] text-gray-500 border border-gray-100 rounded-full hover:bg-gray-50 transition-all text-center">
                  Privacy
                </Link>
                
                <div className={`hidden lg:flex flex-wrap gap-2 transition-all duration-300 ${showOtherPages ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                  <Link href="/science" className={`inline-block px-3 py-0.5 sm:px-4 sm:py-1 text-xs border border-gray-100 rounded-full transition-all text-center ${hoveredPage === 'about' ? 'bg-gray-200 text-gray-800 scale-110' : 'text-gray-500 hover:bg-gray-50 hover:scale-105'}`} onMouseEnter={() => {setHoveredPage('about'); setShowPreview(true);}}>
                    About
                  </Link>
                  <Link href="mailto:004dna@gmail.com" className={`inline-block px-3 py-0.5 sm:px-4 sm:py-1 text-xs border border-gray-100 rounded-full transition-all text-center ${hoveredPage === 'contact' ? 'bg-gray-200 text-gray-800 scale-110' : 'text-gray-500 hover:bg-gray-50 hover:scale-105'}`} onMouseEnter={() => {setHoveredPage('contact'); setShowPreview(true);}}>
                    Contact
                  </Link>
                  <Link href="/help" className={`inline-block px-3 py-0.5 sm:px-4 sm:py-1 text-xs border border-gray-100 rounded-full transition-all text-center ${hoveredPage === 'help' ? 'bg-gray-200 text-gray-800 scale-110' : 'text-gray-500 hover:bg-gray-50 hover:scale-105'}`} onMouseEnter={() => {setHoveredPage('help'); setShowPreview(true);}}>
                    Help
                  </Link>
                  <Link href="/policy" className={`inline-block px-3 py-0.5 sm:px-4 sm:py-1 text-xs border border-gray-100 rounded-full transition-all text-center ${hoveredPage === 'privacy' ? 'bg-gray-200 text-gray-800 scale-110' : 'text-gray-500 hover:bg-gray-50 hover:scale-105'}`} onMouseEnter={() => {setHoveredPage('privacy'); setShowPreview(true);}}>
                    Privacy
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content - Animated DNA Helix */}
          <div className="relative -mt-8 lg:mt-0">


            {/* DNA Helix Visualization */}
            <div className={`h-[400px] sm:h-[500px] relative overflow-hidden transition-all duration-300 flex items-center justify-center ${showPreview ? 'hidden lg:block lg:transform lg:scale-[0.3] lg:translate-x-[200px] lg:-translate-y-[150px]' : isDNAHovered ? 'scale-105 sm:scale-110' : 'scale-95 sm:scale-90'}`} onMouseEnter={() => {setIsAnimating(false); setShowContent(true); setIsDNAHovered(true);}} onMouseLeave={() => {setIsAnimating(true); setIsDNAHovered(false);}}>
              {hoveredVariant && (
                <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 bg-white rounded-lg shadow-lg p-2 sm:p-3 border border-gray-200 text-xs sm:text-sm max-w-[200px] sm:max-w-xs z-20">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                    <span className="font-semibold">{hoveredVariant.rsId}</span>
                  </div>
                  <div className="text-xs text-gray-600 mb-1">{hoveredVariant.category}</div>
                  <div className="text-xs text-gray-500">{hoveredVariant.description}</div>
                </div>
              )}
              <svg
                width="500"
                height="500"
                viewBox="0 0 500 500"
                className="w-full h-auto max-w-[500px] mx-auto block -translate-y-12 sm:-translate-y-8"
              >
                <defs>
                  <linearGradient
                    id="strand1"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#1E40AF" />
                    <stop offset="50%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#60A5FA" />
                  </linearGradient>
                  <linearGradient
                    id="strand2"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#1E3A8A" />
                    <stop offset="50%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#3B82F6" />
                  </linearGradient>
                </defs>

                {(() => {
                  const { strand1Points, strand2Points } = generateDNAHelix();

                  return (
                    <g>
                      {/* Strand 1 */}
                      <path
                        d={`M ${strand1Points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y + 50}`).join(" ")}`}
                        fill="none"
                        stroke="url(#strand1)"
                        strokeWidth="6"
                        opacity="0.8"
                      />

                      {/* Strand 2 */}
                      <path
                        d={`M ${strand2Points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y + 50}`).join(" ")}`}
                        fill="none"
                        stroke="url(#strand2)"
                        strokeWidth="6"
                        opacity="0.8"
                      />

                      {/* Base pairs */}
                      {strand1Points.map((p1, i) => {
                        if (i % 8 !== 0) return null;
                        const p2 = strand2Points[i];
                        if (!p2) return null;

                        return (
                          <line
                            key={`base-${i}`}
                            x1={p1.x}
                            y1={p1.y + 50}
                            x2={p2.x}
                            y2={p2.y + 50}
                            stroke="#60A5FA"
                            strokeWidth="3"
                            opacity="0.6"
                          />
                        );
                      })}

                      {/* Nucleotides */}
                      {strand1Points.map((point, i) => {
                        if (i % 4 !== 0) return null;
                        const opacity = (point.z + 60) / 120;
                        return (
                          <circle
                            key={`nucleotide1-${i}`}
                            cx={point.x}
                            cy={point.y + 50}
                            r="5"
                            fill="#1E40AF"
                            opacity={opacity}
                          />
                        );
                      })}

                      {strand2Points.map((point, i) => {
                        if (i % 4 !== 0) return null;
                        const opacity = (point.z + 60) / 120;
                        return (
                          <circle
                            key={`nucleotide2-${i}`}
                            cx={point.x}
                            cy={point.y + 50}
                            r="5"
                            fill="#1E3A8A"
                            opacity={opacity}
                          />
                        );
                      })}

                      {/* Sample Genetic Variants */}
                      {sampleVariants.map((variant, i) => {
                        const pos = getVariantHelixPosition(i, sampleVariants.length);
                        const opacity = (pos.z + 70) / 140;

                        return (
                          <circle
                            key={variant.rsId}
                            cx={pos.x}
                            cy={pos.y + 50}
                            r={hoveredVariant?.rsId === variant.rsId ? "8" : "6"}
                            fill={variant.color}
                            stroke="white"
                            strokeWidth="2"
                            opacity={opacity}
                            className="cursor-pointer transition-all"
                            onClick={() => setSelectedVariant(variant)}
                            onMouseEnter={() => setHoveredVariant(variant)}
                            onMouseLeave={() => setHoveredVariant(null)}
                            style={{
                              filter: `drop-shadow(0 0 6px ${variant.color})`,
                            }}

                          />
                        );
                      })}
                    </g>
                  );
                })()}
              </svg>
            </div>


          </div>
        </div>
      </div>



      {/* Variant Details Popup */}
      {selectedVariant && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4" onClick={() => setSelectedVariant(null)}>
          <div className="bg-white rounded-2xl p-4 sm:p-6 max-w-sm sm:max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full`} style={{backgroundColor: selectedVariant.color}}></div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900">{selectedVariant.rsId}</h3>
              </div>
              <button 
                onClick={() => setSelectedVariant(null)}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 text-xs sm:text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
                <span className="text-xs sm:text-sm font-medium text-gray-700">Category</span>
                <span className="px-2 py-0.5 sm:py-1 bg-blue-600 text-white rounded-full text-xs font-medium">{selectedVariant.category}</span>
              </div>
              <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
                <span className="text-xs sm:text-sm font-medium text-gray-700">Impact</span>
                <span className="text-xs sm:text-sm font-semibold capitalize" style={{color: selectedVariant.color}}>{selectedVariant.impact}</span>
              </div>
              <div className="p-2 sm:p-3 bg-blue-50 rounded-lg">
                <p className="text-xs sm:text-sm text-blue-800">{selectedVariant.description}</p>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Footer */}
      <div ref={footerRef} className={`fixed bottom-0 left-2 right-2 sm:left-4 sm:right-auto z-50 transition-all duration-700 ease-in-out ${showFooter ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`} onMouseEnter={() => setShowFooter(true)} onMouseLeave={() => {if(!footerHoveredPage) setShowFooter(false);}}>
        <div className="bg-white/95 backdrop-blur-md border border-gray-200 rounded-t-2xl py-2 px-2 sm:px-4 shadow-lg">
          <div className="flex gap-1.5 sm:gap-2 overflow-x-auto scroll-smooth justify-start sm:justify-center">
            <Link href="/features" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap animate-pulse" onMouseEnter={(e) => {setFooterHoveredPage('features'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Features
            </Link>
            <Link href="/pricing" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('pricing'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Pricing
            </Link>
            <Link href="/howitworks" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('howitworks'); setModalPosition(e.currentTarget.offsetLeft);}}>
              How It Works
            </Link>
            <Link href="/insights" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('insights'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Insights
            </Link>
            <Link href="/dashboard" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('dashboard'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Dashboard
            </Link>
            <Link href="/science" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('science'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Science
            </Link>
            <Link href="/help" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('help'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Help
            </Link>
            <Link href="/policy" className="px-2 py-1 sm:px-3 sm:py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-all cursor-pointer text-[10px] sm:text-xs font-medium whitespace-nowrap" onMouseEnter={(e) => {setFooterHoveredPage('privacy'); setModalPosition(e.currentTarget.offsetLeft);}}>
              Privacy
            </Link>
          </div>
          <div className="border-t pt-1.5 sm:pt-2 text-center">
            <p className="text-[10px] sm:text-xs text-gray-600">
              © 2026 4DNA - Unlock your genetic potential with privacy and precision by{" "}
              <a href="https://instagram.com/abrohz" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700">@abrohz</a>
            </p>
          </div>
        </div>
      </div>
      
      {/* Footer Page Preview */}
      {footerHoveredPage && footerRef.current && (
        <>
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40"></div>
          <div className="fixed bottom-16 sm:bottom-20 left-2 right-2 sm:left-4 sm:right-auto z-[60] transition-all duration-500 ease-out" style={{width: window.innerWidth < 640 ? 'auto' : footerRef.current.offsetWidth}} onMouseEnter={() => {setFooterHoveredPage(footerHoveredPage); setShowFooter(true);}} onMouseLeave={() => {setFooterHoveredPage(null); setShowFooter(false);}}>
            <div className="bg-white rounded-t-2xl p-3 sm:p-4 w-full max-h-[60vh] sm:max-h-[70vh] overflow-y-auto shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-500">
            {footerHoveredPage === 'features' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Advanced DNA Features</h2>
                <p className="text-xs text-gray-600 mb-3">Harness cutting-edge AI technology to decode your DNA with precision.</p>
                <div className="space-y-2">
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Upload from Major Providers</h4>
                    <p className="text-xs text-gray-700">23andMe, Ancestry, and other leading DNA providers supported</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">AI-Powered Analysis</h4>
                    <p className="text-xs text-gray-700">Advanced algorithms analyze your genetic data with precision</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Interactive Dashboard</h4>
                    <p className="text-xs text-gray-700">Beautiful, intuitive interface makes complex data simple</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Secure Data Storage</h4>
                    <p className="text-xs text-gray-700">Military-grade encryption keeps your genetic data safe</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Real-time Updates</h4>
                    <p className="text-xs text-gray-700">Get instant notifications as new insights become available</p>
                  </div>
                </div>
              </div>
            )}
            {footerHoveredPage === 'pricing' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Our Pricings</h2>
                <p className="text-xs text-gray-600 mb-3">Choose the plan that fits your needs</p>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-blue-600 rounded-lg p-2">
                    <div className="text-center">
                      <div className="text-xs font-bold text-white">Basic</div>
                      <div className="text-lg font-bold text-white">$40</div>
                      <div className="text-xs text-blue-100 mb-2">/month</div>
                      <div className="space-y-1 text-xs text-left text-white">
                        <div>✓ Dashboard</div>
                        <div>✓ DNA Results</div>
                        <div>✓ Genetic Map</div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-blue-600 rounded-lg p-2">
                    <div className="text-center">
                      <div className="text-xs font-bold text-white">Premium</div>
                      <div className="text-lg font-bold text-white">$99</div>
                      <div className="text-xs text-blue-100 mb-2">/month</div>
                      <div className="space-y-1 text-xs text-left text-white">
                        <div>✓ All Basic</div>
                        <div>✓ Playground</div>
                        <div>✓ Analytics</div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-blue-600 rounded-lg p-2">
                    <div className="text-center">
                      <div className="text-xs font-bold text-white">Enterprise</div>
                      <div className="text-lg font-bold text-white">$6000</div>
                      <div className="text-xs text-blue-100 mb-2">/month</div>
                      <div className="space-y-1 text-xs text-left text-white">
                        <div>✓ All Premium</div>
                        <div>✓ Experiments</div>
                        <div>✓ Comparison</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="text-xs text-gray-700">30-day money-back guarantee • No hidden fees</p>
                </div>
              </div>
            )}
            {footerHoveredPage === 'howitworks' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">How It Works</h2>
                <p className="text-xs text-gray-600 mb-3">Simple 3-step process to unlock your genetic insights.</p>
                <div className="space-y-2">
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">1. Upload Your DNA</h4>
                    <p className="text-xs text-gray-700">Import data from 23andMe, Ancestry, or other providers</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">2. AI Analysis</h4>
                    <p className="text-xs text-gray-700">Our algorithms analyze 700,000+ genetic markers</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">3. Get Insights</h4>
                    <p className="text-xs text-gray-700">Receive personalized health and wellness recommendations</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">4. Track Progress</h4>
                    <p className="text-xs text-gray-700">Monitor changes and improvements over time</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">5. Share Results</h4>
                    <p className="text-xs text-gray-700">Export reports to share with healthcare providers</p>
                  </div>
                </div>
              </div>
            )}
            {footerHoveredPage === 'insights' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Personalized Insights</h2>
                <p className="text-xs text-gray-600 mb-3">Discover actionable health insights from your DNA.</p>
                <div className="space-y-2">
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Health & Wellness</h4>
                    <p className="text-xs text-gray-700">Nutrition, fitness, and lifestyle recommendations</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Ancestry & Traits</h4>
                    <p className="text-xs text-gray-700">Discover your genetic heritage and unique traits</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Risk Factors</h4>
                    <p className="text-xs text-gray-700">Understand genetic predispositions and take action</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Drug Response</h4>
                    <p className="text-xs text-gray-700">How your body metabolizes common medications</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Sleep Patterns</h4>
                    <p className="text-xs text-gray-700">Genetic factors affecting your sleep quality</p>
                  </div>
                </div>
              </div>
            )}
            {footerHoveredPage === 'dashboard' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">DNA Dashboard</h2>
                <p className="text-xs text-gray-600 mb-3">Your personalized genetic analysis hub.</p>
                <div className="space-y-2">
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Interactive Visualizations</h4>
                    <p className="text-xs text-gray-700">Explore your DNA with 3D helix models and variant maps</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Health Insights</h4>
                    <p className="text-xs text-gray-700">Personalized recommendations based on your genetics</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Progress Tracking</h4>
                    <p className="text-xs text-gray-700">Monitor your health journey over time</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Custom Reports</h4>
                    <p className="text-xs text-gray-700">Generate detailed PDF reports for your records</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Data Export</h4>
                    <p className="text-xs text-gray-700">Download your raw data anytime you need it</p>
                  </div>
                </div>
              </div>
            )}
            {footerHoveredPage === 'science' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Our Science</h2>
                <p className="text-xs text-gray-600 mb-3">Cutting-edge genomics research and methodology.</p>
                <div className="space-y-2">
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Peer-Reviewed Research</h4>
                    <p className="text-xs text-gray-700">Based on thousands of published genetic studies</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Machine Learning</h4>
                    <p className="text-xs text-gray-700">AI algorithms trained on diverse genetic datasets</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Continuous Updates</h4>
                    <p className="text-xs text-gray-700">Regular updates as new research emerges</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Clinical Validation</h4>
                    <p className="text-xs text-gray-700">Results validated against clinical standards</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-xs text-gray-900 mb-1">Expert Team</h4>
                    <p className="text-xs text-gray-700">Led by geneticists and bioinformatics specialists</p>
                  </div>
                </div>
              </div>
            )}
            {footerHoveredPage === 'help' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Help & Resources</h2>
                <p className="text-xs text-gray-600 mb-3">Comprehensive support for your DNA journey.</p>
                <div className="border border-gray-200 rounded-lg overflow-hidden mb-2">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="text-left p-2 font-semibold">Resource</th>
                        <th className="text-left p-2 font-semibold">Availability</th>
                        <th className="text-left p-2 font-semibold">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t">
                        <td className="p-2">Getting Started</td>
                        <td className="p-2"><span className="text-blue-600">● Online</span></td>
                        <td className="p-2">Guide</td>
                      </tr>
                      <tr className="border-t bg-gray-50">
                        <td className="p-2">FAQs</td>
                        <td className="p-2"><span className="text-blue-600">● 24/7</span></td>
                        <td className="p-2">Articles</td>
                      </tr>
                      <tr className="border-t">
                        <td className="p-2">Live Support</td>
                        <td className="p-2"><span className="text-blue-600">● 24/7</span></td>
                        <td className="p-2">Chat</td>
                      </tr>
                      <tr className="border-t bg-gray-50">
                        <td className="p-2">Video Tutorials</td>
                        <td className="p-2"><span className="text-blue-600">● Online</span></td>
                        <td className="p-2">Video</td>
                      </tr>
                      <tr className="border-t">
                        <td className="p-2">Community Forum</td>
                        <td className="p-2"><span className="text-blue-600">● Active</span></td>
                        <td className="p-2">Forum</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="bg-blue-600 rounded-lg p-2 text-center">
                  <p className="text-xs text-white">support@4-dna.com • +250-787-602-568</p>
                </div>
              </div>
            )}
            {footerHoveredPage === 'privacy' && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Privacy & Security</h2>
                <p className="text-xs text-gray-600 mb-3">Your genetic data deserves the highest protection.</p>
                <div className="mb-3">
                  <div className="text-xs font-semibold mb-2">Security Score</div>
                  <div className="space-y-1">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Encryption</span>
                        <span className="font-semibold">100%</span>
                      </div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{width: '100%'}}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Compliance</span>
                        <span className="font-semibold">100%</span>
                      </div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{width: '100%'}}></div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Data Control</span>
                        <span className="font-semibold">100%</span>
                      </div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{width: '100%'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs text-gray-700 leading-relaxed">
                    <span className="font-semibold text-blue-600">AES-256 Encryption</span> • <span className="font-semibold text-blue-600">GDPR Compliant</span> • <span className="font-semibold text-blue-600">0 Data Sharing</span> • <span className="font-semibold text-blue-600">24/7 Monitoring</span>
                  </p>
                </div>
              </div>
            )}
            </div>
          </div>
        </>
      )}
      
      {/* Page Preview Modal */}
      {showPreview && hoveredPage && (
        <div className="hidden lg:block fixed top-1/2 left-[65%] transform -translate-x-1/2 -translate-y-1/2 z-40" onMouseEnter={() => setShowPreview(true)} onMouseLeave={() => {setShowPreview(false); setHoveredPage(null);}}>
          <div className="bg-white rounded-2xl p-6 md:p-8 max-w-sm md:max-w-md min-h-[400px] md:min-h-[450px] shadow-lg border border-gray-200">
            <div className="space-y-4">
              {hoveredPage === 'features' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">Advanced DNA Features</h2>
                  <p className="text-gray-600 mb-4">Harness cutting-edge AI technology to decode your DNA with precision.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Upload from Major Providers</h4>
                      <p className="text-sm text-gray-700">23andMe, Ancestry, and other leading DNA providers supported</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">AI-Powered Analysis</h4>
                      <p className="text-sm text-gray-700">Advanced algorithms analyze your genetic data with precision</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Interactive Dashboard</h4>
                      <p className="text-sm text-gray-700">Beautiful, intuitive interface makes complex data simple</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'pricing' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">Our Pricings</h2>
                  <p className="text-gray-600 mb-4">Starting at $40 for comprehensive DNA analysis.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                      <h4 className="font-semibold text-gray-900">Basic Plan - $40</h4>
                      <p className="text-sm text-gray-700">Complete genetic analysis with health insights</p>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                      <h4 className="font-semibold text-gray-900">No Hidden Fees</h4>
                      <p className="text-sm text-gray-700">Transparent pricing with everything included upfront</p>
                    </div>
                    <div className="p-3 bg-white rounded-lg border border-gray-200">
                      <h4 className="font-semibold text-gray-900">Perfect for Your Needs</h4>
                      <p className="text-sm text-gray-700">From basic insights to comprehensive analysis packages</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'about' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">About 4DNA</h2>
                  <p className="text-gray-600 mb-4">Pioneering personalized genetics for everyone.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Our Mission</h4>
                      <p className="text-sm text-gray-700">Make genetic insights accessible for better health decisions</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Our Science</h4>
                      <p className="text-sm text-gray-700">Advanced algorithms analyzing 700,000+ genetic markers</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Our Impact</h4>
                      <p className="text-sm text-gray-700">Helping people understand their genetic potential</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'contact' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">Contact Us</h2>
                  <p className="text-gray-600 mb-4">Connect with our expert team for support and inquiries.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Customer Support</h4>
                      <p className="text-sm text-gray-700">support@4-dna.com • Available 24/7</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Staff and Team</h4>
                      <p className="text-sm text-gray-700">info@4-dna.com • + 250-787-602-568</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Partnerships</h4>
                      <p className="text-sm text-gray-700">partners@4-dna.com • Business inquiries</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'help' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">Help & Resources</h2>
                  <p className="text-gray-600 mb-4">Comprehensive support for your DNA journey with expert guidance.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Getting Started Guide</h4>
                      <p className="text-sm text-gray-700">Upload DNA data and begin your personalized analysis</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Science & Research</h4>
                      <p className="text-sm text-gray-700">Latest genomics discoveries and methodology insights</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Community Forums</h4>
                      <p className="text-sm text-gray-700">Connect with DNA enthusiasts and health optimizers</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'dashboard' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">DNA Dashboard</h2>
                  <p className="text-gray-600 mb-4">Your personalized genetic analysis hub.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Interactive Visualizations</h4>
                      <p className="text-sm text-gray-700">Explore your DNA with 3D helix models and variant maps</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Health Insights</h4>
                      <p className="text-sm text-gray-700">Personalized recommendations based on your genetics</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Progress Tracking</h4>
                      <p className="text-sm text-gray-700">Monitor your health journey over time</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'science' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">Our Science</h2>
                  <p className="text-gray-600 mb-4">Cutting-edge genomics research and methodology.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Peer-Reviewed Research</h4>
                      <p className="text-sm text-gray-700">Based on thousands of published genetic studies</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Machine Learning</h4>
                      <p className="text-sm text-gray-700">AI algorithms trained on diverse genetic datasets</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Continuous Updates</h4>
                      <p className="text-sm text-gray-700">Regular updates as new research emerges</p>
                    </div>
                  </div>
                </>
              )}
              {hoveredPage === 'privacy' && (
                <>
                  <h2 className="text-lg font-bold text-gray-900">Privacy & Security</h2>
                  <p className="text-gray-600 mb-4">Your genetic data deserves the highest protection standards.</p>
                  <div className="space-y-3">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Military-Grade Encryption</h4>
                      <p className="text-sm text-gray-700">AES-256 encryption protects your data</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">Zero Data Sharing</h4>
                      <p className="text-sm text-gray-700">We never sell your genetic information</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-semibold text-gray-900">GDPR Compliant</h4>
                      <p className="text-sm text-gray-700">Full compliance with privacy standards</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Footer Trigger */}
      <div className="fixed bottom-0 left-2 sm:left-12 w-12 sm:w-16 h-3 sm:h-4 bg-blue-600 rounded-t-lg cursor-pointer shadow-lg hover:shadow-2xl transition-shadow flex items-center justify-end pr-1" onMouseEnter={() => setShowFooter(true)}>
        <ChevronLeft className="w-3 h-3 text-white rotate-90" />
      </div>
    </div>
  );
}
