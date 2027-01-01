"use client";

import { useEffect, useRef, useState } from "react";

const products = [
  {
    id: "core",
    title: "4DNA Core™",
    description:
      "Advanced laboratory-grade genome sequencing and analysis. Our state-of-the-art lab facilities process your DNA sample with clinical precision, delivering comprehensive genomic insights through rigorous scientific protocols.",
    link: "/core",
    visual: "core",
    comingSoon: false,
  },
  {
    id: "ai",
    title: "AI Analysis",
    description:
      "End-to-end AI analysis of your genome. The AI engine scans, interprets, and delivers personalized health insights, so you can focus on the decisions that matter.",
    link: "/ai-analysis",
    visual: "agent",
    comingSoon: false,
  },
  {
    id: "monitors",
    title: "Biomarker Extraction",
    description:
      "Laboratory-validated genetic screening and biomarker extraction. Our certified lab technicians analyze your DNA using advanced molecular techniques to identify and track critical genetic markers with clinical accuracy.",
    link: "/biomarker-extraction",
    visual: "monitors",
    comingSoon: false,
  },
  {
    id: "ancestry",
    title: "Clinical-Grade Scientific Precision",
    description:
      "Specialized laboratory genetic analysis using advanced genomics methodologies. Our certified genomics lab performs comprehensive DNA sequencing and genetic marker identification with rigorous quality control standards.",
    link: "/clinical-precision",
    visual: "lists",
    comingSoon: false,
  },
];

function CoreVisual() {
  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden">
      <svg
        className="sf-variant-calling loop-on theme-light w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 720 460"
        fill="none"
        role="img"
        aria-labelledby="sf-variant-calling-t"
        aria-describedby="sf-variant-calling-d"
      >
        <title id="sf-variant-calling-t">Genomic Variant Calling &amp; SNP Detection Matrix</title>
        <desc id="sf-variant-calling-d">An isometric 9x5 genomic locus matrix scans nucleotide read positions across pharmacogenes (CYP2D6, CYP2C19, CYP3A4, VKORC1, SLCO1B1), progressively lighting heterozygous and homozygous variant allele calls, pulsing on a detected G-to-A transition hotspot, and flagging the callout badge SNP G&gt;A *4.</desc>

        <defs>
          <filter id="sf-variant-calling-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2.2"/>
          </filter>
        </defs>

        <style>{`
          @scope (svg.sf-variant-calling) {
            :scope {
              --_ground: #ffffff;
              --_ink: #1e293b;
              --_line: #64748b;
              --_faint: #cbd5e1;
              --_accent: #2563eb;
              --_accent-dim: #93c5fd;
              --_alert: #0284c7;
              background-color: var(--illos-ground, var(--_ground));
            }
            @media (prefers-color-scheme: dark) {
              :scope:not(.theme-light) {
                --_ground: #0b1120;
                --_ink: #e2e8f0;
                --_line: #64748b;
                --_faint: #1e293b;
                --_accent: #38bdf8;
                --_accent-dim: #1d4ed8;
                --_alert: #7dd3fc;
              }
            }
            :scope.theme-light {
              --_ground: #ffffff;
              --_ink: #1e293b;
              --_line: #64748b;
              --_faint: #cbd5e1;
              --_accent: #2563eb;
              --_accent-dim: #93c5fd;
              --_alert: #0284c7;
            }
            :scope.theme-dark {
              --_ground: #0b1120;
              --_ink: #e2e8f0;
              --_line: #64748b;
              --_faint: #1e293b;
              --_accent: #38bdf8;
              --_accent-dim: #1d4ed8;
              --_alert: #7dd3fc;
            }
            :scope.palette-teal.theme-light {
              --_accent: #1daf9c;
              --_accent-dim: #84ebdd;
              --_alert: #0f766e;
            }
            :scope.palette-teal.theme-dark {
              --_accent: #3fdec9;
              --_accent-dim: #178c7d;
              --_alert: #99f6e4;
            }
            .v-label {
              stroke: var(--illos-ink, var(--_ink));
              stroke-width: 1.1;
              stroke-linecap: round;
              stroke-linejoin: round;
              fill: none;
              vector-effect: non-scaling-stroke;
            }
            .v-sub {
              stroke: var(--illos-line, var(--_line));
              stroke-width: 1;
              stroke-linecap: round;
              stroke-linejoin: round;
              fill: none;
              vector-effect: non-scaling-stroke;
            }
            .v-base-active {
              stroke: var(--illos-accent, var(--_accent));
              stroke-width: 1.25;
              stroke-linecap: round;
              stroke-linejoin: round;
              fill: none;
              vector-effect: non-scaling-stroke;
            }
            @keyframes sf-vc_l1 {
              0%      { opacity: 1; animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              10%     { opacity: 0; }
              14%     { opacity: 0; animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              28%     { opacity: 1; }
              100%    { opacity: 1; }
            }
            .l1 { animation: sf-vc_l1 3.6s linear infinite; }
            @keyframes sf-vc_l2 {
              0%      { opacity: 1; animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              10%     { opacity: 0; }
              25%     { opacity: 0; animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              40%     { opacity: 1; }
              100%    { opacity: 1; }
            }
            .l2 { animation: sf-vc_l2 3.6s linear infinite; }
            @keyframes sf-vc_l3 {
              0%      { opacity: 1; animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              10%     { opacity: 0; }
              37%     { opacity: 0; animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              52%     { opacity: 1; }
              100%    { opacity: 1; }
            }
            .l3 { animation: sf-vc_l3 3.6s linear infinite; }
            @keyframes sf-vc_pulse {
              0%      { opacity: 0; transform: scale(1); }
              49%     { opacity: 0; transform: scale(1); animation-timing-function: step-end; }
              50%     { opacity: 1; transform: scale(1); animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              75%     { opacity: 0; transform: scale(2); }
              100%    { opacity: 0; transform: scale(2); }
            }
            .pulse {
              opacity: 0;
              transform-box: view-box;
              transform-origin: 376.89px 185px;
              animation: sf-vc_pulse 3.6s linear infinite;
            }
            @keyframes sf-vc_flag {
              0%      { opacity: 1; transform: scale(1); animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              10%     { opacity: 0; transform: scale(0.92); }
              54%     { opacity: 0; transform: scale(0.92); animation-timing-function: cubic-bezier(0.23,1,0.32,1); }
              70%     { opacity: 1; transform: scale(1); }
              100%    { opacity: 1; transform: scale(1); }
            }
            .flag {
              transform-box: view-box;
              transform-origin: 466.7px 133.15px;
              animation: sf-vc_flag 3.6s linear infinite;
            }
            :scope:not(.loop-on) * {
              animation-iteration-count: 1 !important;
              animation-fill-mode: both !important;
            }
            :scope * {
              animation-play-state: var(--illos-play, running) !important;
            }
            @media (prefers-reduced-motion: reduce) {
              :scope * { animation: none !important; }
            }
          }
        `}</style>

        <use href="#sf-variant-calling-glow-src" filter="url(#sf-variant-calling-glow)" opacity="0.8"/>

        <g id="sf-variant-calling-glow-src">
          <path d="M187.7 211.8L212.8 197.3L212.8 226.3L187.7 240.8ZM187.7 245.8L212.8 231.3L212.8 260.3L187.7 274.8ZM187.7 279.8L212.8 265.3L212.8 294.3L187.7 308.8ZM187.7 313.8L212.8 299.3L212.8 328.3L187.7 342.8ZM187.7 347.8L212.8 333.3L212.8 362.3L187.7 376.8ZM217.1 194.8L242.2 180.3L242.2 209.3L217.1 223.8ZM217.1 228.8L242.2 214.3L242.2 243.3L217.1 257.8ZM217.1 262.8L242.2 248.3L242.2 277.3L217.1 291.8ZM217.1 296.8L242.2 282.3L242.2 311.3L217.1 325.8ZM217.1 330.8L242.2 316.3L242.2 345.3L217.1 359.8ZM246.6 177.8L271.7 163.3L271.7 192.3L246.6 206.8ZM246.6 211.8L271.7 197.3L271.7 226.3L246.6 240.8ZM246.6 245.8L271.7 231.3L271.7 260.3L246.6 274.8ZM246.6 279.8L271.7 265.3L271.7 294.3L246.6 308.8ZM246.6 313.8L271.7 299.3L271.7 328.3L246.6 342.8ZM276 160.8L301.1 146.3L301.1 175.3L276 189.8ZM276 194.8L301.1 180.3L301.1 209.3L276 223.8ZM276 228.8L301.1 214.3L301.1 243.3L276 257.8ZM276 262.8L301.1 248.3L301.1 277.3L276 291.8ZM276 296.8L301.1 282.3L301.1 311.3L276 325.8ZM305.4 143.8L330.6 129.3L330.6 158.3L305.4 172.8ZM305.4 177.8L330.6 163.3L330.6 192.3L305.4 206.8ZM305.4 211.8L330.6 197.3L330.6 226.3L305.4 240.8ZM305.4 245.8L330.6 231.3L330.6 260.3L305.4 274.8ZM305.4 279.8L330.6 265.3L330.6 294.3L305.4 308.8ZM334.9 126.8L360 112.3L360 141.3L334.9 155.8ZM334.9 160.8L360 146.3L360 175.3L334.9 189.8ZM334.9 194.8L360 180.3L360 209.3L334.9 223.8ZM334.9 228.8L360 214.3L360 243.3L334.9 257.8ZM334.9 262.8L360 248.3L360 277.3L334.9 291.8ZM364.3 109.8L389.4 95.3L389.4 124.3L364.3 138.8ZM364.3 143.8L389.4 129.3L389.4 158.3L364.3 172.8ZM364.3 177.8L389.4 163.3L389.4 192.3L364.3 206.8ZM364.3 211.8L389.4 197.3L389.4 226.3L364.3 240.8ZM364.3 245.8L389.4 231.3L389.4 260.3L364.3 274.8ZM393.8 92.8L418.9 78.3L418.9 107.3L393.8 121.8ZM393.8 126.8L418.9 112.3L418.9 141.3L393.8 155.8ZM393.8 160.8L418.9 146.3L418.9 175.3L393.8 189.8ZM393.8 194.8L418.9 180.3L418.9 209.3L393.8 223.8ZM393.8 228.8L418.9 214.3L418.9 243.3L393.8 257.8ZM423.2 75.8L448.3 61.3L448.3 90.3L423.2 104.8ZM423.2 109.8L448.3 95.3L448.3 124.3L423.2 138.8ZM423.2 143.8L448.3 129.3L448.3 158.3L423.2 172.8ZM423.2 177.8L448.3 163.3L448.3 192.3L423.2 206.8ZM423.2 211.8L448.3 197.3L448.3 226.3L423.2 240.8Z" fill="none" stroke="var(--illos-faint,var(--_faint))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M178.1 206.3L457.9 44.8L457.9 231.8L178.1 393.3Z" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M178.1 231.8h-9M178.1 265.8h-9M178.1 299.8h-9M178.1 333.8h-9M178.1 367.8h-9M185.5 389v10M214.9 372v5M244.4 355v5M273.8 338v5M303.3 321v10M332.7 304v5M362.2 287v5M391.6 270v5M421.1 253v10M450.5 236v5" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M452.23 250.5L473.02 262.5L183.77 429.5L162.98 417.5L452.23 250.5" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M192.43 383.5L192.43 412.5M443.57 238.5L443.57 267.5" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M452.23 240.5L490.34 262.5L183.77 439.5L145.66 417.5L452.23 240.5" fill="none" stroke="var(--illos-faint,var(--_faint))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeDasharray="3 5"/>
        </g>

        <g aria-hidden="true">
          <path className="v-label" d="M72 48L75.5 57L79 48 M82 57L85.5 48L89 57M83.1 54.2H87.9 M92 57V48H96.5L98 49.5V51L96.5 52.5H92M95 52.5L98 57 M101.5 48H104.5M103 48V57M101.5 57H104.5 M107.5 57L111 48L114.5 57M108.6 54.2H113.4 M117.5 57V48L123.5 57V48 M126.5 48H132.5M129.5 48V57 M146.5 49.5L145 48H142L140.5 49.5V55.5L142 57H145L146.5 55.5 M149.5 57L153 48L156.5 57M150.6 54.2H155.4 M159.5 48V57H164.5 M167.5 48V57H172.5 M175.5 48H178.5M177 48V57M175.5 57H178.5 M181.5 57V48L187.5 57V48 M196.5 49.5L195 48H192L190.5 49.5V55.5L192 57H195L196.5 55.5V52.8H193.8"/>
          <path className="v-sub" d="M76.2 66.2L75.2 65.2H73.2L72.2 66.2V67.2L73.2 68.2H75.2L76.2 69.2V70.2L75.2 71.2H73.2L72.2 70.2 M78.6 71.2V65.2L82.6 71.2V65.2 M85 71.2V65.2H88L89 66.2V67.4L88 68.4H85 M97.4 65.2L94.4 71.2 M103.6 65.2H105.6M104.6 65.2V71.2M103.6 71.2H105.6 M108.2 71.2V65.2L112.2 71.2V65.2 M114.8 65.2V71.2H117.8L118.8 70.2V66.2L117.8 65.2H114.8 M124.8 65.2H121.2V71.2H124.8M121.2 68.2H123.8 M127.2 65.2V71.2H130.6"/>
          <path className="v-sub" d="M121 229.8L120 228.8H118L117 229.8V233.8L118 234.8H120L121 233.8 M123.2 228.8L125.2 231.8L127.2 228.8M125.2 231.8V234.8 M129.4 234.8V228.8H132.4L133.4 229.8V231L132.4 232H129.4 M135.8 229.8L136.8 228.8H138.8L139.8 229.8V231L135.8 234.8H139.8 M142.2 228.8V234.8H145.2L146.2 233.8V229.8L145.2 228.8H142.2 M152.6 229.8L151.6 228.8H149.6L148.6 229.8V233.8L149.6 234.8H151.6L152.6 233.8V232.2H150.6"/>
          <path className="v-sub" d="M114.5 263.8L113.5 262.8H111.5L110.5 263.8V267.8L111.5 268.8H113.5L114.5 267.8 M116.7 262.8L118.7 265.8L120.7 262.8M118.7 265.8V268.8 M122.9 268.8V262.8H125.9L126.9 263.8V265L125.9 266H122.9 M129.3 263.8L130.3 262.8H132.3L133.3 263.8V265L129.3 268.8H133.3 M139.7 263.8L138.7 262.8H136.7L135.7 263.8V267.8L136.7 268.8H138.7L139.7 267.8 M142.5 264.2L144 262.8V268.8M142.8 268.8H145.2 M151.6 265.8H148.6L147.6 264.8V263.8L148.6 262.8H150.6L151.6 263.8V267.8L150.6 268.8H148.6L147.6 267.8"/>
          <path className="v-sub" d="M121 297.8L120 296.8H118L117 297.8V301.8L118 302.8H120L121 301.8 M123.2 296.8L125.2 299.8L127.2 296.8M125.2 299.8V302.8 M129.4 302.8V296.8H132.4L133.4 297.8V299L132.4 300H129.4 M135.8 297.8L136.8 296.8H138.8L139.8 297.8V299L138.8 299.8H137.4M138.8 299.8L139.8 300.8V301.8L138.8 302.8H136.8L135.8 301.8 M142 302.8L144 296.8L146 302.8M142.6 301H145.4 M151.6 302.8V296.8L148.4 300.8H152.6"/>
          <path className="v-sub" d="M117 330.8L119 336.8L121 330.8 M123.4 330.8V336.8M127.4 330.8L123.4 334.2M124.8 333.2L127.4 336.8 M130.8 330.8H132.8L133.8 331.8V335.8L132.8 336.8H130.8L129.8 335.8V331.8Z M136.2 336.8V330.8H139.2L140.2 331.8V333L139.2 334H136.2M138.2 334L140.2 336.8 M146.6 331.8L145.6 330.8H143.6L142.6 331.8V335.8L143.6 336.8H145.6L146.6 335.8 M149.6 332.2L151.1 330.8V336.8M149.9 336.8H152.3"/>
          <path className="v-sub" d="M114.5 365.8L113.5 364.8H111.5L110.5 365.8V366.8L111.5 367.8H113.5L114.5 368.8V369.8L113.5 370.8H111.5L110.5 369.8 M116.8 364.8V370.8H120.2 M126.2 365.8L125.2 364.8H123.2L122.2 365.8V369.8L123.2 370.8H125.2L126.2 369.8 M129.6 364.8H131.6L132.6 365.8V369.8L131.6 370.8H129.6L128.6 369.8V365.8Z M135.4 366.2L136.9 364.8V370.8M135.7 370.8H138.1 M140.8 364.8V370.8H143.8L144.8 369.8V368.6L143.8 367.8H140.8M143.8 367.8L144.8 367V365.8L143.8 364.8H140.8 M148.4 366.2L149.9 364.8V370.8M148.7 370.8H151.1"/>
          <path className="v-sub" d="M183.5 411L185.5 405L187.5 411M184.1 409.2H186.9"/>
          <path className="v-sub" d="M212.9 388H216.9M214.9 388V394"/>
          <path className="v-sub" d="M246.4 371H242.8V377H246.4V374H244.6"/>
          <path className="v-sub" d="M275.8 355L274.8 354H272.8L271.8 355V359L272.8 360H274.8L275.8 359"/>
          <path className="v-sub" d="M301.3 343L303.3 337L305.3 343M301.9 341.2H304.7"/>
          <path className="v-sub" d="M330.7 320H334.7M332.7 320V326"/>
          <path className="v-base-active" d="M364.2 303H360.6V309H364.2V306H362.4"/>
          <path className="v-sub" d="M393.6 287L392.6 286H390.6L389.6 287V291L390.6 292H392.6L393.6 291"/>
          <path className="v-sub" d="M419.1 275L421.1 269L423.1 275M419.7 273.2H422.5"/>
        </g>

        <g className="l1">
          <path d="M195.5 250.3L205 244.8L205 255.8L195.5 261.3ZM195.5 284.3L205 278.8L205 289.8L195.5 295.3ZM195.5 352.3L205 346.8L205 357.8L195.5 363.3ZM224.9 267.3L234.4 261.8L234.4 272.8L224.9 278.3ZM254.3 250.3L263.9 244.8L263.9 255.8L254.3 261.3ZM254.3 318.3L263.9 312.8L263.9 323.8L254.3 329.3ZM283.8 199.3L293.3 193.8L293.3 204.8L283.8 210.3ZM283.8 233.3L293.3 227.8L293.3 238.8L283.8 244.3ZM283.8 301.3L293.3 295.8L293.3 306.8L283.8 312.3ZM313.2 216.3L322.8 210.8L322.8 221.8L313.2 227.3ZM342.7 199.3L352.2 193.8L352.2 204.8L342.7 210.3ZM342.7 267.3L352.2 261.8L352.2 272.8L342.7 278.3ZM372.1 148.3L381.7 142.8L381.7 153.8L372.1 159.3ZM372.1 182.3L381.7 176.8L381.7 187.8L372.1 193.3ZM372.1 250.3L381.7 244.8L381.7 255.8L372.1 261.3ZM401.6 165.3L411.1 159.8L411.1 170.8L401.6 176.3ZM401.6 233.3L411.1 227.8L411.1 238.8L401.6 244.3ZM431 148.3L440.5 142.8L440.5 153.8L431 159.3Z" fill="none" stroke="var(--illos-accent-dim,var(--_accent-dim))" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        </g>

        <g className="l2">
          <path d="M251.3 248.5L266.9 239.5L266.9 257.5L251.3 266.5ZM280.8 231.5L296.3 222.5L296.3 240.5L280.8 249.5ZM310.2 214.5L325.8 205.5L325.8 223.5L310.2 232.5ZM339.7 197.5L355.2 188.5L355.2 206.5L339.7 215.5ZM369.1 180.5L384.7 171.5L384.7 189.5L369.1 198.5ZM398.5 163.5L414.1 154.5L414.1 172.5L398.5 181.5ZM428 146.5L443.6 137.5L443.6 155.5L428 164.5Z" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        </g>

        <g className="l3">
          <path d="M307.2 212.8L328.8 200.3L328.8 225.3L307.2 237.8ZM336.6 195.8L358.3 183.3L358.3 208.3L336.6 220.8ZM366.1 178.8L387.7 166.3L387.7 191.3L366.1 203.8ZM395.5 161.8L417.2 149.3L417.2 174.3L395.5 186.8ZM425 144.8L446.6 132.3L446.6 157.3L425 169.8Z" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="4.5" opacity="0.22"/>
          <path d="M307.2 212.8L328.8 200.3L328.8 225.3L307.2 237.8ZM336.6 195.8L358.3 183.3L358.3 208.3L336.6 220.8ZM366.1 178.8L387.7 166.3L387.7 191.3L366.1 203.8ZM395.5 161.8L417.2 149.3L417.2 174.3L395.5 186.8ZM425 144.8L446.6 132.3L446.6 157.3L425 169.8Z" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.5"/>
        </g>

        <g className="pulse">
          <path d="M360.4 175.5L393.3 156.5L393.3 194.5L360.4 213.5Z" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.6" opacity="0.25"/>
          <path d="M360.4 175.5L393.3 156.5L393.3 194.5L360.4 213.5Z" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/>
        </g>

        <g className="flag">
          <path d="M456.4 118L466.7 112.1L466.7 154.2L456.4 160.2" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M466.7 133.1L484.7 115.1H500.7" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <rect x="502.7" y="103.15" width="128" height="20.4" fill="var(--illos-ground,var(--_ground))" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2"/>
          <rect x="506.7" y="107.15" width="9.6" height="9.6" fill="var(--illos-accent,var(--_accent))" fillOpacity="0.25" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2"/>
          <path stroke="var(--illos-ink,var(--_ink))" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" d="M528.7 108.75L527.1 107.15H523.9L522.3 108.75V110.35L523.9 111.95H527.1L528.7 113.55V115.15L527.1 116.75H523.9L522.3 115.15 M532.54 116.75V107.15L538.94 116.75V107.15 M542.78 116.75V107.15H547.58L549.18 108.75V110.35L547.58 111.95H542.78 M564.86 107.15H559.86V116.75H564.86V111.95H562.36 M568.5 108.75L573.3 111.95L568.5 115.15 M576.9 116.75L580.1 107.15L583.3 116.75M577.9 113.55H582.3 M595 108.75V115.15M592.2 110.35L597.8 113.55M597.8 110.35L592.2 113.55 M606.8 116.75V107.15L602 113.55H608.4"/>
        </g>
      </svg>
    </div>
  );
}

