"use client";

import { useState, useRef, useEffect } from "react";

interface DNAHelix3DProps {
  width?: number;
  height?: number;
}

interface IdentifiedVariant {
  position: number;
  text: string;
  fullText: string;
  line1: string; // First line of text
  line2: string; // Second line of text
}

export function DNAHelix3D({ width = 400, height = 300 }: DNAHelix3DProps) {
  const [rotation, setRotation] = useState(0);
  const [identifiedVariants, setIdentifiedVariants] = useState<IdentifiedVariant[]>([]);
  const animationRef = useRef<number>();

  const variants = [
    { 
      position: 0.20, 
      fullText: "rs1815739 variant detected Associated with enhanced muscle fiber composition and athletic performance",
      line1: "rs1815739 variant detected",
      line2: "Associated with enhanced muscle fiber composition and athletic performance"
    },
    { 
      position: 0.40, 
      fullText: "rs4680 polymorphism found Affects dopamine metabolism and cognitive function in prefrontal cortex",
      line1: "rs4680 polymorphism found",
      line2: "Affects dopamine metabolism and cognitive function in prefrontal cortex"
    },
    { 
      position: 0.60, 
      fullText: "rs429358 gene variant present Major genetic risk factor for late onset Alzheimers disease",
      line1: "rs429358 gene variant present",
      line2: "Major genetic risk factor for late onset Alzheimers disease"
    },
    { 
      position: 0.80, 
      fullText: "rs6265 variant identified Influences neuroplasticity memory formation and enhanced learning capacity",
      line1: "rs6265 variant identified",
      line2: "Influences neuroplasticity memory formation and enhanced learning capacity"
    },
  ];

  useEffect(() => {
    const animate = () => {
      setRotation(prev => prev + 0.5);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Typing animation effect
  useEffect(() => {
    let variantIndex = 0;
    let charIndex = 0;
    let currentText = "";

    const typeNextChar = () => {
      if (variantIndex >= variants.length) {
        // Reset after all variants shown
        setTimeout(() => {
          setIdentifiedVariants([]);
          variantIndex = 0;
          charIndex = 0;
          currentText = "";
          typeNextChar();
        }, 2000);
        return;
      }

      const currentVariant = variants[variantIndex];
      
      if (charIndex === 0) {
        // Start new variant
        currentText = "";
      }

      if (charIndex < currentVariant.fullText.length) {
        currentText += currentVariant.fullText[charIndex];
        
        setIdentifiedVariants(prev => {
          const newVariants = [...prev];
          const existingIndex = newVariants.findIndex(v => v.position === currentVariant.position);
          
          if (existingIndex >= 0) {
            newVariants[existingIndex] = {
              position: currentVariant.position,
              fullText: currentVariant.fullText,
              line1: currentVariant.line1,
              line2: currentVariant.line2,
              text: currentText
            };
          } else {
            newVariants.push({
              position: currentVariant.position,
              fullText: currentVariant.fullText,
              line1: currentVariant.line1,
              line2: currentVariant.line2,
              text: currentText
            });
          }
          
          return newVariants;
        });

        charIndex++;
        setTimeout(typeNextChar, 6); // Typing speed - 10x faster (was 60, now 6)
      } else {
        // Move to next variant
        charIndex = 0;
        variantIndex++;
        setTimeout(typeNextChar, 120); // Pause between variants - 10x faster (was 1200, now 120)
      }
    };

    typeNextChar();
  }, []);

  const helixTurns = 3;
  const helixRadius = 40;
  const helixHeight = 250;
  const centerX = width / 2;
  const centerY = height / 2;
  const totalPoints = 150;

  const strand1Points = [];
  const strand2Points = [];
  const basePairs = [];

  for (let i = 0; i <= totalPoints; i++) {
    const progress = i / totalPoints;
    const angle1 = (progress * helixTurns * 360 + rotation) * (Math.PI / 180);
    const angle2 = (progress * helixTurns * 360 + rotation + 180) * (Math.PI / 180);

    const y = (progress - 0.5) * helixHeight;

    const x1 = centerX + Math.cos(angle1) * helixRadius;
    const y1 = centerY + y;
    const z1 = Math.sin(angle1) * helixRadius;

    const x2 = centerX + Math.cos(angle2) * helixRadius;
    const y2 = centerY + y;
    const z2 = Math.sin(angle2) * helixRadius;

    strand1Points.push({ x: x1, y: y1, z: z1 });
    strand2Points.push({ x: x2, y: y2, z: z2 });

    if (i % 8 === 0) {
      basePairs.push({ x1, y1, x2, y2, z1, z2 });
    }
  }

  // Calculate label position - fixed on right side
  const getLabelPosition = (progress: number) => {
    const y = (progress - 0.5) * helixHeight;
    return {
      x: centerX + helixRadius + 80, // Fixed position on the right
      y: centerY + y
    };
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full"
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id="strand1-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2A2218" />
          <stop offset="50%" stopColor="#2A2218" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#2A2218" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="strand2-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3A3A3A" />
          <stop offset="50%" stopColor="#3A3A3A" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#3A3A3A" stopOpacity="0.6" />
        </linearGradient>
        <filter id="text-shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.1"/>
        </filter>
      </defs>

      <g>
        {/* Base pairs */}
        {basePairs.map(({ x1, y1, x2, y2, z1, z2 }, i) => {
          const opacity = Math.min(
            (z1 + helixRadius) / (2 * helixRadius),
            (z2 + helixRadius) / (2 * helixRadius)
          );
          return (
            <line
              key={`base-${i}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#4A4A4A"
              strokeWidth="1.5"
              opacity={Math.max(0.3, opacity)}
            />
          );
        })}

        {/* Strand 1 */}
        <path
          d={`M ${strand1Points
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
            .join(" ")}`}
          fill="none"
          stroke="url(#strand1-gradient)"
          strokeWidth="4"
          opacity="0.9"
        />

        {/* Strand 2 */}
        <path
          d={`M ${strand2Points
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
            .join(" ")}`}
          fill="none"
          stroke="url(#strand2-gradient)"
          strokeWidth="4"
          opacity="0.9"
        />

        {/* Nucleotides */}
        {[...strand1Points, ...strand2Points].map((point, i) => {
          if (i % 6 !== 0) return null;
          const opacity = (point.z + helixRadius) / (2 * helixRadius);
          return (
            <circle
              key={`nucleotide-${i}`}
              cx={point.x}
              cy={point.y}
              r="3"
              fill={i < strand1Points.length ? "#2A2218" : "#3A3A3A"}
              opacity={Math.max(0.4, opacity)}
            />
          );
        })}
      </g>

      {/* Identified variants with typing effect - fixed on right side */}
      <g style={{ isolation: 'isolate' }}>
        {identifiedVariants.map((variant, index) => {
        const pos = getLabelPosition(variant.position);
        const pointX = centerX + Math.cos((variant.position * helixTurns * 360 + rotation) * (Math.PI / 180)) * helixRadius;
        const pointY = centerY + (variant.position - 0.5) * helixHeight;

        // Split text to fit in available width (wrap to second line when needed)
        const maxWidth = 350; // Maximum width before wrapping
        const words = variant.text.split(' ');
        let line1Text = '';
        let line2Text = '';
        let currentLine = '';
        
        words.forEach((word, i) => {
          const testLine = currentLine + (currentLine ? ' ' : '') + word;
          // Approximate character width calculation
          if (testLine.length * 6.5 < maxWidth && !line2Text) {
            line1Text = testLine;
            currentLine = testLine;
          } else {
            line2Text += (line2Text ? ' ' : '') + word;
          }
        });
        
        // Get only the typed portion
        const typedLine1 = variant.text.substring(0, Math.min(variant.text.length, line1Text.length));
        const typedLine2 = variant.text.length > line1Text.length 
          ? variant.text.substring(line1Text.length).trim()
          : "";

        return (
          <g key={index} style={{ zIndex: 1000 }}>
            {/* Line from DNA strand to text label - light gray dotted */}
            <line
              x1={pointX}
              y1={pointY}
              x2={pos.x - 10}
              y2={pos.y}
              stroke="#CCCCCC"
              strokeWidth="2"
              opacity="0.7"
              strokeDasharray="2,4"
              strokeLinecap="round"
            />
            
            {/* First line - wraps naturally */}
            <text
              x={pos.x + 5}
              y={pos.y - 5}
              fill="#1A1A1A"
              fontSize="13"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="400"
              opacity="1"
              style={{ pointerEvents: 'none' }}
            >
              {typedLine1}
              {!typedLine2 && variant.text.length < variant.fullText.length && (
                <tspan className="cursor-blink">_</tspan>
              )}
            </text>

            {/* Second line - continuation when text wraps */}
            {typedLine2 && (
              <text
                x={pos.x + 5}
                y={pos.y + 12}
                fill="#1A1A1A"
                fontSize="13"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontWeight="400"
                opacity="1"
                style={{ pointerEvents: 'none' }}
              >
                {typedLine2}
                {variant.text.length < variant.fullText.length && (
                  <tspan className="cursor-blink">_</tspan>
                )}
              </text>
            )}
          </g>
        );
      })}
      </g>

      <style>{`
        .cursor-blink {
          animation: blink 1s step-end infinite;
        }
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
      `}</style>
    </svg>
  );
}
