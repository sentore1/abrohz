"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Play, Pause, RotateCcw, ZoomIn, ZoomOut, Palette, Dna, MapPin, Zap, TrendingUp, Shield } from "lucide-react";
import { Button } from "./ui/button";
import { Slider } from "./ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface DNACanvasProps {
  width?: number;
  height?: number;
  className?: string;
  variants?: Array<{
    rsId: string;
    genotype: string;
    category: string;
    impact: "high" | "medium" | "low";
    insight: string;
  }>;
}

export default function DNACanvas({ width = 800, height = 600, className = "", variants = [] }: DNACanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [helixTurns, setHelixTurns] = useState(3);
  const [helixRadius, setHelixRadius] = useState(80);
  const [colorScheme, setColorScheme] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [hoveredVariant, setHoveredVariant] = useState<any>(null);
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterImpact, setFilterImpact] = useState("all");
  const [dnaType, setDnaType] = useState("classic");
  
  const animationRef = useRef<number>();

  const dnaTypes = [
    { value: "classic", name: "Classic Helix", description: "Traditional double helix structure" },
    { value: "compact", name: "Compact DNA", description: "Tightly wound chromatin structure" },
    { value: "relaxed", name: "Relaxed DNA", description: "Loosely wound open structure" },
    { value: "supercoiled", name: "Supercoiled", description: "Highly twisted DNA structure" },
    { value: "linear", name: "Linear DNA", description: "Straight linear chromosome" },
  ];

  const colorSchemes = [
    { strand1: "#1E40AF", strand2: "#1E3A8A", bases: "#60A5FA", name: "Ocean Blue" },
    { strand1: "#059669", strand2: "#047857", bases: "#34D399", name: "Forest Green" },
    { strand1: "#DC2626", strand2: "#B91C1C", bases: "#F87171", name: "Ruby Red" },
    { strand1: "#7C3AED", strand2: "#6D28D9", bases: "#A78BFA", name: "Royal Purple" },
  ];

  // Sample variants if none provided
  const sampleVariants = [
    { rsId: "rs1815739", genotype: "CC", category: "Fitness", impact: "high" as const, insight: "Associated with muscle fiber composition and athletic performance." },
    { rsId: "rs4680", genotype: "AG", category: "Cognitive", impact: "medium" as const, insight: "Affects dopamine metabolism in the brain." },
    { rsId: "rs1801282", genotype: "GG", category: "Metabolism", impact: "high" as const, insight: "Related to fat metabolism and insulin sensitivity." },
    { rsId: "rs7903146", genotype: "CT", category: "Health", impact: "high" as const, insight: "Strong association with type 2 diabetes risk." },
    { rsId: "rs1800497", genotype: "AA", category: "Behavior", impact: "medium" as const, insight: "Influences dopamine receptor density." },
    { rsId: "rs662799", genotype: "AC", category: "Cardiovascular", impact: "low" as const, insight: "Minor influence on cholesterol levels." },
  ];

  const displayVariants = variants.length > 0 ? variants : sampleVariants;

  const generateDNAHelix = useCallback(() => {
    const helixHeight = 400;
    const centerX = width / 2;
    const centerY = height / 2;
    const totalPoints = 200;

    const strand1Points = [];
    const strand2Points = [];
    const basePairs = [];

    for (let i = 0; i <= totalPoints; i++) {
      const progress = i / totalPoints;
      let currentTurns = helixTurns;
      let currentRadius = helixRadius;
      let ySpacing = 1;

      // Modify structure based on DNA type
      switch (dnaType) {
        case "compact":
          currentTurns = helixTurns * 1.5;
          currentRadius = helixRadius * 0.7;
          ySpacing = 0.6;
          break;
        case "relaxed":
          currentTurns = helixTurns * 0.7;
          currentRadius = helixRadius * 1.3;
          ySpacing = 1.4;
          break;
        case "supercoiled":
          currentTurns = helixTurns * 2;
          currentRadius = helixRadius * 0.8;
          break;
        case "linear":
          currentTurns = 0;
          currentRadius = helixRadius * 0.5;
          break;
      }

      const angle1 = (progress * currentTurns * 360 + rotation) * (Math.PI / 180);
      const angle2 = (progress * currentTurns * 360 + rotation + 180) * (Math.PI / 180);

      const y = (progress - 0.5) * helixHeight * ySpacing;

      const x1 = centerX + Math.cos(angle1) * currentRadius + panX;
      const y1 = centerY + y + panY;
      const z1 = Math.sin(angle1) * currentRadius;

      const x2 = centerX + Math.cos(angle2) * currentRadius + panX;
      const y2 = centerY + y + panY;
      const z2 = Math.sin(angle2) * currentRadius;

      strand1Points.push({ x: x1, y: y1, z: z1 });
      strand2Points.push({ x: x2, y: y2, z: z2 });

      if (i % 8 === 0) {
        basePairs.push({ x1, y1, x2, y2, z1, z2 });
      }
    }

    return { strand1Points, strand2Points, basePairs };
  }, [width, height, rotation, helixTurns, helixRadius, panX, panY, dnaType]);

  const getVariantHelixPosition = (variantIndex: number, totalVariants: number) => {
    if (totalVariants <= 1) return { x: width / 2, y: height / 2, z: 0 };
    
    const progress = variantIndex / (totalVariants - 1);
    let currentTurns = helixTurns;
    let currentRadius = helixRadius;
    let ySpacing = 1;

    // Apply same DNA type modifications as main helix
    switch (dnaType) {
      case "compact":
        currentTurns = helixTurns * 1.65;
        currentRadius = helixRadius * 0.6;
        ySpacing = 0.5;
        break;
      case "relaxed":
        currentTurns = helixTurns * 0.8;
        currentRadius = helixRadius * 1.4;
        ySpacing = 1.6;
        break;
      case "supercoiled":
        currentTurns = helixTurns * 2.2;
        currentRadius = helixRadius * 0.75;
        break;
      case "linear":
        currentTurns = 0;
        currentRadius = 0;
        ySpacing = 2;
        break;
    }

    const angle = (progress * currentTurns * 360 + rotation) * (Math.PI / 180);
    const y = (progress - 0.5) * 400 * ySpacing;
    
    // Linear DNA positioning
    if (dnaType === "linear") {
      return {
        x: width / 2 + (variantIndex % 2 === 0 ? -10 : 10) + panX,
        y: height / 2 + y + panY,
        z: 0,
      };
    }
    
    return {
      x: width / 2 + Math.cos(angle) * (currentRadius + 15) + panX,
      y: height / 2 + y + panY,
      z: Math.sin(angle) * (currentRadius + 15),
    };
  };

  const getVariantColor = (variant: any) => {
    switch (variant.impact) {
      case "high": return "#DC2626";
      case "medium": return "#D97706";
      case "low": return "#059669";
      default: return "#3B82F6";
    }
  };

  const filteredVariants = displayVariants.filter(variant => {
    const categoryMatch = filterCategory === "all" || variant.category === filterCategory;
    const impactMatch = filterImpact === "all" || variant.impact === filterImpact;
    return categoryMatch && impactMatch;
  });

  const categories = ["all", ...Array.from(new Set(displayVariants.map(v => v.category)))];
  const impacts = ["all", "high", "medium", "low"];



  useEffect(() => {
    if (!isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    const animate = () => {
      setRotation(prev => prev + animationSpeed);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating, animationSpeed]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - lastMousePos.x;
    const deltaY = e.clientY - lastMousePos.y;
    setPanX(prev => prev + deltaX / zoom);
    setPanY(prev => prev + deltaY / zoom);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(prev => Math.max(0.1, Math.min(3, prev * zoomFactor)));
  };

  const resetView = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* Controls */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex gap-2">
            <Button
              variant={isAnimating ? "default" : "outline"}
              size="sm"
              onClick={() => setIsAnimating(!isAnimating)}
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={resetView}>
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setZoom(prev => Math.min(3, prev * 1.2))}>
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setZoom(prev => Math.max(0.1, prev * 0.8))}>
              <ZoomOut className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm">Speed:</span>
            <Slider value={[animationSpeed]} onValueChange={([value]) => setAnimationSpeed(value)} max={5} min={0.1} step={0.1} className="w-20" />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm">Turns:</span>
            <Slider value={[helixTurns]} onValueChange={([value]) => setHelixTurns(value)} max={6} min={1} step={0.5} className="w-20" />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm">Radius:</span>
            <Slider value={[helixRadius]} onValueChange={([value]) => setHelixRadius(value)} max={120} min={40} step={5} className="w-20" />
          </div>

          <Select value={dnaType} onValueChange={setDnaType}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dnaTypes.map(type => (
                <SelectItem key={type.value} value={type.value}>
                  {type.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" onClick={() => setColorScheme(prev => (prev + 1) % colorSchemes.length)}>
            <Palette className="w-4 h-4" />
            {colorSchemes[colorScheme].name}
          </Button>
        </div>
      </Card>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <Dna className="w-4 h-4" />
            <span className="text-sm font-medium">Variants: {filteredVariants.length}</span>
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>
                  {cat === "all" ? "All Categories" : cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterImpact} onValueChange={setFilterImpact}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {impacts.map(impact => (
                <SelectItem key={impact} value={impact}>
                  {impact === "all" ? "All Impact" : impact.charAt(0).toUpperCase() + impact.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* DNA Visualization */}
      <Card className="p-2 sm:p-4">
        <div className="relative overflow-hidden rounded-lg border bg-white">
          <svg
            ref={svgRef}
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="cursor-move w-full h-auto"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            style={{ transform: `scale(${zoom})` }}
          >
            <defs>
              <linearGradient id="strand1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={colorSchemes[colorScheme].strand1} />
                <stop offset="50%" stopColor={colorSchemes[colorScheme].strand1} stopOpacity="0.8" />
                <stop offset="100%" stopColor={colorSchemes[colorScheme].strand1} stopOpacity="0.6" />
              </linearGradient>
              <linearGradient id="strand2" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={colorSchemes[colorScheme].strand2} />
                <stop offset="50%" stopColor={colorSchemes[colorScheme].strand2} stopOpacity="0.8" />
                <stop offset="100%" stopColor={colorSchemes[colorScheme].strand2} stopOpacity="0.6" />
              </linearGradient>
            </defs>

            {(() => {
              const { strand1Points, strand2Points, basePairs } = generateDNAHelix();
              return (
                <g>
                  {/* Base pairs */}
                  {basePairs.map(({ x1, y1, x2, y2, z1, z2 }, i) => {
                    const opacity = Math.min((z1 + helixRadius) / (2 * helixRadius), (z2 + helixRadius) / (2 * helixRadius));
                    return (
                      <line
                        key={`base-${i}`}
                        x1={x1} y1={y1} x2={x2} y2={y2}
                        stroke={colorSchemes[colorScheme].bases}
                        strokeWidth="2"
                        opacity={Math.max(0.3, opacity)}
                      />
                    );
                  })}

                  {/* Strand 1 */}
                  <path
                    d={`M ${strand1Points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")}`}
                    fill="none" stroke="url(#strand1)" strokeWidth="6" opacity="0.9"
                  />

                  {/* Strand 2 */}
                  <path
                    d={`M ${strand2Points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")}`}
                    fill="none" stroke="url(#strand2)" strokeWidth="6" opacity="0.9"
                  />

                  {/* Nucleotides */}
                  {[...strand1Points, ...strand2Points].map((point, i) => {
                    if (i % 6 !== 0) return null;
                    const opacity = (point.z + helixRadius) / (2 * helixRadius);
                    return (
                      <circle
                        key={`nucleotide-${i}`}
                        cx={point.x} cy={point.y} r="3"
                        fill={i < strand1Points.length ? colorSchemes[colorScheme].strand1 : colorSchemes[colorScheme].strand2}
                        opacity={Math.max(0.4, opacity)}
                      />
                    );
                  })}

                  {/* Genetic Variants */}
                  {filteredVariants.map((variant, i) => {
                    const pos = getVariantHelixPosition(i, filteredVariants.length);
                    const color = getVariantColor(variant);
                    const opacity = (pos.z + helixRadius + 20) / (2 * (helixRadius + 20));
                    return (
                      <g key={variant.rsId}>
                        <circle
                          cx={pos.x} cy={pos.y} r={hoveredVariant?.rsId === variant.rsId ? "8" : "6"}
                          fill={color} stroke="white" strokeWidth="2"
                          opacity={Math.max(0.6, opacity)}
                          className="cursor-pointer transition-all hover:r-8"
                          onClick={() => setSelectedVariant(variant)}
                          onMouseEnter={() => setHoveredVariant(variant)}
                          onMouseLeave={() => setHoveredVariant(null)}
                          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
                        />
                        <text
                          x={pos.x} y={pos.y + 15} textAnchor="middle"
                          fill={color} fontSize="8" fontWeight="bold"
                          opacity={opacity * 0.8} className="pointer-events-none"
                        >
                          {variant.genotype}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })()}
          </svg>
          
          {/* Info overlay */}
          <div className="absolute top-2 left-2 bg-black/70 text-white text-xs p-2 rounded space-y-1">
            <div>Zoom: {zoom.toFixed(1)}x</div>
            <div>Rotation: {Math.round(rotation % 360)}°</div>
            <div>Variants: {filteredVariants.length}</div>
            <div className="text-gray-300">Drag to pan • Scroll to zoom</div>
          </div>

          {/* Legend */}
          <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-sm rounded p-2 text-xs space-y-1 border">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>High Impact</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
              <span>Medium Impact</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span>Low Impact</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Variant Details */}
      {selectedVariant && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Variant Details: {selectedVariant.rsId}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Genotype:</span>
                  <Badge>{selectedVariant.genotype}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category:</span>
                  <Badge variant="outline">{selectedVariant.category}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Impact:</span>
                  <Badge variant={selectedVariant.impact === "high" ? "destructive" : selectedVariant.impact === "medium" ? "default" : "secondary"}>
                    {selectedVariant.impact === "high" && <Zap className="w-3 h-3 mr-1" />}
                    {selectedVariant.impact === "medium" && <TrendingUp className="w-3 h-3 mr-1" />}
                    {selectedVariant.impact === "low" && <Shield className="w-3 h-3 mr-1" />}
                    {selectedVariant.impact.toUpperCase()}
                  </Badge>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Genetic Insight</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {selectedVariant.insight}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hover tooltip */}
      {hoveredVariant && (
        <div className="fixed bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 border border-gray-200 text-sm max-w-xs z-50">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-2 h-2 rounded-full`} style={{ backgroundColor: getVariantColor(hoveredVariant) }}></div>
            <span className="font-semibold">{hoveredVariant.rsId}</span>
          </div>
          <div className="text-xs text-gray-600 mb-1">{hoveredVariant.category} • {hoveredVariant.genotype}</div>
          <div className="text-xs text-gray-500 line-clamp-2">{hoveredVariant.insight}</div>
        </div>
      )}
    </div>
  );
}