function AgentVisual() {
  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden">
      <svg
        className="sf-signals w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 720 460"
        fill="none"
        role="img"
        aria-labelledby="sf-signals-t"
      >
        <title id="sf-signals-t">Event broadcast</title>
        <defs>
          <filter id="sf-signals-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2.2"/>
          </filter>
        </defs>
        <style>{`@scope (svg.sf-signals) {
:scope{--_ground:#ffffff;--_ink:#2a2a2a;--_line:#7a7a7a;--_faint:#dadadc;--_accent:#2563eb;--_accent-dim:#93c5fd;--_alert:#d02533}
@media (prefers-color-scheme: dark){:scope{--_ground:#101112;--_ink:#dadadc;--_line:#8a8a8a;--_faint:#2a2a2a;--_accent:#60a5fa;--_accent-dim:#1d4ed8;--_alert:#fb3748}}
@keyframes sf-signals_bl0{0%{opacity:0}1.316%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}17.105%{opacity:1}100%{opacity:1}}
.bl0{animation:sf-signals_bl0 3.8s linear}
@keyframes sf-signals_bl1{0%{opacity:0}3.421%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}19.211%{opacity:1}100%{opacity:1}}
.bl1{animation:sf-signals_bl1 3.8s linear}
@keyframes sf-signals_bl2{0%{opacity:0}5.526%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}21.316%{opacity:1}100%{opacity:1}}
.bl2{animation:sf-signals_bl2 3.8s linear}
@keyframes sf-signals_core{0%{opacity:0;transform:scale(0.92)}9.211%{opacity:0;transform:scale(0.92);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}22.368%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
.core{transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_core 3.8s linear}
@keyframes sf-signals_pub{0%{opacity:0;transform:scale(0.6)}26.316%{opacity:1;transform:scale(0.6);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}44.737%{opacity:0;transform:scale(3.4)}100%{opacity:0;transform:scale(3.4)}}
.pub{opacity:0;transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pub 3.8s linear}
@keyframes sf-signals_tr{0%{opacity:0}51.316%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}75%{opacity:0.75}100%{opacity:0.75}}
.tr{opacity:0.75;animation:sf-signals_tr 3.8s linear}
@keyframes sf-signals_pu0{0%{opacity:0;transform:translate(0px,0px) scale(1)}25.263%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}26.842%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}53.158%{opacity:1;transform:translate(71.15px,-160.92px) scale(0.6)}100%{opacity:1;transform:translate(71.15px,-160.92px) scale(0.6)}}
.pu0{transform:translate(71.15px,-160.92px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu0 3.8s linear}
@keyframes sf-signals_rp0{0%{opacity:0;transform:translate(0px,0px) scale(1)}52.632%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}53.158%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}56.447%{opacity:0.9;transform:translate(3.43px,-7.75px) scale(1.42);animation-timing-function:linear}59.737%{opacity:0.76;transform:translate(4.99px,-11.29px) scale(1.61);animation-timing-function:linear}63.026%{opacity:0.59;transform:translate(5.5px,-12.44px) scale(1.68);animation-timing-function:linear}66.316%{opacity:0.41;transform:translate(5.65px,-12.78px) scale(1.69);animation-timing-function:linear}69.605%{opacity:0.21;transform:translate(5.69px,-12.87px) scale(1.7);animation-timing-function:linear}72.895%{opacity:0;transform:translate(5.69px,-12.87px) scale(1.7);animation-timing-function:step-end}73.158%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp0{opacity:0;transform-box:view-box;transform-origin:451.15px 71.08px;animation:sf-signals_rp0 3.8s linear}
@keyframes sf-signals_pu1{0%{opacity:0;transform:translate(0px,0px) scale(1)}27.105%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}28.684%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}55%{opacity:1;transform:translate(150.48px,95.19px) scale(0.6)}100%{opacity:1;transform:translate(150.48px,95.19px) scale(0.6)}}
.pu1{transform:translate(150.48px,95.19px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu1 3.8s linear}
@keyframes sf-signals_rp1{0%{opacity:0;transform:translate(0px,0px) scale(1)}54.474%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}55%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}58.289%{opacity:0.9;transform:translate(7.25px,4.59px) scale(1.42);animation-timing-function:linear}61.579%{opacity:0.76;transform:translate(10.56px,6.68px) scale(1.61);animation-timing-function:linear}64.868%{opacity:0.59;transform:translate(11.63px,7.36px) scale(1.68);animation-timing-function:linear}68.158%{opacity:0.41;transform:translate(11.95px,7.56px) scale(1.69);animation-timing-function:linear}71.447%{opacity:0.21;transform:translate(12.03px,7.61px) scale(1.7);animation-timing-function:linear}74.737%{opacity:0;transform:translate(12.04px,7.62px) scale(1.7);animation-timing-function:step-end}75%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp1{opacity:0;transform-box:view-box;transform-origin:530.48px 327.19px;animation:sf-signals_rp1 3.8s linear}
@keyframes sf-signals_pu2{0%{opacity:0;transform:translate(0px,0px) scale(1)}28.947%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}30.526%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}56.842%{opacity:1;transform:translate(-56.5px,-169.7px) scale(0.6)}100%{opacity:1;transform:translate(-56.5px,-169.7px) scale(0.6)}}
.pu2{transform:translate(-56.5px,-169.7px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu2 3.8s linear}
@keyframes sf-signals_rp2{0%{opacity:0;transform:translate(0px,0px) scale(1)}56.316%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}56.842%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}60.132%{opacity:0.9;transform:translate(-2.72px,-8.18px) scale(1.42);animation-timing-function:linear}63.421%{opacity:0.76;transform:translate(-3.96px,-11.9px) scale(1.61);animation-timing-function:linear}66.711%{opacity:0.59;transform:translate(-4.37px,-13.11px) scale(1.68);animation-timing-function:linear}70%{opacity:0.41;transform:translate(-4.49px,-13.48px) scale(1.69);animation-timing-function:linear}73.289%{opacity:0.21;transform:translate(-4.52px,-13.57px) scale(1.7);animation-timing-function:linear}76.579%{opacity:0;transform:translate(-4.52px,-13.58px) scale(1.7);animation-timing-function:step-end}76.842%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp2{opacity:0;transform-box:view-box;transform-origin:323.5px 62.3px;animation:sf-signals_rp2 3.8s linear}
@keyframes sf-signals_pu3{0%{opacity:0;transform:translate(0px,0px) scale(1)}30.789%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}32.368%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}58.684%{opacity:1;transform:translate(49.93px,173.92px) scale(0.6)}100%{opacity:1;transform:translate(49.93px,173.92px) scale(0.6)}}
.pu3{transform:translate(49.93px,173.92px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu3 3.8s linear}
@keyframes sf-signals_rp3{0%{opacity:0;transform:translate(0px,0px) scale(1)}58.158%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}58.684%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}61.974%{opacity:0.9;transform:translate(2.41px,8.38px) scale(1.42);animation-timing-function:linear}65.263%{opacity:0.76;transform:translate(3.5px,12.2px) scale(1.61);animation-timing-function:linear}68.553%{opacity:0.59;transform:translate(3.86px,13.44px) scale(1.68);animation-timing-function:linear}71.842%{opacity:0.41;transform:translate(3.97px,13.81px) scale(1.69);animation-timing-function:linear}75.132%{opacity:0.21;transform:translate(3.99px,13.9px) scale(1.7);animation-timing-function:linear}78.421%{opacity:0;transform:translate(3.99px,13.91px) scale(1.7);animation-timing-function:step-end}78.684%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp3{opacity:0;transform-box:view-box;transform-origin:429.93px 405.92px;animation:sf-signals_rp3 3.8s linear}
@keyframes sf-signals_pu4{0%{opacity:0;transform:translate(0px,0px) scale(1)}32.632%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}34.211%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}60.526%{opacity:1;transform:translate(-157.04px,-90.97px) scale(0.6)}100%{opacity:1;transform:translate(-157.04px,-90.97px) scale(0.6)}}
.pu4{transform:translate(-157.04px,-90.97px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu4 3.8s linear}
@keyframes sf-signals_rp4{0%{opacity:0;transform:translate(0px,0px) scale(1)}60%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}60.526%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}63.816%{opacity:0.9;transform:translate(-7.57px,-4.38px) scale(1.42);animation-timing-function:linear}67.105%{opacity:0.76;transform:translate(-11.02px,-6.38px) scale(1.61);animation-timing-function:linear}70.395%{opacity:0.59;transform:translate(-12.14px,-7.03px) scale(1.68);animation-timing-function:linear}73.684%{opacity:0.41;transform:translate(-12.47px,-7.22px) scale(1.69);animation-timing-function:linear}76.974%{opacity:0.21;transform:translate(-12.55px,-7.27px) scale(1.7);animation-timing-function:linear}80.263%{opacity:0;transform:translate(-12.56px,-7.28px) scale(1.7);animation-timing-function:step-end}80.526%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp4{opacity:0;transform-box:view-box;transform-origin:222.96px 141.03px;animation:sf-signals_rp4 3.8s linear}
@keyframes sf-signals_pu5{0%{opacity:0;transform:translate(0px,0px) scale(1)}34.474%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}36.053%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}62.368%{opacity:1;transform:translate(-77.71px,165.15px) scale(0.6)}100%{opacity:1;transform:translate(-77.71px,165.15px) scale(0.6)}}
.pu5{transform:translate(-77.71px,165.15px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu5 3.8s linear}
@keyframes sf-signals_rp5{0%{opacity:0;transform:translate(0px,0px) scale(1)}61.842%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}62.368%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}65.658%{opacity:0.9;transform:translate(-3.74px,7.96px) scale(1.42);animation-timing-function:linear}68.947%{opacity:0.76;transform:translate(-5.45px,11.59px) scale(1.61);animation-timing-function:linear}72.237%{opacity:0.59;transform:translate(-6.01px,12.76px) scale(1.68);animation-timing-function:linear}75.526%{opacity:0.41;transform:translate(-6.17px,13.12px) scale(1.69);animation-timing-function:linear}78.816%{opacity:0.21;transform:translate(-6.21px,13.2px) scale(1.7);animation-timing-function:linear}82.105%{opacity:0;transform:translate(-6.22px,13.21px) scale(1.7);animation-timing-function:step-end}82.368%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp5{opacity:0;transform-box:view-box;transform-origin:302.29px 397.15px;animation:sf-signals_rp5 3.8s linear}
@keyframes sf-signals_pu6{0%{opacity:0;transform:translate(0px,0px) scale(1)}36.316%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}37.895%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}64.211%{opacity:1;transform:translate(160.18px,-87.86px) scale(0.6)}100%{opacity:1;transform:translate(160.18px,-87.86px) scale(0.6)}}
.pu6{transform:translate(160.18px,-87.86px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu6 3.8s linear}
@keyframes sf-signals_rp6{0%{opacity:0;transform:translate(0px,0px) scale(1)}63.684%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}64.211%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}67.5%{opacity:0.9;transform:translate(7.72px,-4.23px) scale(1.42);animation-timing-function:linear}70.789%{opacity:0.76;transform:translate(11.24px,-6.16px) scale(1.61);animation-timing-function:linear}74.079%{opacity:0.59;transform:translate(12.38px,-6.79px) scale(1.68);animation-timing-function:linear}77.368%{opacity:0.41;transform:translate(12.72px,-6.98px) scale(1.69);animation-timing-function:linear}80.658%{opacity:0.21;transform:translate(12.81px,-7.02px) scale(1.7);animation-timing-function:linear}83.947%{opacity:0;transform:translate(12.81px,-7.03px) scale(1.7);animation-timing-function:step-end}84.211%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp6{opacity:0;transform-box:view-box;transform-origin:540.18px 144.14px;animation:sf-signals_rp6 3.8s linear}
@keyframes sf-signals_pu7{0%{opacity:0;transform:translate(0px,0px) scale(1)}38.158%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}39.737%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}66.053%{opacity:1;transform:translate(-182.11px,17.07px) scale(0.6)}100%{opacity:1;transform:translate(-182.11px,17.07px) scale(0.6)}}
.pu7{transform:translate(-182.11px,17.07px) scale(0.6);transform-box:view-box;transform-origin:380px 232px;animation:sf-signals_pu7 3.8s linear}
@keyframes sf-signals_rp7{0%{opacity:0;transform:translate(0px,0px) scale(1)}65.526%{opacity:0;transform:translate(0px,0px) scale(1);animation-timing-function:step-end}66.053%{opacity:1;transform:translate(0px,0px) scale(1);animation-timing-function:linear}69.342%{opacity:0.9;transform:translate(-8.77px,0.82px) scale(1.42);animation-timing-function:linear}72.632%{opacity:0.76;transform:translate(-12.78px,1.2px) scale(1.61);animation-timing-function:linear}75.921%{opacity:0.59;transform:translate(-14.07px,1.32px) scale(1.68);animation-timing-function:linear}79.211%{opacity:0.41;transform:translate(-14.46px,1.36px) scale(1.69);animation-timing-function:linear}82.5%{opacity:0.21;transform:translate(-14.56px,1.36px) scale(1.7);animation-timing-function:linear}85.789%{opacity:0;transform:translate(-14.57px,1.37px) scale(1.7);animation-timing-function:step-end}86.053%{opacity:0;transform:translate(0px,0px) scale(1)}100%{opacity:0;transform:translate(0px,0px) scale(1)}}
.rp7{opacity:0;transform-box:view-box;transform-origin:197.89px 249.07px;animation:sf-signals_rp7 3.8s linear}
@keyframes sf-signals_ro{0%{opacity:0;transform:scale(0.92)}64.737%{opacity:0;transform:scale(0.92);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}76.579%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
.ro{transform-box:fill-box;transform-origin:0% 50%;animation:sf-signals_ro 3.8s linear}
*{animation-iteration-count:1!important;animation-fill-mode:both!important;animation-play-state:var(--illos-play,running)!important}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
}`}</style>
        <use href="#sf-signals-glow-src" filter="url(#sf-signals-glow)" opacity="0.8"/>
        <g id="sf-signals-glow-src">
          <path d="M592.6 265.6L592.5 269.6L592.2 273.6L591.6 277.6L590.8 281.6L589.8 285.6L588.5 289.5L587.1 293.5L585.4 297.4L583.5 301.2L581.3 305.1L579 308.8L576.4 312.6L573.7 316.3L570.7 319.9L567.5 323.5L564.1 327L560.6 330.4L556.8 333.8L552.8 337.1L548.7 340.3L544.4 343.5L539.9 346.5L535.2 349.5L530.3 352.4L525.3 355.2L520.2 357.9L514.9 360.5L509.4 363L503.8 365.4L498.1 367.7L492.3 369.8L486.3 371.9L480.2 373.9L474 375.7L467.7 377.4L461.4 379L454.9 380.5L448.3 381.8L441.7 383.1L435 384.2L428.3 385.1L421.5 386L414.6 386.7L407.8 387.3L400.8 387.8L393.9 388.1L387 388.3L380 388.4L373 388.3L366.1 388.1L359.2 387.8L352.2 387.3L345.4 386.7L338.5 386L331.7 385.1L325 384.2L318.3 383.1L311.7 381.8L305.1 380.5L298.6 379L292.3 377.4L286 375.7L279.8 373.9L273.7 371.9L267.7 369.8L261.9 367.7L256.2 365.4L250.6 363L245.1 360.5L239.8 357.9L234.7 355.2L229.7 352.4L224.8 349.5L220.1 346.5L215.6 343.5L211.3 340.3L207.2 337.1L203.2 333.8L199.4 330.4L195.9 327L192.5 323.5L189.3 319.9L186.3 316.3L183.6 312.6L181 308.8L178.7 305.1L176.5 301.2L174.6 297.4L172.9 293.5L171.5 289.5L170.2 285.6L169.2 281.6L168.4 277.6L167.8 273.6L167.5 269.6L167.4 265.6" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.7"/>
          <path d="M167.4 265.6L167.5 261.6L167.8 257.6L168.4 253.6L169.2 249.6L170.2 245.6L171.5 241.7L172.9 237.7L174.6 233.8L176.5 230L178.7 226.1L181 222.4L183.6 218.6L186.3 214.9L189.3 211.3L192.5 207.7L195.9 204.2L199.4 200.8L203.2 197.4L207.2 194.1L211.3 190.9L215.6 187.7L220.1 184.7L224.8 181.7L229.7 178.8L234.7 176L239.8 173.3L245.1 170.7L250.6 168.2L256.2 165.8L261.9 163.5L267.7 161.4L273.7 159.3L279.8 157.3L286 155.5L292.3 153.8L298.6 152.2L305.1 150.7L311.7 149.4L318.3 148.1L325 147L331.7 146.1L338.5 145.2L345.4 144.5L352.2 143.9L359.2 143.4L366.1 143.1L373 142.9L380 142.8L387 142.9L393.9 143.1L400.8 143.4L407.8 143.9L414.6 144.5L421.5 145.2L428.3 146.1L435 147L441.7 148.1L448.3 149.4L454.9 150.7L461.4 152.2L467.7 153.8L474 155.5L480.2 157.3L486.3 159.3L492.3 161.4L498.1 163.5L503.8 165.8L509.4 168.2L514.9 170.7L520.2 173.3L525.3 176L530.3 178.8L535.2 181.7L539.9 184.7L544.4 187.7L548.7 190.9L552.8 194.1L556.8 197.4L560.6 200.8L564.1 204.2L567.5 207.7L570.7 211.3L573.7 214.9L576.4 218.6L579 222.4L581.3 226.1L583.5 230L585.4 233.8L587.1 237.7L588.5 241.7L589.8 245.6L590.8 249.6L591.6 253.6L592.2 257.6L592.5 261.6L592.6 265.6" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.3"/>
          <path d="M580.4 265.6L580.3 269.4L579.9 273.2L579.4 276.9L578.7 280.7L577.7 284.4L576.5 288.2L575.1 291.9L573.5 295.5L571.7 299.2L569.7 302.8L567.5 306.3L565.1 309.9L562.5 313.3L559.7 316.8L556.7 320.1L553.5 323.4L550.2 326.7L546.6 329.9L542.9 333L539 336L534.9 339L530.6 341.9L526.2 344.7L521.7 347.4L517 350L512.1 352.6L507.1 355L502 357.4L496.7 359.6L491.3 361.8L485.8 363.8L480.2 365.8L474.5 367.6L468.6 369.4L462.7 371L456.7 372.5L450.6 373.9L444.4 375.1L438.2 376.3L431.9 377.3L425.5 378.3L419.1 379.1L412.6 379.7L406.2 380.3L399.6 380.7L393.1 381L386.6 381.2L380 381.3L373.4 381.2L366.9 381L360.4 380.7L353.8 380.3L347.4 379.7L340.9 379.1L334.5 378.3L328.1 377.3L321.8 376.3L315.6 375.1L309.4 373.9L303.3 372.5L297.3 371L291.4 369.4L285.5 367.6L279.8 365.8L274.2 363.8L268.7 361.8L263.3 359.6L258 357.4L252.9 355L247.9 352.6L243 350L238.3 347.4L233.8 344.7L229.4 341.9L225.1 339L221 336L217.1 333L213.4 329.9L209.8 326.7L206.5 323.4L203.3 320.1L200.3 316.8L197.5 313.3L194.9 309.9L192.5 306.3L190.3 302.8L188.3 299.2L186.5 295.5L184.9 291.9L183.5 288.2L182.3 284.4L181.3 280.7L180.6 276.9L180.1 273.2L179.7 269.4L179.6 265.6" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeDasharray="2 6" opacity="0.6"/>
          <path d="M535.5 355.4L545.1 360.9M525 361.1L529.1 363.7M513.9 366.4L517.6 369.2M502.2 371.2L505.6 374.1M490 375.6L493 378.6M477.3 379.5L480 382.7M464.2 382.9L466.5 386.2M450.7 385.9L452.7 389.2M436.9 388.3L440.4 395.8M422.9 390.2L424.1 393.6M408.7 391.5L409.5 395M394.4 392.3L394.8 395.9M380 392.6L380 396.1M365.6 392.3L365.2 395.9M351.3 391.5L350.5 395M337.1 390.2L335.9 393.6M323.1 388.3L319.6 395.8M309.3 385.9L307.3 389.2M295.8 382.9L293.5 386.2M282.7 379.5L280 382.7M270 375.6L267 378.6M257.8 371.2L254.4 374.1M246.1 366.4L242.4 369.2M235 361.1L230.9 363.7M224.5 355.4L214.9 360.9M214.6 349.3L210 351.7M205.5 342.9L200.6 345.1M197.1 336.2L192 338.1M189.5 329.1L184.2 330.9M182.7 321.8L177.2 323.3M176.8 314.2L171.1 315.6M171.7 306.4L165.9 307.6M167.5 298.5L154.5 300.5M164.3 290.4L158.3 291.1M161.9 282.2L155.8 282.6M160.5 273.9L154.4 274.1M160 265.6L153.9 265.6M599.5 273.9L605.6 274.1M598.1 282.2L604.2 282.6M595.7 290.4L601.7 291.1M592.5 298.5L605.5 300.5M588.3 306.4L594.1 307.6M583.2 314.2L588.9 315.6M577.3 321.8L582.8 323.3M570.5 329.1L575.8 330.9M562.9 336.2L568 338.1M554.5 342.9L559.4 345.1M545.4 349.3L550 351.7" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.75"/>
          <path d="M160.5 257.3L154.4 257.1M161.9 249L155.8 248.6M164.3 240.8L158.3 240.1M167.5 232.7L154.5 230.7M171.7 224.8L165.9 223.6M176.8 217L171.1 215.6M182.7 209.4L177.2 207.9M189.5 202.1L184.2 200.3M197.1 195L192 193.1M205.5 188.3L200.6 186.1M214.6 181.9L210 179.5M224.5 175.8L214.9 170.3M235 170.1L230.9 167.5M246.1 164.8L242.4 162M257.8 160L254.4 157.1M270 155.6L267 152.6M282.7 151.7L280 148.5M295.8 148.3L293.5 145M309.3 145.3L307.3 142M323.1 142.9L319.6 135.4M337.1 141L335.9 137.6M351.3 139.7L350.5 136.2M365.6 138.9L365.2 135.3M380 138.6L380 135.1M394.4 138.9L394.8 135.3M408.7 139.7L409.5 136.2M422.9 141L424.1 137.6M436.9 142.9L440.4 135.4M450.7 145.3L452.7 142M464.2 148.3L466.5 145M477.3 151.7L480 148.5M490 155.6L493 152.6M502.2 160L505.6 157.1M513.9 164.8L517.6 162M525 170.1L529.1 167.5M535.5 175.8L545.1 170.3M545.4 181.9L550 179.5M554.5 188.3L559.4 186.1M562.9 195L568 193.1M570.5 202.1L575.8 200.3M577.3 209.4L582.8 207.9M583.2 217L588.9 215.6M588.3 224.8L594.1 223.6M592.5 232.7L605.5 230.7M595.7 240.8L601.7 240.1M598.1 249L604.2 248.6M599.5 257.3L605.6 257.1M600 265.6L606.1 265.6" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.3"/>
          <path d="M530.3 347.4L539 352.4L530.3 357.4L521.7 352.4L530.3 347.4" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M238.3 352.4L229.7 357.4L221 352.4L229.7 347.4L238.3 352.4" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M262.7 164.1L267.6 160.9M267.6 160.9L307.6 130M244 244.7L260.4 297.6M244 244.7L256.1 210.8M256.1 210.8L284.5 229.7M256.1 210.8L267.6 160.9M418.2 216.3L365.6 232.4M418.2 216.3L429.8 166.4M429.8 166.4L388.7 132.7M475 171.3L479.1 142.4M475 171.3L429.8 166.4M491.4 224.1L511.9 248.1M491.4 224.1L475 171.3M491.4 224.1L456.3 251.9M456.3 251.9L441.7 303.7M456.3 251.9L418.2 216.3M511.9 248.1L516 219.3M511.9 248.1L497.3 299.9M497.3 299.9L462.2 327.7M438 108.7L392.8 103.8M479.1 142.4L499.6 166.4M479.1 142.4L438 108.7M377 353.9L326.9 352.2M377 353.9L389 319.9M377 353.9L422.2 358.7M389 319.9L351 284.2M441.7 303.7L389 319.9M441.7 303.7L462.2 327.7M462.2 327.7L422.2 358.7M422.2 358.7L417.3 361.9M260.4 297.6L288.8 316.5M288.8 316.5L300.9 282.5M326.9 352.2L322 355.3M326.9 352.2L288.8 316.5M284.5 229.7L300.9 282.5M284.5 229.7L324.5 198.7M324.5 198.7L336 148.8M365.6 232.4L324.5 198.7M365.6 232.4L351 284.2M351 284.2L300.9 282.5M307.6 130L342.7 102.1M307.6 130L336 148.8M392.8 103.8L342.7 102.1M388.7 132.7L336 148.8M388.7 132.7L392.8 103.8" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.35"/>
          <path d="M266.5 160.9a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M242.9 244.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M255 210.8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M417.1 216.3a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M428.7 166.4a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M473.9 171.3a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M490.3 224.1a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M455.2 251.9a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M510.8 248.1a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M496.2 299.9a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M436.9 108.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M478 142.4a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M375.9 353.9a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M387.9 319.9a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M440.6 303.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M461.1 327.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M421.1 358.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M259.3 297.6a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M287.7 316.5a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M325.8 352.2a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M299.8 282.5a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M283.4 229.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M323.4 198.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M364.5 232.4a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M349.9 284.2a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M341.6 102.1a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M306.5 130a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M334.9 148.8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M391.7 103.8a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0M387.6 132.7a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0" fill="var(--illos-line,var(--_line))" opacity="0.4"/>
          <path d="M325.6 200.5L262.7 164.1M360.4 173.2L337.8 105.3M404.7 176.2L433.1 111.8M435.5 201.5L499.6 166.4M432.2 265L492.4 303.1M397.3 292.3L417.3 361.9M353.1 289.3L322 355.3M316.9 237.9L244 244.7" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.7"/>
          <path d="M262.7 164.1L256.5 160.4M265.5 159.3A5.5 0.9 -59.9 0 1 260 168.8A5.5 0.9 -59.9 0 1 265.5 159.3M212.2 160.2L256.5 160.4L234.2 122.2M234 122A22 3.4 -59.9 0 1 211.9 160.1A22 3.4 -59.9 0 1 234 122M232.5 124.5A19.1 3 -59.9 0 1 213.4 157.6A19.1 3 -59.9 0 1 232.5 124.5M231.2 130.5A13.2 2.1 -59.9 0 1 217.9 153.4A13.2 2.1 -59.9 0 1 231.2 130.5M227.8 136.2A6.6 1 -59.9 0 1 221.2 147.7A6.6 1 -59.9 0 1 227.8 136.2M337.8 105.3L335.6 98.5M343 103.6A5.5 1.3 -18.4 0 1 332.6 107A5.5 1.3 -18.4 0 1 343 103.6M303 69.8L335.6 98.5L344.5 56M344.4 55.3A22 5 -18.4 0 1 302.6 69.3A22 5 -18.4 0 1 344.4 55.3M341.6 56.3A19.1 4.4 -18.4 0 1 305.4 68.3A19.1 4.4 -18.4 0 1 341.6 56.3M336.6 59.8A13.2 3 -18.4 0 1 311.5 68.2A13.2 3 -18.4 0 1 336.6 59.8M330.3 61.9A6.6 1.5 -18.4 0 1 317.8 66.1A6.6 1.5 -18.4 0 1 330.3 61.9M433.1 111.8L436 105.4M438.2 114.1A5.5 1.6 23.9 0 1 428.1 109.6A5.5 1.6 23.9 0 1 438.2 114.1M430.8 63.1L436 105.4L470.5 80.9M471.3 80A22 6.3 23.9 0 1 431 62.2A22 6.3 23.9 0 1 471.3 80M468.6 78.8A19.1 5.5 23.9 0 1 433.7 63.3A19.1 5.5 23.9 0 1 468.6 78.8M462.5 78A13.2 3.8 23.9 0 1 438.3 67.3A13.2 3.8 23.9 0 1 462.5 78M456.5 75.4A6.6 1.9 23.9 0 1 444.4 70A6.6 1.9 23.9 0 1 456.5 75.4M499.6 166.4L506 162.9M502.3 171.2A5.5 0.6 61.3 0 1 497 161.6A5.5 0.6 61.3 0 1 502.3 171.2M529.5 124.9L506 162.9L550.6 163.5M550.8 163.5A22 2.3 61.3 0 1 529.6 124.8A22 2.3 61.3 0 1 550.8 163.5M549.4 160.9A19.1 2 61.3 0 1 531 127.4A19.1 2 61.3 0 1 549.4 160.9M544.9 156.6A13.2 1.4 61.3 0 1 532.2 133.4A13.2 1.4 61.3 0 1 544.9 156.6M541.8 150.8A6.6 0.7 61.3 0 1 535.4 139.2A6.6 0.7 61.3 0 1 541.8 150.8M492.4 303.1L498.4 306.9M495.3 298.4A5.5 1.4 -57.7 0 1 489.4 307.7A5.5 1.4 -57.7 0 1 495.3 298.4M541.7 308.4L498.4 306.9L518.1 345.2M542.3 308.6A22 5.4 -57.7 0 1 518.7 345.8A22 5.4 -57.7 0 1 542.3 308.6M540.7 311A19.1 4.7 -57.7 0 1 520.3 343.3A19.1 4.7 -57.7 0 1 540.7 311M536 315.1A13.2 3.3 -57.7 0 1 521.9 337.4A13.2 3.3 -57.7 0 1 536 315.1M532.5 320.7A6.6 1.6 -57.7 0 1 525.4 331.8A6.6 1.6 -57.7 0 1 532.5 320.7M417.3 361.9L419.3 368.8M422.6 360.3A5.5 1 -16 0 1 412 363.4A5.5 1 -16 0 1 422.6 360.3M451 399.6L419.3 368.8L408.8 411.6M451.1 399.8A22 3.8 -16 0 1 408.7 412A22 3.8 -16 0 1 451.1 399.8M448.3 400.6A19.1 3.3 -16 0 1 411.6 411.2A19.1 3.3 -16 0 1 448.3 400.6M442.1 400.5A13.2 2.3 -16 0 1 416.7 407.8A13.2 2.3 -16 0 1 442.1 400.5M435.8 402.4A6.6 1.1 -16 0 1 423.1 406A6.6 1.1 -16 0 1 435.8 402.4M322 355.3L318.9 361.9M327 357.7A5.5 0.6 25.2 0 1 317 353A5.5 0.6 25.2 0 1 327 357.7M322.2 406.3L318.9 361.9L282.4 387.7M322.2 406.5A22 2.5 25.2 0 1 282.3 387.8A22 2.5 25.2 0 1 322.2 406.5M319.6 405.3A19.1 2.2 25.2 0 1 285 389A19.1 2.2 25.2 0 1 319.6 405.3M315 401.1A13.2 1.5 25.2 0 1 291.1 389.9A13.2 1.5 25.2 0 1 315 401.1M309 398.3A6.6 0.8 25.2 0 1 297.1 392.7A6.6 0.8 25.2 0 1 309 398.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M256.5 160.4L219.5 151.9M256.5 160.4L213.9 157.6M256.5 160.4L213.7 153.6M256.5 160.4L218.9 142.3M256.5 160.4L226.5 130.2M256.5 160.4L232 124.5M256.5 160.4L232.2 128.5M256.5 160.4L227 139.8M335.6 98.5L309.2 69.6M335.6 98.5L305.5 67.4M335.6 98.5L312.3 62.2M335.6 98.5L325.7 57.1M335.6 98.5L337.8 55M335.6 98.5L341.6 57.2M335.6 98.5L334.7 62.4M335.6 98.5L321.3 67.5M436 105.4L440.2 62M436 105.4L453.2 66M436 105.4L464.9 72.9M436 105.4L468.7 78.7M436 105.4L462.1 80.1M436 105.4L449.1 76.2M436 105.4L437.4 69.3M436 105.4L433.7 63.4M506 162.9L536.1 133.4M506 162.9L543.3 145.6M506 162.9L548.6 157M506 162.9L549 160.9M506 162.9L544.3 154.9M506 162.9L537.1 142.7M506 162.9L531.8 131.3M506 162.9L531.3 127.4M498.4 306.9L540.4 317.8M498.4 306.9L534.3 330M498.4 306.9L525.9 340.5M498.4 306.9L520.2 343.3M498.4 306.9L520.5 336.6M498.4 306.9L526.7 324.4M498.4 306.9L535.1 313.8M498.4 306.9L540.8 311.1M419.3 368.8L447.7 401.9M419.3 368.8L439.2 406.3M419.3 368.8L425.2 410.6M419.3 368.8L414 412.1M419.3 368.8L412.2 410M419.3 368.8L420.7 405.5M419.3 368.8L434.7 401.3M419.3 368.8L445.8 399.8M318.9 361.9L318 403.4M318.9 361.9L318.5 405.5M318.9 361.9L309.5 402.7M318.9 361.9L296.3 396.6M318.9 361.9L286.6 390.9M318.9 361.9L286 388.8M318.9 361.9L295 391.6M318.9 361.9L308.3 397.7M236.7 245.4L197.5 260.1M236.7 245.4L199.3 267.8M236.7 245.4L200.4 264.6M236.7 245.4L200 252.2M236.7 245.4L198.3 238M236.7 245.4L196.4 230.3M236.7 245.4L195.4 233.6M236.7 245.4L195.8 245.9" fill="none" stroke="var(--illos-accent-dim,var(--_accent-dim))" strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.8"/>
          <path d="M244 244.7L236.7 245.4M244.5 250.2A5.5 0.5 84.6 0 1 243.5 239.3A5.5 0.5 84.6 0 1 244.5 250.2M200 271L236.7 245.4L195.9 227.1M199.9 271A22 2.1 84.6 0 1 195.8 227.1A22 2.1 84.6 0 1 199.9 271M199.7 268.1A19.1 1.8 84.6 0 1 196.1 230.1A19.1 1.8 84.6 0 1 199.7 268.1M200.9 262.1A13.2 1.2 84.6 0 1 198.5 235.7A13.2 1.2 84.6 0 1 200.9 262.1M200.3 255.5A6.6 0.6 84.6 0 1 199.1 242.3A6.6 0.6 84.6 0 1 200.3 255.5" fill="none" stroke="var(--illos-accent-dim,var(--_accent-dim))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M262.7 164.1L256.5 160.4M265.5 159.3A5.5 0.9 -59.9 0 1 260 168.8A5.5 0.9 -59.9 0 1 265.5 159.3" fill="none" stroke="var(--illos-accent-dim,var(--_accent-dim))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M262.7 164.1L297.8 136.3M248.1 215.9L268.6 239.9M248.1 215.9L262.7 164.1M248.1 215.9L244 244.7M303.7 212.1L318.3 160.3M303.7 212.1L341.8 247.7M268.6 239.9L303.7 212.1M268.6 239.9L285 292.7M285 292.7L280.9 321.6M285 292.7L330.2 297.6M341.8 247.7L394.4 231.6M330.2 297.6L371.3 331.3M330.2 297.6L341.8 247.7M503.9 253.2L475.5 234.3M516 219.3L499.6 166.4M516 219.3L503.9 253.2M492.4 303.1L452.4 334M492.4 303.1L503.9 253.2M497.3 299.9L492.4 303.1M433.1 111.8L383 110.1M433.1 111.8L471.2 147.5M433.1 111.8L438 108.7M471.2 147.5L459.1 181.5M499.6 166.4L471.2 147.5M337.8 105.3L342.7 102.1M297.8 136.3L337.8 105.3M297.8 136.3L318.3 160.3M318.3 160.3L371 144.1M371 144.1L409 179.8M383 110.1L337.8 105.3M383 110.1L371 144.1M280.9 321.6L322 355.3M322 355.3L367.2 360.2M260.4 297.6L280.9 321.6M371.3 331.3L367.2 360.2M371.3 331.3L424 315.2M452.4 334L424 315.2M452.4 334L417.3 361.9M424 315.2L435.5 265.3M417.3 361.9L367.2 360.2M394.4 231.6L409 179.8M394.4 231.6L435.5 265.3M475.5 234.3L459.1 181.5M475.5 234.3L435.5 265.3M459.1 181.5L409 179.8" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M260.9 164.1a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M246.3 215.9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M301.9 212.1a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M266.8 239.9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M283.2 292.7a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M340 247.7a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M328.4 297.6a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M502.1 253.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M514.2 219.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M490.6 303.1a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M431.3 111.8a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M469.4 147.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M497.8 166.4a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M336 105.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M296 136.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M316.5 160.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M369.2 144.1a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M381.2 110.1a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M279.1 321.6a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M320.2 355.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M369.5 331.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M365.4 360.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M450.6 334a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M422.2 315.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M415.5 361.9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M407.2 179.8a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M392.6 231.6a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M473.7 234.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M457.3 181.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M433.7 265.3a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0" fill="var(--illos-line,var(--_line))"/>
        </g>
        <g className="bl bl0">
          <path d="M400.9 215.1A7.8 7.1 34 0 1 387.9 206.3A7.8 7.1 34 0 1 400.9 215.1M367.2 210.1A7.8 7.1 -48.2 0 1 356.8 221.7A7.8 7.1 -48.2 0 1 367.2 210.1M390 232A7.8 7.8 38.4 0 1 377.7 222.3A7.8 7.8 38.4 0 1 390 232M369.8 245.6A7.8 7.6 64.4 0 1 363 231.5A7.8 7.6 64.4 0 1 369.8 245.6M401.2 238.9A7.8 7.3 -51.3 0 1 391.4 251.2A7.8 7.3 -51.3 0 1 401.2 238.9M385 257.3A7.8 7.1 6.6 0 1 369.4 255.6A7.8 7.1 6.6 0 1 385 257.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.3" opacity="0.22"/>
          <path d="M400.9 215.1A7.8 7.1 34 0 1 387.9 206.3A7.8 7.1 34 0 1 400.9 215.1M367.2 210.1A7.8 7.1 -48.2 0 1 356.8 221.7A7.8 7.1 -48.2 0 1 367.2 210.1M390 232A7.8 7.8 38.4 0 1 377.7 222.3A7.8 7.8 38.4 0 1 390 232M369.8 245.6A7.8 7.6 64.4 0 1 363 231.5A7.8 7.6 64.4 0 1 369.8 245.6M401.2 238.9A7.8 7.3 -51.3 0 1 391.4 251.2A7.8 7.3 -51.3 0 1 401.2 238.9M385 257.3A7.8 7.1 6.6 0 1 369.4 255.6A7.8 7.1 6.6 0 1 385 257.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.1"/>
        </g>
        <g className="bl bl1">
          <path d="M393.9 189.1A7.8 5.1 7.9 0 1 378.3 187A7.8 5.1 7.9 0 1 393.9 189.1M384.9 199.8A7.8 6.6 -5.3 0 1 369.3 201.3A7.8 6.6 -5.3 0 1 384.9 199.8M360 194.6A7.8 5.5 -38.7 0 1 347.8 204.4A7.8 5.5 -38.7 0 1 360 194.6M419.1 217.8A7.8 5.6 59.1 0 1 411 204.3A7.8 5.6 59.1 0 1 419.1 217.8M346.4 215.4A7.8 6.1 -75.8 0 1 342.6 230.6A7.8 6.1 -75.8 0 1 346.4 215.4M410.9 237.1A7.8 6.7 84.8 0 1 409.5 221.5A7.8 6.7 84.8 0 1 410.9 237.1M350.4 251.7A7.8 6.3 69.1 0 1 344.8 237.1A7.8 6.3 69.1 0 1 350.4 251.7M425.1 233.6A7.8 5.1 -78 0 1 421.8 248.9A7.8 5.1 -78 0 1 425.1 233.6M414.2 251.9A7.8 5.9 -48.4 0 1 403.8 263.6A7.8 5.9 -48.4 0 1 414.2 251.9M363.5 267.4A7.8 5.9 36.6 0 1 350.9 258.1A7.8 5.9 36.6 0 1 363.5 267.4M397.4 268A7.8 5.8 -14.4 0 1 382.2 272A7.8 5.8 -14.4 0 1 397.4 268M377.4 278.9A7.8 4.8 12.8 0 1 362.1 275.4A7.8 4.8 12.8 0 1 377.4 278.9" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3" opacity="0.22"/>
          <path d="M393.9 189.1A7.8 5.1 7.9 0 1 378.3 187A7.8 5.1 7.9 0 1 393.9 189.1M384.9 199.8A7.8 6.6 -5.3 0 1 369.3 201.3A7.8 6.6 -5.3 0 1 384.9 199.8M360 194.6A7.8 5.5 -38.7 0 1 347.8 204.4A7.8 5.5 -38.7 0 1 360 194.6M419.1 217.8A7.8 5.6 59.1 0 1 411 204.3A7.8 5.6 59.1 0 1 419.1 217.8M346.4 215.4A7.8 6.1 -75.8 0 1 342.6 230.6A7.8 6.1 -75.8 0 1 346.4 215.4M410.9 237.1A7.8 6.7 84.8 0 1 409.5 221.5A7.8 6.7 84.8 0 1 410.9 237.1M350.4 251.7A7.8 6.3 69.1 0 1 344.8 237.1A7.8 6.3 69.1 0 1 350.4 251.7M425.1 233.6A7.8 5.1 -78 0 1 421.8 248.9A7.8 5.1 -78 0 1 425.1 233.6M414.2 251.9A7.8 5.9 -48.4 0 1 403.8 263.6A7.8 5.9 -48.4 0 1 414.2 251.9M363.5 267.4A7.8 5.9 36.6 0 1 350.9 258.1A7.8 5.9 36.6 0 1 363.5 267.4M397.4 268A7.8 5.8 -14.4 0 1 382.2 272A7.8 5.8 -14.4 0 1 397.4 268M377.4 278.9A7.8 4.8 12.8 0 1 362.1 275.4A7.8 4.8 12.8 0 1 377.4 278.9" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1"/>
        </g>
        <g className="bl bl2">
          <path d="M372.6 182.8A7.8 4.3 -17.6 0 1 357.7 187.6A7.8 4.3 -17.6 0 1 372.6 182.8M402.2 181.6A7.8 2.9 15.6 0 1 387.1 177.4A7.8 2.9 15.6 0 1 402.2 181.6M373 174.7A7.8 1.8 -14.7 0 1 357.9 178.7A7.8 1.8 -14.7 0 1 373 174.7M413.6 197.7A7.8 4.6 35.1 0 1 400.8 188.7A7.8 4.6 35.1 0 1 413.6 197.7M397.4 175.4A7.8 0.4 9.5 0 1 382 172.8A7.8 0.4 9.5 0 1 397.4 175.4M353.3 181.4A7.8 2.1 -35.7 0 1 340.6 190.6A7.8 2.1 -35.7 0 1 353.3 181.4M421.3 192.5A7.8 2.1 38.4 0 1 409 182.7A7.8 2.1 38.4 0 1 421.3 192.5M342.2 196.9A7.8 3.9 -55.9 0 1 333.4 209.9A7.8 3.9 -55.9 0 1 342.2 196.9M431.2 210.1A7.8 2.7 58.7 0 1 423.1 196.7A7.8 2.7 58.7 0 1 431.2 210.1M334.3 195.6A7.8 1.3 -59.2 0 1 326.2 209.1A7.8 1.3 -59.2 0 1 334.3 195.6M431.5 230A7.8 3.9 79 0 1 428.5 214.6A7.8 3.9 79 0 1 431.5 230M331.4 216.7A7.8 4 -81.4 0 1 329 232.2A7.8 4 -81.4 0 1 331.4 216.7M437.4 217.3A7.8 0.1 68.1 0 1 431.6 202.8A7.8 0.1 68.1 0 1 437.4 217.3M324.1 214.6A7.8 1.3 -80.4 0 1 321.5 230.1A7.8 1.3 -80.4 0 1 324.1 214.6M438 237.6A7.8 1.5 87.8 0 1 437.4 221.9A7.8 1.5 87.8 0 1 438 237.6M334.1 253A7.8 4.2 74.4 0 1 329.9 237.9A7.8 4.2 74.4 0 1 334.1 253M434.4 242A7.8 2.8 -71.5 0 1 429.5 256.9A7.8 2.8 -71.5 0 1 434.4 242M324.7 250.9A7.8 1.4 78.9 0 1 321.7 235.5A7.8 1.4 78.9 0 1 324.7 250.9M345.5 270.4A7.8 3.9 50.7 0 1 335.5 258.3A7.8 3.9 50.7 0 1 345.5 270.4M423.8 260.7A7.8 3.7 -48.1 0 1 413.3 272.4A7.8 3.7 -48.1 0 1 423.8 260.7M436.9 248.5A7.8 0.2 -66.2 0 1 430.6 262.9A7.8 0.2 -66.2 0 1 436.9 248.5M334.8 269.3A7.8 1.2 58.1 0 1 326.6 256A7.8 1.2 58.1 0 1 334.8 269.3M407.6 276.3A7.8 3.8 -23.3 0 1 393.2 282.5A7.8 3.8 -23.3 0 1 407.6 276.3M360.1 283.4A7.8 2.9 29.3 0 1 346.4 275.7A7.8 2.9 29.3 0 1 360.1 283.4M427.2 267.1A7.8 1 -45.7 0 1 416.3 278.3A7.8 1 -45.7 0 1 427.2 267.1M389.5 286.6A7.8 2.8 -1.7 0 1 373.8 287.1A7.8 2.8 -1.7 0 1 389.5 286.6M350.6 283.4A7.8 0.4 37.4 0 1 338.1 273.9A7.8 0.4 37.4 0 1 350.6 283.4M412 281.4A7.8 1 -25.2 0 1 397.8 288.1A7.8 1 -25.2 0 1 412 281.4M375.1 290.7A7.8 0.9 12.4 0 1 359.8 287.4A7.8 0.9 12.4 0 1 375.1 290.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3" opacity="0.22"/>
          <path d="M372.6 182.8A7.8 4.3 -17.6 0 1 357.7 187.6A7.8 4.3 -17.6 0 1 372.6 182.8M402.2 181.6A7.8 2.9 15.6 0 1 387.1 177.4A7.8 2.9 15.6 0 1 402.2 181.6M373 174.7A7.8 1.8 -14.7 0 1 357.9 178.7A7.8 1.8 -14.7 0 1 373 174.7M413.6 197.7A7.8 4.6 35.1 0 1 400.8 188.7A7.8 4.6 35.1 0 1 413.6 197.7M397.4 175.4A7.8 0.4 9.5 0 1 382 172.8A7.8 0.4 9.5 0 1 397.4 175.4M353.3 181.4A7.8 2.1 -35.7 0 1 340.6 190.6A7.8 2.1 -35.7 0 1 353.3 181.4M421.3 192.5A7.8 2.1 38.4 0 1 409 182.7A7.8 2.1 38.4 0 1 421.3 192.5M342.2 196.9A7.8 3.9 -55.9 0 1 333.4 209.9A7.8 3.9 -55.9 0 1 342.2 196.9M431.2 210.1A7.8 2.7 58.7 0 1 423.1 196.7A7.8 2.7 58.7 0 1 431.2 210.1M334.3 195.6A7.8 1.3 -59.2 0 1 326.2 209.1A7.8 1.3 -59.2 0 1 334.3 195.6M431.5 230A7.8 3.9 79 0 1 428.5 214.6A7.8 3.9 79 0 1 431.5 230M331.4 216.7A7.8 4 -81.4 0 1 329 232.2A7.8 4 -81.4 0 1 331.4 216.7M437.4 217.3A7.8 0.1 68.1 0 1 431.6 202.8A7.8 0.1 68.1 0 1 437.4 217.3M324.1 214.6A7.8 1.3 -80.4 0 1 321.5 230.1A7.8 1.3 -80.4 0 1 324.1 214.6M438 237.6A7.8 1.5 87.8 0 1 437.4 221.9A7.8 1.5 87.8 0 1 438 237.6M334.1 253A7.8 4.2 74.4 0 1 329.9 237.9A7.8 4.2 74.4 0 1 334.1 253M434.4 242A7.8 2.8 -71.5 0 1 429.5 256.9A7.8 2.8 -71.5 0 1 434.4 242M324.7 250.9A7.8 1.4 78.9 0 1 321.7 235.5A7.8 1.4 78.9 0 1 324.7 250.9M345.5 270.4A7.8 3.9 50.7 0 1 335.5 258.3A7.8 3.9 50.7 0 1 345.5 270.4M423.8 260.7A7.8 3.7 -48.1 0 1 413.3 272.4A7.8 3.7 -48.1 0 1 423.8 260.7M436.9 248.5A7.8 0.2 -66.2 0 1 430.6 262.9A7.8 0.2 -66.2 0 1 436.9 248.5M334.8 269.3A7.8 1.2 58.1 0 1 326.6 256A7.8 1.2 58.1 0 1 334.8 269.3M407.6 276.3A7.8 3.8 -23.3 0 1 393.2 282.5A7.8 3.8 -23.3 0 1 407.6 276.3M360.1 283.4A7.8 2.9 29.3 0 1 346.4 275.7A7.8 2.9 29.3 0 1 360.1 283.4M427.2 267.1A7.8 1 -45.7 0 1 416.3 278.3A7.8 1 -45.7 0 1 427.2 267.1M389.5 286.6A7.8 2.8 -1.7 0 1 373.8 287.1A7.8 2.8 -1.7 0 1 389.5 286.6M350.6 283.4A7.8 0.4 37.4 0 1 338.1 273.9A7.8 0.4 37.4 0 1 350.6 283.4M412 281.4A7.8 1 -25.2 0 1 397.8 288.1A7.8 1 -25.2 0 1 412 281.4M375.1 290.7A7.8 0.9 12.4 0 1 359.8 287.4A7.8 0.9 12.4 0 1 375.1 290.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1"/>
        </g>
        <g className="core">
          <circle cx="380" cy="232" r="3.4" fill="var(--illos-accent,var(--_accent))"/>
          <circle cx="380" cy="232" r="8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.8"/>
        </g>
        <g className="pub">
          <circle cx="380" cy="232" r="14" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.3" vectorEffect="non-scaling-stroke"/>
        </g>
        <g className="tr">
          <path d="M325.6 200.5L262.7 164.1M360.4 173.2L337.8 105.3M404.7 176.2L433.1 111.8M435.5 201.5L499.6 166.4M432.2 265L492.4 303.1M397.3 292.3L417.3 361.9M353.1 289.3L322 355.3M316.9 237.9L244 244.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3" opacity="0.22"/>
          <path d="M325.6 200.5L262.7 164.1M360.4 173.2L337.8 105.3M404.7 176.2L433.1 111.8M435.5 201.5L499.6 166.4M432.2 265L492.4 303.1M397.3 292.3L417.3 361.9M353.1 289.3L322 355.3M316.9 237.9L244 244.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1"/>
        </g>
        {/* Pulses 0–7 and their ripples */}
        <g className="pu pu0"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L373.5 246.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M373.5 246.6L365.4 264.9" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp0"><path d="M471.3 80A22 6.3 23.9 0 1 431 62.2A22 6.3 23.9 0 1 471.3 80" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M471.3 80A22 6.3 23.9 0 1 431 62.2A22 6.3 23.9 0 1 471.3 80" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu1"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L366.5 223.4" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M366.5 223.4L349.6 212.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp1"><path d="M542.3 308.6A22 5.4 -57.7 0 1 518.7 345.8A22 5.4 -57.7 0 1 542.3 308.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M542.3 308.6A22 5.4 -57.7 0 1 518.7 345.8A22 5.4 -57.7 0 1 542.3 308.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu2"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L385.1 247.2" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M385.1 247.2L391.4 266.2" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp2"><path d="M344.4 55.3A22 5 -18.4 0 1 302.6 69.3A22 5 -18.4 0 1 344.4 55.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M344.4 55.3A22 5 -18.4 0 1 302.6 69.3A22 5 -18.4 0 1 344.4 55.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu3"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L375.6 216.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M375.6 216.6L370.1 197.4" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp3"><path d="M451.1 399.8A22 3.8 -16 0 1 408.7 412A22 3.8 -16 0 1 451.1 399.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M451.1 399.8A22 3.8 -16 0 1 408.7 412A22 3.8 -16 0 1 451.1 399.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu4"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L393.8 240" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M393.8 240L411.2 250" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp4"><path d="M234 122A22 3.4 -59.9 0 1 211.9 160.1A22 3.4 -59.9 0 1 234 122" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M234 122A22 3.4 -59.9 0 1 211.9 160.1A22 3.4 -59.9 0 1 234 122" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu5"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L386.8 217.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M386.8 217.5L395.3 199.4" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp5"><path d="M322.2 406.5A22 2.5 25.2 0 1 282.3 387.8A22 2.5 25.2 0 1 322.2 406.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M322.2 406.5A22 2.5 25.2 0 1 282.3 387.8A22 2.5 25.2 0 1 322.2 406.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu6"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L366 239.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M366 239.7L348.4 249.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp6"><path d="M550.8 163.5A22 2.3 61.3 0 1 529.6 124.8A22 2.3 61.3 0 1 550.8 163.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M550.8 163.5A22 2.3 61.3 0 1 529.6 124.8A22 2.3 61.3 0 1 550.8 163.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        <g className="pu pu7"><circle cx="380" cy="232" r="11" fill="var(--illos-accent,var(--_accent))" opacity="0.22"/><path d="M380 232L395.9 230.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d="M395.9 230.5L415.8 228.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.45"/><circle cx="380" cy="232" r="4.4" fill="var(--illos-accent,var(--_accent))"/></g>
        <g className="rp rp7"><path d="M199.9 271A22 2.1 84.6 0 1 195.8 227.1A22 2.1 84.6 0 1 199.9 271" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="3.9" opacity="0.22"/><path d="M199.9 271A22 2.1 84.6 0 1 195.8 227.1A22 2.1 84.6 0 1 199.9 271" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.3"/></g>
        {/* Readout label badge */}
        <g className="ro">
          <rect x="44" y="40" width="130.32" height="18.15" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2"/>
          <rect x="48" y="44" width="8.1" height="8.1" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2"/>
          <path stroke="var(--illos-ink,var(--_ink))" strokeWidth="1.1" fill="none" vectorEffect="non-scaling-stroke" d="M67.5 45.35L66.15 44L63.45 44L62.1 45.35L62.1 46.7L63.45 48.05L66.15 48.05L67.5 49.4L67.5 50.75L66.15 52.1L63.45 52.1L62.1 50.75M70.74 44L70.74 50.75L72.09 52.1L74.79 52.1L76.14 50.75L76.14 44M79.38 44L79.38 52.1L83.43 52.1L84.78 50.75L84.78 49.4L83.43 48.05L79.38 48.05M79.38 44L83.43 44L84.78 45.35L84.78 46.7L83.43 48.05M93.42 45.35L92.07 44L89.37 44L88.02 45.35L88.02 46.7L89.37 48.05L92.07 48.05L93.42 49.4L93.42 50.75L92.07 52.1L89.37 52.1L88.02 50.75M102.06 45.35L100.71 44L98.01 44L96.66 45.35L96.66 50.75L98.01 52.1L100.71 52.1L102.06 50.75M105.3 52.1L105.3 44L109.35 44L110.7 45.35L110.7 46.7L109.35 48.05L105.3 48.05M108 48.05L110.7 52.1M115.29 44L117.99 44M116.64 44L116.64 52.1M115.29 52.1L117.99 52.1M122.58 44L122.58 52.1L126.63 52.1L127.98 50.75L127.98 49.4L126.63 48.05L122.58 48.05M122.58 44L126.63 44L127.98 45.35L127.98 46.7L126.63 48.05M136.62 44L131.22 44L131.22 52.1L136.62 52.1M131.22 48.05L135.27 48.05M139.86 52.1L139.86 44L143.91 44L145.26 45.35L145.26 46.7L143.91 48.05L139.86 48.05M142.56 48.05L145.26 52.1M153.9 45.35L152.55 44L149.85 44L148.5 45.35L148.5 46.7L149.85 48.05L152.55 48.05L153.9 49.4L153.9 50.75L152.55 52.1L149.85 52.1L148.5 50.75M167.13 48.05L165.78 46.7L165.78 45.35L167.13 44L169.83 44L171.18 45.35L171.18 46.7L169.83 48.05L167.13 48.05L165.78 49.4L165.78 50.75L167.13 52.1L169.83 52.1L171.18 50.75L171.18 49.4L169.83 48.05"/>
          <path d="M72 58.2V141H204.5" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <circle cx="204.52" cy="141.03" r="1.8" fill="var(--illos-line,var(--_line))"/>
        </g>
      </svg>
    </div>
  );
}


function MonitorsVisual() {
  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden">
      <svg
        className="chem-lab-stream w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 720 460"
        fill="none"
        role="img"
        aria-labelledby="chem-lab-stream-t"
      >
        <title id="chem-lab-stream-t">Chemistry Laboratory Reactor &amp; Distillation Stream</title>
        <defs>
          <filter id="chem-lab-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2.2"/>
          </filter>
          <clipPath id="chem-vessel-window">
            <path d="M196.9 280.5L350.2 369L350.2 183L196.9 94.5Z"/>
          </clipPath>
          <clipPath id="chem-flask-window">
            <path d="M401.2 243.5L538.1 322.5L538.1 272.5L401.2 193.5Z"/>
          </clipPath>
        </defs>
        <style>{`@scope (svg.chem-lab-stream) {
:scope{--_ground:#ffffff;--_ink:#2a2a2a;--_line:#7a7a7a;--_faint:#dadadc;--_accent:#2563eb;--_accent-dim:#93c5fd;--_alert:#d02533}
@media (prefers-color-scheme: dark){:scope{--_ground:#101112;--_ink:#dadadc;--_line:#8a8a8a;--_faint:#2a2a2a;--_accent:#60a5fa;--_accent-dim:#1d4ed8;--_alert:#fb3748}}
:scope.theme-light{--_ground:#ffffff;--_ink:#2a2a2a;--_line:#7a7a7a;--_faint:#dadadc}
:scope.theme-dark{--_ground:#101112;--_ink:#dadadc;--_line:#8a8a8a;--_faint:#2a2a2a}
@keyframes chem-bubbles-rise-a{0%{transform:translate(0px,0px);opacity:0.95}82%{transform:translate(0px,-145px);opacity:0.95}92%{transform:translate(0px,-162px);opacity:0}93%{transform:translate(0px,24px);opacity:0}100%{transform:translate(0px,0px);opacity:0.95}}
.bubbles-a{animation:chem-bubbles-rise-a 3.8s cubic-bezier(0.32,0.72,0.25,1) infinite}
@keyframes chem-bubbles-rise-b{0%{transform:translate(0px,165px);opacity:0}12%{transform:translate(0px,145px);opacity:0.9}94%{transform:translate(0px,-12px);opacity:0.9}100%{transform:translate(0px,-24px);opacity:0}}
.bubbles-b{animation:chem-bubbles-rise-b 3.8s cubic-bezier(0.32,0.72,0.25,1) infinite}
@keyframes chem-meniscus-wave{0%,100%{transform:translateY(0px)}50%{transform:translateY(-4.5px)}}
.meniscus{animation:chem-meniscus-wave 2.6s ease-in-out infinite}
@keyframes chem-clamp-flash{0%,48%{opacity:0}56%{opacity:1}76%{opacity:0}100%{opacity:0}}
.flash{opacity:0;animation:chem-clamp-flash 3.8s ease-in-out infinite}
@keyframes chem-tube-flow{0%{stroke-dashoffset:28}100%{stroke-dashoffset:0}}
.tube-flow{animation:chem-tube-flow 1.4s linear infinite}
@keyframes chem-droplet-transfer{0%{transform:translate(-185px,-32px) scale(0.75);opacity:0}14%{transform:translate(-145px,-48px) scale(1);opacity:1}46%{transform:translate(-22px,12px) scale(1);opacity:1}58%{transform:translate(0px,0px) scale(1);opacity:1}88%{transform:translate(0px,0px) scale(1);opacity:0.85}100%{transform:translate(0px,0px) scale(0.95);opacity:0}}
.fly{animation:chem-droplet-transfer 3.8s cubic-bezier(0.45,0.05,0.25,1) infinite}
@keyframes chem-flask-pulse{0%,50%{opacity:0.45;transform:translateY(2px)}65%{opacity:1;transform:translateY(0px)}90%{opacity:0.7;transform:translateY(1px)}100%{opacity:0.45;transform:translateY(2px)}}
.flask-liquid{animation:chem-flask-pulse 3.8s ease-in-out infinite}
@keyframes chem-telemetry-read{0%,10%{opacity:0.35;transform:scale(0.96)}60%,86%{opacity:1;transform:scale(1)}100%{opacity:0.35;transform:scale(0.96)}}
.read{transform-box:view-box;transform-origin:435px 190px;animation:chem-telemetry-read 3.8s ease-in-out infinite}
*{animation-play-state:var(--illos-play,running)!important}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
}`}</style>

        <use href="#chem-lab-glow-src" filter="url(#chem-lab-glow)" opacity="0.75"/>

        <g id="chem-lab-glow-src">
          <path d="M196 284L360.5 379L360.5 169L196 74Z" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M200.5 281.5L356 371.5L356 172L200.5 82.5Z" fill="none" stroke="var(--illos-faint,var(--_faint))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M196 92L360.5 187" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M258 109.8V93.5L298.5 116.9V133.2" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M254 91.2L302.5 119.2" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M266 98.1V87.5L290.5 101.6V112.2" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M202.9 91L208.1 94L208.1 88L202.9 85ZM211.6 96L216.8 99L216.8 93L211.6 90ZM220.2 101L225.4 104L225.4 98L220.2 95Z" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M355.3 364L355.3 188" fill="none" stroke="var(--illos-faint,var(--_faint))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M355.3 350L355.3 254" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M204.66 313L389.99 420L351.88 442L166.56 335L204.66 313M204.66 299L389.99 406L351.88 428L166.56 321L204.66 299M204.66 313L204.66 299M389.99 420L389.99 406M351.88 442L351.88 428M166.56 335L166.56 321" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <circle cx="364" cy="427" r="2.6" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.1"/>
          <circle cx="376" cy="420" r="2.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2"/>
          <path d="M322 422L342 433.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.4" strokeLinecap="round"/>
          <path d="M245.4 344.5L245.4 312.5M311.2 382.5L311.2 350.5" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M182.1 226L192.5 232L192.5 210L182.1 204M374.4 337L364 331L364 309L374.4 315" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M177 212L182.1 215M374.4 326L379.5 329" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round"/>
          <path d="M400.4 244L538.9 324L538.9 272L400.4 192Z" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M409 207v9" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <circle cx="409" cy="204" r="3.2" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2"/>
          <path d="M528 276L534 279.5M528 290L534 293.5M528 304L534 307.5" fill="none" stroke="var(--illos-faint,var(--_faint))" strokeWidth="1.2" strokeLinecap="round"/>
          <path d="M374.4 326L384.8 332L384.8 223L400.4 232" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path className="tube-flow" d="M374.4 326L384.8 332L384.8 223L400.4 232" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 6"/>
          <g className="fly">
            <circle cx="400.4" cy="232" r="3.2" fill="var(--illos-accent,var(--_accent))"/>
            <circle cx="400.4" cy="232" r="6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" opacity="0.45"/>
          </g>
        </g>

        <g clipPath="url(#chem-vessel-window)">
          <path d="M196.9 280.5L350.2 369L350.2 252L196.9 163.5Z" fill="var(--illos-accent,var(--_accent))" opacity="0.13"/>
          <g className="meniscus">
            <path d="M196.9 163.5L350.2 252" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="5.5" strokeLinecap="round" opacity="0.24" vectorEffect="non-scaling-stroke"/>
            <path d="M196.9 163.5L350.2 252" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.9" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
            <path d="M214 181L252 203M270 213.5L332 249.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" vectorEffect="non-scaling-stroke"/>
          </g>
          <path d="M204.7 118L216.8 125M204.7 140L216.8 147M204.7 162L216.8 169M204.7 184L216.8 191M204.7 206L216.8 213M204.7 228L216.8 235M204.7 250L216.8 257M204.7 272L216.8 279" fill="none" stroke="var(--illos-faint,var(--_faint))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <path d="M262 308L286 321.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="5" strokeLinecap="round" opacity="0.25"/>
          <path d="M262 308L286 321.8" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="2" strokeLinecap="round"/>
          <g className="bubbles-a">
            <circle cx="242" cy="272" r="3.4" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5"/>
            <circle cx="268" cy="295" r="4.5" fill="var(--illos-accent,var(--_accent))" fillOpacity="0.22" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5"/>
            <circle cx="294" cy="284" r="2.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.4"/>
            <circle cx="318" cy="316" r="3.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5"/>
            <circle cx="230" cy="242" r="2.4" fill="var(--illos-accent,var(--_accent))" fillOpacity="0.35"/>
            <circle cx="282" cy="252" r="3.2" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.4"/>
            <circle cx="308" cy="264" r="2.2" fill="var(--illos-accent,var(--_accent))"/>
            <path d="M254 294V274M284 312V288M304 298V280" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.3" strokeLinecap="round" opacity="0.65"/>
          </g>
          <g className="bubbles-b">
            <circle cx="250" cy="288" r="3.8" fill="var(--illos-accent,var(--_accent))" fillOpacity="0.2" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5"/>
            <circle cx="276" cy="274" r="2.6" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.4"/>
            <circle cx="302" cy="306" r="4.1" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5"/>
            <circle cx="236" cy="260" r="2.9" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.4"/>
            <circle cx="324" cy="292" r="2.5" fill="var(--illos-accent,var(--_accent))" fillOpacity="0.4"/>
            <path d="M262 302V282M292 292V272" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.3" strokeLinecap="round" opacity="0.6"/>
          </g>
        </g>

        <g className="flash">
          <path d="M182.1 226L192.5 232L192.5 210L182.1 204M374.4 337L364 331L364 309L374.4 315" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="4.8" opacity="0.24"/>
          <path d="M182.1 226L192.5 232L192.5 210L182.1 204M374.4 337L364 331L364 309L374.4 315" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeWidth="1.6"/>
        </g>

        <g clipPath="url(#chem-flask-window)">
          <g className="flask-liquid">
            <path d="M401.2 243.5L538.1 322.5L538.1 296L401.2 217Z" fill="var(--illos-accent,var(--_accent))" opacity="0.16"/>
            <path d="M401.2 217L538.1 296" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="5" strokeLinecap="round" opacity="0.24"/>
            <path d="M401.2 217L538.1 296" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.8" strokeLinecap="round"/>
            <circle cx="448" cy="256" r="2.2" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.3"/>
            <circle cx="486" cy="278" r="2.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.3"/>
          </g>
        </g>

        <g className="read">
          <path d="M435 212V190L447 196.93" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          <g transform="translate(447, 180) skewY(30) scale(0.866025, 1)">
            <rect x="0" y="0" width="152" height="20.4" rx="2" fill="var(--illos-ground,var(--_ground))" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2" vectorEffect="non-scaling-stroke"/>
            <rect x="4" y="4.2" width="12" height="12" rx="1.5" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
            <path d="M8.5 6.5H11.5M10 6.5V8.5L7 13.5H13L10 8.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
            <path stroke="var(--illos-ink,var(--_ink))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" d="M22 5.5V14.5H25L27 12.5V7.5L25 5.5H22 M30 14.5V5.5L35 14.5V5.5 M38 14.5L40.5 5.5L43 14.5M38.8 11.8H42.2 M54.5 5.5H49.5V14.5H54.5M49.5 10H53.2 M57.5 5.5L62.5 14.5M62.5 5.5L57.5 14.5 M65.5 5.5H70.5M68 5.5V14.5 M73.5 14.5V5.5H77.2L78.5 6.8V8.7L77.2 10H73.5M76.2 10L78.5 14.5 M81.5 14.5L84 5.5L86.5 14.5M82.3 11.8H85.7 M94.5 6.8L93.2 5.5H90.8L89.5 6.8V13.2L90.8 14.5H93.2L94.5 13.2 M97.5 5.5H102.5M100 5.5V14.5 M105.5 5.5V14.5 M109.8 5.5H112.7L114 6.8V13.2L112.7 14.5H109.8L108.5 13.2V6.8Z M117 14.5V5.5L122 14.5V5.5"/>
          </g>
        </g>
      </svg>
    </div>
  );
}

function ListsVisual() {
  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden">
      <svg
        className="sh-billing-basin w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 720 460"
        fill="none"
        stroke="#2563eb"
        role="img"
        aria-labelledby="sh-billing-basin-t"
      >
        <title id="sh-billing-basin-t">DNA Sample Sequencing</title>
        <style>{`@scope (svg.sh-billing-basin) {
:scope{--_ground:#ffffff;--_ink:#1e293b;--_ramp-1:#1e3a8a;--_ramp-2:#2563eb;--_ramp-3:#60a5fa;--_ramp-4:#dbeafe;--_mark:#1d4ed8;--_spark:#0f172a}
@media (prefers-color-scheme: dark){:scope{--_ground:#0b1120;--_ink:#e2e8f0;--_ramp-1:#93c5fd;--_ramp-2:#60a5fa;--_ramp-3:#2563eb;--_ramp-4:#1e3a8a;--_mark:#60a5fa;--_spark:#ffffff}}
:scope{stroke:none;--g:var(--illos-ground,var(--_ground));--k:var(--illos-ink,var(--_ink))}
.b0,.b1,.b2,.b3{fill:none;stroke-dasharray:7 2.4}
.b0{stroke:var(--illos-ramp-1,var(--_ramp-1))}.b1{stroke:var(--illos-ramp-2,var(--_ramp-2))}.b2{stroke:var(--illos-ramp-3,var(--_ramp-3))}.b3{stroke:var(--illos-ramp-4,var(--_ramp-4));opacity:.55}
.sc{fill:none;stroke:rgb(from color-mix(in srgb,var(--illos-ramp-4,var(--_ramp-4)) 18%,var(--g)) r g b/clamp(.33,(r + g + b)/382.5,1));stroke-width:.8}
.gr{stroke:rgb(from color-mix(in srgb,var(--k) 9%,var(--g)) r g b/clamp(.67,(r + g + b)/382.5,1));stroke-width:1}
.bx,.ln,.lv{fill:none;stroke:var(--illos-mark,var(--_mark));stroke-width:1.2}
.dot{fill:var(--illos-mark,var(--_mark))}.cf{fill:var(--illos-mark,var(--_mark))}
.ct{fill:none;stroke:var(--g);stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round}
.tx{fill:none;stroke:var(--illos-mark,var(--_mark));stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}
.sp{fill:none;stroke:var(--illos-spark,var(--_spark));stroke-width:1.2;stroke-linecap:round;opacity:.85}
.bp-glyph{fill:var(--illos-ramp-1,var(--_ramp-1));font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:8.5px;font-weight:700;letter-spacing:1.6px}
@keyframes sh-bb_tot{0%{opacity:1;transform:scale(1)}50.476%{opacity:1;transform:scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}54.048%{opacity:0;transform:scale(0.92)}86.19%{opacity:0;transform:scale(0.92);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}90.476%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
.tot{opacity:1;transform:scale(1);animation:sh-bb_tot 4.2s linear infinite both;transform-box:view-box;transform-origin:555px 447.1px}
@keyframes sh-bb_atgc{0%,54%{opacity:0}60%,84%{opacity:1}90%,100%{opacity:0}}
.atgc-readout{animation:sh-bb_atgc 4.2s linear infinite both}
@keyframes sh-bb_lvl{0%{transform:translateY(0)}30%{transform:translateY(-56px)}55%{transform:translateY(-56px)}75%{transform:translateY(0)}100%{transform:translateY(0)}}
.basin-fill{transform-box:view-box;transform-origin:200px 295px;animation:sh-bb_lvl 4.2s cubic-bezier(0.32,0.72,0.25,1) infinite}
@keyframes sh-bb_drop{0%,5%{opacity:0;transform:translateY(0)}15%{opacity:1}40%{opacity:0;transform:translateY(220px)}100%{opacity:0;transform:translateY(220px)}}
.drop1{animation:sh-bb_drop 4.2s 0.15s cubic-bezier(0.55,0,1,0.45) infinite both}
.drop2{animation:sh-bb_drop 4.2s 0.45s cubic-bezier(0.55,0,1,0.45) infinite both}
.drop3{animation:sh-bb_drop 4.2s 0.75s cubic-bezier(0.55,0,1,0.45) infinite both}
*{animation-play-state:var(--illos-play,running)!important}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
}`}</style>

        {/* Grid */}
        <g className="sh-still">
          <path className="sc" d="M4 0V460M11 0V460M18 0V460M25 0V460M32 0V460M39 0V460M46 0V460M53 0V460M60 0V460M67 0V460M74 0V460M81 0V460M88 0V460M95 0V460M102 0V460M109 0V460M116 0V460M123 0V460M130 0V460M137 0V460M144 0V460M151 0V460M158 0V460M165 0V460M172 0V460M179 0V460M186 0V460M193 0V460M200 0V460M207 0V460M214 0V460M221 0V460M228 0V460M235 0V460M242 0V460M249 0V460M256 0V460M263 0V460M270 0V460M277 0V460M284 0V460M291 0V460M298 0V460M305 0V460M312 0V460M319 0V460M326 0V460M333 0V460M340 0V460M347 0V460M354 0V460M361 0V460M368 0V460M375 0V460M382 0V460M389 0V460M396 0V460M403 0V460M410 0V460M417 0V460M424 0V460M431 0V460M438 0V460M445 0V460M452 0V460M459 0V460M466 0V460M473 0V460M480 0V460M487 0V460M494 0V460M501 0V460M508 0V460M515 0V460M522 0V460M529 0V460M536 0V460M543 0V460M550 0V460M557 0V460M564 0V460M571 0V460M578 0V460M585 0V460M592 0V460M599 0V460M606 0V460M613 0V460M620 0V460M627 0V460M634 0V460M641 0V460M648 0V460M655 0V460M662 0V460M669 0V460M676 0V460M683 0V460M690 0V460M697 0V460M704 0V460M711 0V460M718 0V460"/>
          <path className="gr" d="M0 0V460M96 0V460M192 0V460M288 0V460M384 0V460M480 0V460M576 0V460M672 0V460M0 0H720M0 96H720M0 192H720M0 288H720M0 384H720"/>

          {/* Ramp bars - left basin area */}
          <path className="b0" d="M130 37.6V44.6M137 37.6V44.6M144 37.6V44.6M151 37.6V44.6M158 37.6V44.6M165 37.6V44.6M172 37.6V44.6M179 37.6V44.6M186 37.6V44.6M193 37.6V44.6M200 37.6V44.6M207 37.6V44.6M214 37.6V44.6M221 37.6V44.6M228 37.6V44.6M235 37.6V44.6M242 37.6V44.6M249 37.6V44.6M256 37.6V44.6M130 291.4V298.4M137 291.4V298.4M144 291.4V298.4M151 291.4V298.4M158 291.4V298.4M165 291.4V298.4M172 291.4V298.4M179 291.4V298.4M186 291.4V298.4M193 291.4V298.4M200 291.4V307.8M207 291.4V298.4M214 291.4V298.4M221 291.4V298.4M228 291.4V298.4M235 291.4V298.4M242 291.4V298.4M249 291.4V307.8M256 291.4V298.4M263 291.4V298.4M270 272.6V298.4M277 235V270.2M277 291.4V298.4M284 206.8V242M291 169.2V204.4M298 141V176.2M305 103.4V138.6M312 75.2V110.4" strokeWidth="3.6"/>
          <path className="b1" d="M130 300.8V307.8M137 300.8V307.8M144 300.8V307.8M151 300.8V307.8M158 300.8V307.8M165 300.8V307.8M172 300.8V307.8M179 291.4V307.8M186 300.8V307.8M193 300.8V307.8M207 300.8V307.8M214 300.8V307.8M221 300.8V307.8M228 300.8V307.8M235 300.8V307.8M242 300.8V307.8M249 291.4V307.8M256 300.8V307.8M263 300.8V307.8M270 300.8V307.8M277 300.8V307.8M284 244.4V279.6M291 206.8V242M298 178.6V213.8M305 141V176.2M312 112.8V148M319 75.2V110.4M326 75.2V82.2" strokeWidth="2.7"/>
          <path className="b2" d="M193 310.2V383M207 310.2V373.6M207 385.4V392.4M214 366.6V373.6M214 385.4V392.4M221 366.6V373.6M221 385.4V392.4M228 366.6V373.6M228 385.4V392.4M235 366.6V373.6M235 385.4V392.4M242 366.6V373.6M242 385.4V392.4M249 366.6V373.6M249 385.4V392.4M256 366.6V373.6M256 385.4V392.4M263 366.6V373.6M263 385.4V392.4M270 366.6V373.6M270 385.4V392.4M277 366.6V373.6M277 385.4V392.4M284 366.6V373.6M284 385.4V392.4M291 366.6V373.6M291 385.4V392.4M298 366.6V373.6M298 385.4V392.4M305 366.6V373.6M305 385.4V392.4M312 366.6V373.6M312 385.4V392.4M319 366.6V373.6M319 385.4V392.4M326 366.6V373.6M326 385.4V392.4M333 366.6V373.6M333 385.4V392.4M340 366.6V373.6M340 385.4V392.4M347 366.6V373.6M347 385.4V392.4M354 366.6V373.6M354 385.4V392.4M361 366.6V373.6M361 385.4V392.4M368 366.6V373.6M368 385.4V392.4M375 366.6V373.6M375 385.4V392.4M382 366.6V373.6M382 385.4V392.4M389 366.6V373.6M389 385.4V392.4M396 366.6V373.6M396 385.4V392.4M403 366.6V373.6M403 385.4V392.4M410 366.6V373.6M410 385.4V392.4M417 366.6V373.6M417 385.4V392.4M424 366.6V373.6M424 385.4V392.4M431 366.6V373.6M431 385.4V392.4" strokeWidth="1.8"/>

          {/* Right sequencer ramp bars */}
          <path className="b0" d="M487 131.6V138.6M487 178.6V185.6M487 206.8V213.8M487 235V242M487 300.8V307.8M494 131.6V138.6M494 178.6V185.6M494 206.8V213.8M494 235V242M494 300.8V307.8M508 131.6V138.6M508 178.6V185.6M508 206.8V213.8M508 300.8V307.8M557 178.6V185.6M557 206.8V213.8M557 235V242M557 300.8V307.8M564 178.6V185.6M564 206.8V213.8M564 235V242M564 300.8V307.8M571 178.6V185.6M571 206.8V213.8M571 235V242M571 300.8V307.8M578 178.6V185.6M578 206.8V213.8M578 235V242M578 300.8V307.8" strokeWidth="3.6"/>
          <path className="b1" d="M473 122.2V138.6M473 150.4V204.4M473 216.2V251.4M473 263.2V279.6M473 300.8V354.8M480 122.2V129.2M487 159.8V166.8M487 272.6V279.6M487 338.4V345.4M494 122.2V129.2M501 122.2V129.2M501 159.8V166.8M501 206.8V213.8M501 235V242M501 338.4V345.4M508 122.2V129.2M508 235V242M515 122.2V129.2M515 159.8V166.8M515 338.4V345.4M522 122.2V129.2M529 122.2V129.2M529 159.8V166.8M529 272.6V279.6M536 122.2V129.2M543 159.8V166.8M543 272.6V279.6M550 122.2V129.2M557 122.2V129.2M557 159.8V166.8M557 272.6V279.6M557 338.4V345.4M564 122.2V138.6M571 122.2V129.2M571 159.8V166.8M571 272.6V279.6M571 338.4V345.4M578 122.2V129.2M592 131.6V138.6M592 159.8V166.8M592 178.6V204.4M592 216.2V242M592 263.2V336" strokeWidth="2.7"/>

          {/* Spark points */}
          <path className="sp" d="M130 40v1.2M144 40v1.2M165 40v1.2M186 40v1.2M221 40v1.2M235 40v1.2M249 40v1.2M256 40v1.2M487 134v1.2M487 181v1.2M487 303.2v1.2M494 134v1.2M508 181v1.2M522 134v1.2M529 134v1.2M536 134v1.2M557 181v1.2M564 181v1.2M571 181v1.2"/>
        </g>

        {/* Basin walls (left side) */}
        <path className="b1" d="M67 75.2V82.2M88 75.2V110.4M95 103.4V138.6M102 141V176.2M109 169.2V204.4M116 206.8V242M123 235V270.2M123 272.6V289" strokeWidth="2.7"/>

        {/* Animated basin fill level */}
        <g className="basin-fill">
          <rect x="93" y="232" width="204" height="62" fill="var(--illos-ramp-4,var(--_ramp-4))" opacity="0.55"/>
          <rect x="93" y="232" width="204" height="3" fill="var(--illos-ramp-2,var(--_ramp-2))" opacity="0.7"/>
        </g>

        {/* Animated droplets falling into basin */}
        <g className="drop1">
          <circle cx="158" cy="62" r="4.5" fill="var(--illos-ramp-2,var(--_ramp-2))" opacity="0.9"/>
        </g>
        <g className="drop2">
          <circle cx="200" cy="62" r="4.5" fill="var(--illos-ramp-2,var(--_ramp-2))" opacity="0.9"/>
        </g>
        <g className="drop3">
          <circle cx="242" cy="62" r="4.5" fill="var(--illos-ramp-2,var(--_ramp-2))" opacity="0.9"/>
        </g>

        {/* Top header label: SAMPLE */}
        <path className="tx" d="M270.8 30.4L269.6 29.2L267.2 29.2L266 30.4L266 31.6L267.2 32.8L269.6 32.8L270.8 34L270.8 35.2L269.6 36.4L267.2 36.4L266 35.2M273.68 36.4L273.68 31.6L276.08 29.2L278.48 31.6L278.48 36.4M273.68 33.4L278.48 33.4M281.36 36.4L281.36 29.2L283.76 32.8L286.16 29.2L286.16 36.4M289.04 36.4L289.04 29.2L292.64 29.2L293.84 30.4L293.84 31.6L292.64 32.8L289.04 32.8M296.72 29.2L296.72 36.4L301.52 36.4M309.2 29.2L304.4 29.2L304.4 36.4L309.2 36.4M304.4 32.8L308 32.8"/>

        {/* Scale labels */}
        <path className="tx" d="M74.5 291.4L76.9 291.4L78.1 292.6L78.1 297.4L76.9 298.6L74.5 298.6L73.3 297.4L73.3 292.6L74.5 291.4M78.1 292.6L73.3 297.4M80.98 298.6L80.98 291.4L84.58 291.4L85.78 292.6L85.78 293.8L84.58 295L80.98 295M84.58 295L85.78 296.2L85.78 297.4L84.58 298.6L80.98 298.6M88.66 298.6L88.66 291.4L92.26 291.4L93.46 292.6L93.46 293.8L92.26 295L88.66 295"/>
        <path className="tx" d="M51.13 236.2L52.33 235L54.73 235L55.93 236.2L55.93 237.4L51.13 242.2L55.93 242.2M60.01 235L62.41 235L63.61 236.2L63.61 241L62.41 242.2L60.01 242.2L58.81 241L58.81 236.2L60.01 235M63.61 236.2L58.81 241M66.49 242.2L66.49 235L70.09 235L71.29 236.2L71.29 237.4L70.09 238.6L66.49 238.6M70.09 238.6L71.29 239.8L71.29 241L70.09 242.2L66.49 242.2M74.17 242.2L74.17 235L77.77 235L78.97 236.2L78.97 237.4L77.77 238.6L74.17 238.6"/>
        <path className="tx" d="M43.93 185.8L43.93 178.6L40.33 183.4L45.13 183.4M49.21 178.6L51.61 178.6L52.81 179.8L52.81 184.6L51.61 185.8L49.21 185.8L48.01 184.6L48.01 179.8L49.21 178.6M52.81 179.8L48.01 184.6M55.69 185.8L55.69 178.6L59.29 178.6L60.49 179.8L60.49 181L59.29 182.2L55.69 182.2M59.29 182.2L60.49 183.4L60.49 184.6L59.29 185.8L55.69 185.8M63.37 185.8L63.37 178.6L66.97 178.6L68.17 179.8L68.17 181L66.97 182.2L63.37 182.2"/>
        <path className="tx" d="M33.33 123.4L32.13 122.2L29.73 122.2L28.53 123.4L28.53 128.2L29.73 129.4L32.13 129.4L33.33 128.2L33.33 127L32.13 125.8L28.53 125.8M37.41 122.2L39.81 122.2L41.01 123.4L41.01 128.2L39.81 129.4L37.41 129.4L36.21 128.2L36.21 123.4L37.41 122.2M41.01 123.4L36.21 128.2M43.89 129.4L43.89 122.2L47.49 122.2L48.69 123.4L48.69 124.6L47.49 125.8L43.89 125.8M47.49 125.8L48.69 127L48.69 128.2L47.49 129.4L43.89 129.4M51.57 129.4L51.57 122.2L55.17 122.2L56.37 123.4L56.37 124.6L55.17 125.8L51.57 125.8"/>

        {/* Bottom timeline markers */}
        <path className="tx" d="M58.4 423L53.6 423L53.6 426.2L57.2 426.2L58.4 427.4L58.4 429L57.2 430.2L54.8 430.2L53.6 429M61.28 423L61.28 425.4M68.88 430.2L68.88 425.4L71.28 423L73.68 425.4L73.68 430.2M68.88 427.2L73.68 427.2M76.56 423L81.36 423M78.96 423L78.96 430.2M89.04 424.2L87.84 423L85.44 423L84.24 424.2L84.24 429L85.44 430.2L87.84 430.2L89.04 429L89.04 426.6L86.64 426.6M96.72 424.2L95.52 423L93.12 423L91.92 424.2L91.92 429L93.12 430.2L95.52 430.2L96.72 429"/>
        <path className="tx" d="M289 424.2L290.2 423L292.6 423L293.8 424.2L293.8 425.4L292.6 426.6L291.4 426.6M292.6 426.6L293.8 427.8L293.8 429L292.6 430.2L290.2 430.2L289 429M296.68 423L296.68 425.4M309.08 424.2L307.88 423L305.48 423L304.28 424.2L304.28 429L305.48 430.2L307.88 430.2L309.08 429L309.08 426.6L306.68 426.6M316.76 424.2L315.56 423L313.16 423L311.96 424.2L311.96 429L313.16 430.2L315.56 430.2L316.76 429M319.64 423L324.44 423M322.04 423L322.04 430.2M327.32 430.2L327.32 425.4L329.72 423L332.12 425.4L332.12 430.2M327.32 427.2L332.12 427.2"/>

        {/* Bottom-right SEQUENCER label */}
        <path className="tx" d="M424.8 440.2L423.6 439L421.2 439L420 440.2L420 441.4L421.2 442.6L423.6 442.6L424.8 443.8L424.8 445L423.6 446.2L421.2 446.2L420 445M432.48 439L427.68 439L427.68 446.2L432.48 446.2M427.68 442.6L431.28 442.6M436.56 439L438.96 439L440.16 440.2L440.16 445L438.96 446.2L436.56 446.2L435.36 445L435.36 440.2L436.56 439M438.36 444.4L440.16 446.2M443.04 439L443.04 445L444.24 446.2L446.64 446.2L447.84 445L447.84 439M455.52 439L450.72 439L450.72 446.2L455.52 446.2M450.72 442.6L454.32 442.6M458.4 446.2L458.4 439L463.2 446.2L463.2 439M470.88 440.2L469.68 439L467.28 439L466.08 440.2L466.08 445L467.28 446.2L469.68 446.2L470.88 445M478.56 439L473.76 439L473.76 446.2L478.56 446.2M473.76 442.6L477.36 442.6M481.44 446.2L481.44 439L485.04 439L486.24 440.2L486.24 441.4L485.04 442.6L481.44 442.6M483.84 442.6L486.24 446.2"/>

        {/* Right output box + SEQUENCED chip */}
        <g className="box">
          <path className="bx" pathLength="1" d="M430 84H628V432H430Z"/>
          <circle className="dot" cx="430" cy="84" r="2.2"/>
          <circle className="dot" cx="628" cy="84" r="2.2"/>
          <circle className="dot" cx="430" cy="432" r="2.2"/>
          <circle className="dot" cx="628" cy="432" r="2.2"/>
          <g className="chip">
            <rect className="cf" x="430" y="84" width="108.5" height="18.2"/>
            <path className="ct" d="M443.5 89.7L441.8 88L438.4 88L436.7 89.7L436.7 91.4L438.4 93.1L441.8 93.1L443.5 94.8L443.5 96.5L441.8 98.2L438.4 98.2L436.7 96.5M454.38 88L447.58 88L447.58 98.2L454.38 98.2M447.58 93.1L452.68 93.1M460.16 88L463.56 88L465.26 89.7L465.26 96.5L463.56 98.2L460.16 98.2L458.46 96.5L458.46 89.7L460.16 88M462.71 95.65L465.26 98.2M469.34 88L469.34 96.5L471.04 98.2L474.44 98.2L476.14 96.5L476.14 88M487.02 88L480.22 88L480.22 98.2L487.02 98.2M480.22 93.1L485.32 93.1M491.1 98.2L491.1 88L497.9 98.2L497.9 88M508.78 89.7L507.08 88L503.68 88L501.98 89.7L501.98 96.5L503.68 98.2L507.08 98.2L508.78 96.5M519.66 88L512.86 88L512.86 98.2L519.66 98.2M512.86 93.1L517.96 93.1M523.74 88L523.74 98.2L528.84 98.2L530.54 96.5L530.54 89.7L528.84 88L523.74 88"/>
          </g>
        </g>

        {/* ATGC readout lines (animated reveal) */}
        <g className="atgc-readout" aria-hidden="true">
          <text className="bp-glyph" x="486" y="185">5&apos;-A T G C</text>
          <text className="bp-glyph" x="486" y="213">T A C G-3&apos;</text>
          <text className="bp-glyph" x="486" y="241">G C T A-5&apos;</text>
          <text className="bp-glyph" x="486" y="269">C G A T-3&apos;</text>
        </g>

        {/* Animated result chip: SEQ ATGC-GCTA */}
        <g className="tot">
          <g className="chip">
            <rect className="cf" x="492" y="438" width="136" height="18.2"/>
            <path className="ct" d="M503.8 443.7L502.1 442L498.7 442L497 443.7L497 445.4L498.7 447.1L502.1 447.1L503.8 448.8L503.8 450.5L502.1 452.2L498.7 452.2L497 450.5M514.68 442L507.88 442L507.88 452.2L514.68 452.2M507.88 447.1L512.98 447.1M520.46 442L523.86 442L525.56 443.7L525.56 450.5L523.86 452.2L520.46 452.2L518.76 450.5L518.76 443.7L520.46 442M523.01 449.65L525.56 452.2M535.64 452.2L535.64 445.4L539.04 442L542.44 445.4L542.44 452.2M535.64 447.95L542.44 447.95M545.52 442L552.32 442M548.92 442L548.92 452.2M563.2 443.7L561.5 442L558.1 442L556.4 443.7L556.4 450.5L558.1 452.2L561.5 452.2L563.2 450.5L563.2 447.1L559.8 447.1M574.08 443.7L572.38 442L568.98 442L567.28 443.7L567.28 450.5L568.98 452.2L572.38 452.2L574.08 450.5M593.38 443.7L591.68 442L588.28 442L586.58 443.7L586.58 450.5L588.28 452.2L591.68 452.2L593.38 450.5L593.38 447.1L589.98 447.1M604.26 443.7L602.56 442L599.16 442L597.46 443.7L597.46 450.5L599.16 452.2L602.56 452.2L604.26 450.5M617.22 452.2L617.22 445.4L620.62 442L624.02 445.4L624.02 452.2M617.22 447.95L624.02 447.95"/>
          </g>
        </g>
      </svg>
    </div>
  );
}

function ProductVisual({ type }: { type: string }) {
  switch (type) {
    case "core":     return <CoreVisual />;
    case "agent":    return <AgentVisual />;
    case "monitors": return <MonitorsVisual />;
    case "lists":    return <ListsVisual />;
    default:         return <CoreVisual />;
  }
}

function ProductCard({ product, index }: { product: typeof products[0]; index: number }) {
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.15 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      className={`group flex flex-col h-full border border-gray-300 transition-all duration-700 hover:border-gray-400 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className="relative h-52 flex-shrink-0 bg-foreground/[0.03] border-b border-gray-300 overflow-hidden">
        <ProductVisual type={product.visual} />
      </div>
      <div className="flex flex-col flex-1 p-6 gap-4">
        <h3 className="text-lg font-display tracking-tight">{product.title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed flex-1">{product.description}</p>
        {product.comingSoon ? (
          <span className="text-xs font-mono text-muted-foreground/60 uppercase tracking-widest">↓ Coming soon</span>
        ) : (
          <a href={product.link} className="inline-flex items-center gap-1 text-sm font-mono text-foreground/70 hover:text-foreground transition-colors group-hover:gap-2 duration-200">
            ↓ Learn more
          </a>
        )}
      </div>
    </div>
  );
}

export function ProductsSection() {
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
    <section ref={sectionRef} className="relative py-24 lg:py-32">
      <div className="w-full px-3 lg:px-4">
        <div className="mb-16 lg:mb-20 grid lg:grid-cols-2 gap-12 items-start">
          <h2 className={`text-4xl lg:text-6xl font-display tracking-tight transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            Built for your health
            <br />
            <span className="text-muted-foreground">and your future.</span>
          </h2>
          <div className={`transition-all duration-700 delay-200 text-right ${isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}`}>
            <h3 className="text-4xl lg:text-6xl font-intore uppercase tracking-tight font-bold">
              PRODUCT
              <br />
              <span className="text-muted-foreground">SUITE</span>
            </h3>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-stretch gap-px bg-foreground/10">
          {products.map((product, index) => (
            <div key={product.id} className="flex" style={{ backgroundColor: "#FFFFFF" }}>
              <ProductCard product={product} index={index} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
