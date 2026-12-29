"use client";

import { useEffect, useRef, useState } from "react";

const features = [
  {
    number: "01",
    title: "Instant DNA Analysis",
    description: "Get results in seconds. Our AI-powered engine processes your genetic data with precision, surfacing what matters instantly.",
    visual: "deploy",
  },
  {
    number: "02",
    title: "Transcriptomics Analysis",
    description: "Gene expression profiling with AI-powered insights. Analyze RNA sequences to understand which genes are active, revealing cellular function and disease mechanisms in real-time.",
    visual: "ai",
  },
  {
    number: "03",
    title: "Pharmacogenomics Dashboard",
    description: "Personalized medication insights powered by your DNA. Understand drug interactions, optimal dosing, and treatment efficacy based on your unique genetic profile.",
    visual: "pharma",
  },
  {
    number: "04",
    title: "Enterprise Security",
    description: "Bank-grade encryption, SOC 2 compliance, and granular access controls. Your genetic data stays yours   always.",
    visual: "security",
  },
];

function DeployVisual() {
  return (
    <div className="w-full h-full bg-white border overflow-hidden" style={{ borderColor: 'rgba(0, 0, 0, 0.2)' }}>
      <svg className="sh-dna-shield" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 720 460" fill="none" stroke="#1daf9c" role="img" aria-labelledby="sh-dna-shield-t" preserveAspectRatio="xMidYMid meet">

        <title id="sh-dna-shield-t">Slow DNA Helix &amp; Shield Gate with Base Pairs</title>

        <defs>

          <clipPath id="dna-shield-stream-clip">

            <rect x="44" y="108" width="334" height="244" />

          </clipPath>

        </defs>

        <style>{`

          @scope (svg.sh-dna-shield) {

            :scope {

              --_ground: #ffffff;

              --_ink: #2a2a2a;

              --_ramp-1: #3b82f6;

              --_ramp-2: #60a5fa;

              --_ramp-3: #93c5fd;

              --_ramp-4: #dbeafe;

              --_mark: #60a5fa;

              --_spark: #1e40af;

            }

            @media (prefers-color-scheme: dark) {

              :scope {

                --_ground: #101112;

                --_ink: #dadadc;

                --_ramp-1: #93c5fd;

                --_ramp-2: #60a5fa;

                --_ramp-3: #3b82f6;

                --_ramp-4: #1e3a8a;

                --_mark: #60a5fa;

                --_spark: #ffffff;

              }

            }

            :scope {

              stroke: none;

              --g: var(--illos-ground, var(--_ground));

              --k: var(--illos-ink, var(--_ink));

            }

            .b0, .b1, .b2, .b3 {

              fill: none;

              stroke-dasharray: 7 2.4;

              stroke-linecap: square;

              stroke-linejoin: miter;

            }

            .b0 { stroke: var(--illos-ramp-1, var(--_ramp-1)); }

            .b1 { stroke: var(--illos-ramp-2, var(--_ramp-2)); }

            .b2 { stroke: var(--illos-ramp-3, var(--_ramp-3)); }

            .b3 { stroke: var(--illos-ramp-4, var(--_ramp-4)); opacity: .55; }

            .bp-rung {

              fill: none;

              stroke: var(--illos-ramp-3, var(--_ramp-3));

              stroke-width: 1.5;

              stroke-linecap: square;

              stroke-linejoin: miter;

              opacity: .85;

            }

            .bp-bond {

              fill: none;

              stroke: var(--illos-ramp-1, var(--_ramp-1));

              stroke-width: 1.3;

              stroke-dasharray: 2.5 2;

              stroke-linecap: square;

            }

            .sc {

              fill: none;

              stroke: rgb(from color-mix(in srgb, var(--illos-ramp-4, var(--_ramp-4)) 18%, var(--g)) r g b / clamp(.33, (r + g + b)/382.5, 1));

              stroke-width: .8;

            }

            .sp {

              fill: none;

              stroke: var(--illos-spark, var(--_spark));

              stroke-width: 1.2;

              stroke-linecap: square;

              opacity: .85;

            }

            .gr {

              stroke: rgb(from color-mix(in srgb, var(--k) 9%, var(--g)) r g b / clamp(.67, (r + g + b)/382.5, 1));

              stroke-width: 1;

            }

            .bx, .ln, .lv { fill: none; stroke: var(--illos-mark, var(--_mark)); stroke-width: 1.2; }

            .dot, .cf { fill: var(--illos-mark, var(--_mark)); }

            .ct {

              fill: none;

              stroke: var(--g);

              stroke-width: 1.25;

              stroke-linecap: round;

              stroke-linejoin: round;

            }

            .tx {

              fill: none;

              stroke: var(--illos-mark, var(--_mark));

              stroke-width: 1;

              stroke-linecap: round;

              stroke-linejoin: round;

            }

            /* Slow continuous DNA stream advancing into the shield gate (18s period = 168px) */

            @keyframes dna-shield-flow {

              0%   { transform: translateX(-168px); }

              100% { transform: translateX(0px); }

            }

            @keyframes dna-gate-pulse {

              0%, 100% { opacity: 0.45; }

              50%      { opacity: 1; }

            }

            @keyframes dna-spark-flare {

              0%, 100% { opacity: 0.35; }

              50%      { opacity: 1; }

            }

            .dna-stream {

              animation: dna-shield-flow 18s linear infinite;

              will-change: transform;

            }

            .gate-pass {

              animation: dna-gate-pulse 9s ease-in-out infinite;

            }

            .shield-sparks {

              animation: dna-spark-flare 6s ease-in-out infinite;

            }

            @media (prefers-reduced-motion: reduce) {

              .dna-stream, .gate-pass, .shield-sparks {

                animation: none !important;

              }

            }

          }

        `}</style>

        

        <g className="sh-still">

          <path className="sc" d="M4 0V460M11 0V460M18 0V460M25 0V460M32 0V460M39 0V460M46 0V460M53 0V460M60 0V460M67 0V460M74 0V460M81 0V460M88 0V460M95 0V460M102 0V460M109 0V460M116 0V460M123 0V460M130 0V460M137 0V460M144 0V460M151 0V460M158 0V460M165 0V460M172 0V460M179 0V460M186 0V460M193 0V460M200 0V460M207 0V460M214 0V460M221 0V460M228 0V460M235 0V460M242 0V460M249 0V460M256 0V460M263 0V460M270 0V460M277 0V460M284 0V460M291 0V460M298 0V460M305 0V460M312 0V460M319 0V460M326 0V460M333 0V460M340 0V460M347 0V460M354 0V460M361 0V460M368 0V460M375 0V460M382 0V460M389 0V460M396 0V460M403 0V460M410 0V460M417 0V460M424 0V460M431 0V460M438 0V460M445 0V460M452 0V460M459 0V460M466 0V460M473 0V460M480 0V460M487 0V460M494 0V460M501 0V460M508 0V460M515 0V460M522 0V460M529 0V460M536 0V460M543 0V460M550 0V460M557 0V460M564 0V460M571 0V460M578 0V460M585 0V460M592 0V460M599 0V460M606 0V460M613 0V460M620 0V460M627 0V460M634 0V460M641 0V460M648 0V460M655 0V460M662 0V460M669 0V460M676 0V460M683 0V460M690 0V460M697 0V460M704 0V460M711 0V460M718 0V460" />

          <path className="gr" d="M0 0V460M96 0V460M192 0V460M288 0V460M384 0V460M480 0V460M576 0V460M672 0V460M0 0H720M0 96H720M0 192H720M0 288H720M0 384H720" />

          

          <g clipPath="url(#dna-shield-stream-clip)">

            <g className="dna-stream">

              

              <path className="b3" strokeWidth="1.1" d="

                M46 132H130V326H214V132

                M214 132H298V326H382V132

                M382 132H466V326H550V132

                M46 326H130V132H214V326

                M214 326H298V132H382V326

                M382 326H466V132H550V326

              " />

              

              <path className="bp-rung" d="

                M67 156V214 M67 244V302

                M88 168V214 M88 244V290

                M109 180V214 M109 244V278

                M130 192V214 M130 244V266

                M151 180V214 M151 244V278

                M172 168V214 M172 244V290

                M193 156V214 M193 244V302

                M235 156V214 M235 244V302

                M256 168V214 M256 244V290

                M277 180V214 M277 244V278

                M298 192V214 M298 244V266

                M319 180V214 M319 244V278

                M340 168V214 M340 244V290

                M361 156V214 M361 244V302

                M403 156V214 M403 244V302

                M424 168V214 M424 244V290

                M445 180V214 M445 244V278

                M466 192V214 M466 244V266

                M487 180V214 M487 244V278

                M508 168V214 M508 244V290

                M529 156V214 M529 244V302

              " />

              

              <path className="bp-bond" d="

                M63 170H71 M63 190H71 M63 268H71 M63 288H71

                M84 180H92 M84 278H92

                M105 190H113 M105 268H113

                M126 200H134 M126 258H134

                M147 190H155 M147 268H155

                M168 180H176 M168 278H176

                M189 170H197 M189 288H197

                M231 170H239 M231 190H239 M231 268H239 M231 288H239

                M252 180H260 M252 278H260

                M273 190H281 M273 268H281

                M294 200H302 M294 258H302

                M315 190H323 M315 268H323

                M336 180H344 M336 278H344

                M357 170H365 M357 288H365

                M399 170H407 M399 190H407 M399 268H407 M399 288H407

                M420 180H428 M420 278H428

                M441 190H449 M441 268H449

                M462 200H470 M462 258H470

                M483 190H491 M483 268H491

                M504 180H512 M504 278H512

                M525 170H533 M525 288H533

              " />

              

              <path className="b2" strokeWidth="1.8" d="

                M67 142V316 M88 142V316 M109 142V316 M130 142V316 M151 142V316 M172 142V316 M193 142V316

                M235 142V316 M256 142V316 M277 142V316 M298 142V316 M319 142V316 M340 142V316 M361 142V316

                M403 142V316 M424 142V316 M445 142V316 M466 142V316 M487 142V316 M508 142V316 M529 142V316

              " />

              

              <path className="b1" strokeWidth="2.7" d="

                M46 142H130V316H214V142

                M214 142H298V316H382V142

                M382 142H466V316H550V142

                M46 316H130V142H214V316

                M214 316H298V142H382V316

                M382 316H466V142H550V316

              " />

              

              <path className="b0" strokeWidth="3.6" d="

                M46 142H74 M102 142H158 M186 142H242 M270 142H326 M354 142H410 M438 142H494 M522 142H550

                M46 316H74 M102 316H158 M186 316H242 M270 316H326 M354 316H410 M438 316H494 M522 316H550

                M67 229H109 M151 229H193 M235 229H277 M319 229H361 M403 229H445 M487 229H529

              " />

              

              <path className="sp" d="

                M67 228v2 M88 228v2 M109 228v2 M130 228v2 M151 228v2 M172 228v2 M193 228v2

                M235 228v2 M256 228v2 M277 228v2 M298 228v2 M319 228v2 M340 228v2 M361 228v2

                M403 228v2 M424 228v2 M445 228v2 M466 228v2 M487 228v2 M508 228v2 M529 228v2

              " />

            </g>

          </g>

          

          <g className="gate-pass">

            <path className="b0" strokeWidth="3.6" d="M382 229H487" />

            <path className="bp-rung" d="M389 216V242 M410 216V242 M431 216V242 M452 216V242 M473 216V242" />

            <path className="sp" d="M389 228v2 M410 228v2 M431 228v2 M452 228v2 M473 228v2" />

          </g>

          

          <path className="b0" d="M382 188V195M382 206.8V223.2M389 206.8V213.8M389 244.4V251.4M396 178.6V213.8M396 244.4V251.4M396 263.2V279.6M403 159.8V176.2M403 206.8V213.8M403 244.4V251.4M403 291.4V298.4M410 150.4V157.4M410 206.8V213.8M410 244.4V251.4M410 300.8V307.8M417 141V148M417 310.2V317.2M424 131.6V138.6M424 319.6V326.6M431 112.8V129.2M431 329V336M438 112.8V119.8M438 338.4V345.4M445 103.4V110.4M445 347.8V354.8M452 103.4V110.4M452 347.8V354.8M459 94V101M459 357.2V364.2M466 225.6V232.6M466 357.2V364.2M473 84.6V91.6M473 225.6V232.6M473 366.6V373.6M480 84.6V91.6M480 225.6V232.6M480 366.6V373.6M494 75.2V82.2M494 376V383M501 75.2V82.2M501 376V383M508 75.2V82.2M536 65.8V72.8M543 65.8V72.8M543 385.4V392.4M550 65.8V72.8M557 65.8V72.8M557 385.4V392.4M564 385.4V392.4M585 376V383M592 75.2V82.2M592 376V383M599 75.2V82.2M599 376V383" strokeWidth="3.6" />

          <path className="b1" d="M382 122.2V129.2M382 300.8V307.8M389 188V204.4M389 253.8V260.8M396 169.2V176.2M396 253.8V260.8M403 188V204.4M403 253.8V270.2M403 282V289M403 319.6V326.6M410 141V148M410 169.2V176.2M410 188V204.4M410 253.8V270.2M410 282V289M410 310.2V317.2M417 131.6V138.6M417 159.8V195M417 263.2V298.4M417 319.6V326.6M424 112.8V129.2M424 141V148M424 159.8V176.2M424 282V298.4M424 310.2V317.2M424 329V336M431 131.6V157.4M431 300.8V326.6M438 141V148M438 310.2V317.2M445 122.2V129.2M445 329V336M452 112.8V129.2M452 225.6V232.6M452 329V345.4M452 357.2V364.2M459 112.8V129.2M459 225.6V232.6M459 329V345.4M466 94V110.4M466 216.2V223.2M466 347.8V354.8M473 103.4V110.4M473 216.2V223.2M473 235V242M473 347.8V354.8M480 94V110.4M480 347.8V364.2M487 75.2V91.6M487 103.4V110.4M487 347.8V354.8M487 376V383M494 84.6V91.6M494 366.6V373.6M501 84.6V101M501 357.2V373.6M508 84.6V101M508 178.6V185.6M508 357.2V383M522 65.8V72.8M522 178.6V185.6M522 385.4V392.4M529 65.8V72.8M529 84.6V91.6M529 366.6V373.6M529 385.4V392.4M536 75.2V91.6M536 178.6V185.6M536 366.6V392.4M543 75.2V91.6M543 366.6V383M550 178.6V185.6M550 385.4V392.4M557 75.2V91.6M557 178.6V185.6M557 366.6V383M564 65.8V72.8M564 84.6V91.6M564 178.6V185.6M564 366.6V373.6M571 65.8V72.8M571 84.6V91.6M571 178.6V185.6M571 366.6V373.6M571 385.4V392.4M578 75.2V82.2M578 178.6V185.6M578 376V383M585 75.2V101M585 178.6V185.6M585 357.2V373.6M592 84.6V101M592 178.6V185.6M592 357.2V373.6M599 178.6V185.6M606 178.6V185.6" strokeWidth="2.7" />

          <path className="b2" d="M382 159.8V166.8M382 178.6V185.6M382 197.4V204.4M382 235V251.4M382 282V289M382 357.2V364.2M389 159.8V166.8M389 216.2V242M389 263.2V270.2M389 291.4V317.2M396 159.8V166.8M396 282V298.4M396 319.6V326.6M396 338.4V345.4M403 150.4V157.4M403 178.6V185.6M403 272.6V279.6M403 300.8V307.8M410 159.8V166.8M410 291.4V298.4M431 338.4V345.4M438 225.6V232.6M445 112.8V119.8M445 225.6V232.6M445 338.4V345.4M452 94V101M459 216.2V223.2M459 235V242M466 84.6V91.6M466 235V242M466 366.6V373.6M480 216.2V223.2M480 235V242M487 366.6V373.6M515 65.8V82.2M515 178.6V185.6M515 376V392.4M522 75.2V82.2M522 197.4V204.4M522 216.2V223.2M522 235V242M522 253.8V260.8M522 376V383M529 178.6V185.6M529 197.4V204.4M529 216.2V223.2M529 235V242M529 253.8V260.8M536 197.4V204.4M536 216.2V223.2M536 235V242M536 253.8V260.8M543 178.6V185.6M543 197.4V204.4M543 216.2V223.2M543 235V242M543 253.8V260.8M550 197.4V204.4M550 216.2V223.2M550 235V242M550 253.8V260.8M557 197.4V204.4M557 216.2V223.2M557 235V242M557 253.8V260.8M564 197.4V204.4M564 216.2V223.2M564 235V242M564 253.8V260.8M571 197.4V204.4M571 216.2V223.2M571 235V242M571 253.8V260.8M571 376V383M578 65.8V72.8M578 216.2V223.2M578 235V242M578 385.4V392.4M585 216.2V223.2M585 235V242M592 216.2V223.2M592 235V242M599 216.2V223.2M599 235V242" strokeWidth="1.8" />

          <path className="b3" d="M382 131.6V138.6M382 225.6V232.6M382 253.8V260.8M382 310.2V317.2M382 338.4V345.4M389 178.6V185.6M389 272.6V279.6M389 319.6V326.6M389 338.4V345.4M396 216.2V242M396 300.8V317.2M403 310.2V317.2M403 338.4V345.4M417 103.4V129.2M417 150.4V157.4M417 300.8V307.8M424 103.4V110.4M424 188V223.2M424 235V270.2M431 103.4V110.4M431 178.6V185.6M431 272.6V289M438 103.4V110.4M438 122.2V129.2M438 159.8V166.8M438 291.4V298.4M438 329V336M438 347.8V354.8M445 150.4V157.4M445 300.8V307.8M452 141V148M452 216.2V223.2M452 235V242M452 310.2V317.2M459 103.4V110.4M459 131.6V138.6M459 319.6V326.6M459 347.8V354.8M466 131.6V138.6M466 319.6V326.6M473 94V101M473 122.2V129.2M473 244.4V251.4M473 329V336M473 357.2V364.2M480 75.2V82.2M480 376V383M487 112.8V119.8M487 216.2V242M487 338.4V345.4M494 112.8V119.8M494 338.4V345.4M508 65.8V72.8M508 103.4V110.4M508 188V279.6M508 347.8V354.8M508 385.4V392.4M515 103.4V110.4M515 272.6V279.6M515 347.8V354.8M522 103.4V110.4M522 272.6V279.6M522 347.8V354.8M529 75.2V82.2M529 272.6V279.6M529 376V383M536 272.6V279.6M543 272.6V279.6M550 75.2V82.2M550 272.6V279.6M550 376V383M557 272.6V279.6M564 75.2V82.2M564 272.6V279.6M564 376V383M571 75.2V82.2M571 272.6V279.6M571 347.8V354.8M578 103.4V110.4M578 272.6V279.6M578 347.8V354.8M585 65.8V72.8M585 103.4V110.4M585 272.6V279.6M585 347.8V354.8M585 385.4V392.4M592 65.8V72.8M592 272.6V279.6M592 385.4V392.4M599 272.6V279.6M606 188V279.6" strokeWidth="1.1" />

          <path className="sp shield-sparks" d="M382 209.2v1.2M396 181v1.2M396 190.4v1.2M396 209.2v1.2M396 265.6v1.2M396 275v1.2M403 162.2v1.2M403 171.6v1.2M403 209.2v1.2M403 246.8v1.2M403 293.8v1.2M410 246.8v1.2M410 303.2v1.2M417 143.4v1.2M417 312.6v1.2M424 134v1.2M424 322v1.2M431 124.6v1.2M431 331.4v1.2M438 340.8v1.2M459 96.4v1.2M473 228v1.2M473 369v1.2M480 87v1.2M480 369v1.2M494 77.6v1.2M508 77.6v1.2M543 68.2v1.2M543 387.8v1.2M550 68.2v1.2M564 387.8v1.2M585 378.4v1.2M592 77.6v1.2" />

        </g>

        

        <g className="chip">

          <rect className="cf" x="40" y="70" width="83.6" height="14.9" />

          <path className="ct" d="M45 76.3L47.3 74L47.3 80.9M46.15 80.9L48.45 80.9M54.09 79.75L55.24 79.75L55.24 80.9L54.09 80.9L54.09 79.75M59.72 75.15L60.87 74L63.17 74L64.32 75.15L64.32 76.3L59.72 80.9L64.32 80.9M67.08 80.9L67.08 74L69.38 77.45L71.68 74L71.68 80.9M81.8 80.9L81.8 74L85.25 74L86.4 75.15L86.4 76.3L85.25 77.45L81.8 77.45M84.1 77.45L86.4 80.9M93.76 74L89.16 74L89.16 80.9L93.76 80.9M89.16 77.45L92.61 77.45M97.67 74L99.97 74L101.12 75.15L101.12 79.75L99.97 80.9L97.67 80.9L96.52 79.75L96.52 75.15L97.67 74M99.4 79.18L101.12 80.9M103.88 80.9L108.48 74M115.84 75.15L114.69 74L112.39 74L111.24 75.15L111.24 76.3L112.39 77.45L114.69 77.45L115.84 78.6L115.84 79.75L114.69 80.9L112.39 80.9L111.24 79.75" />

        </g>

        

        <path className="tx" d="M536.2 52.8L535.4 52L533.8 52L533 52.8L533 53.6L533.8 54.4L535.4 54.4L536.2 55.2L536.2 56L535.4 56.8L533.8 56.8L533 56M538.12 52L538.12 56.8M541.32 52L541.32 56.8M538.12 54.4L541.32 54.4M544.04 52L545.64 52M544.84 52L544.84 56.8M544.04 56.8L545.64 56.8M551.56 52L548.36 52L548.36 56.8L551.56 56.8M548.36 54.4L550.76 54.4M553.48 52L553.48 56.8L556.68 56.8M558.6 52L558.6 56.8L561 56.8L561.8 56L561.8 52.8L561 52L558.6 52" />

        

        <g className="box">

          <path className="bx" pathLength="1" d="M494 152.6H620V294H494Z" />

          <circle className="dot" cx="494" cy="152.6" r="2.2" />

          <circle className="dot" cx="620" cy="152.6" r="2.2" />

          <circle className="dot" cx="494" cy="294" r="2.2" />

          <circle className="dot" cx="620" cy="294" r="2.2" />

          <g className="chip">

            <rect className="cf" x="494" y="152.6" width="83.6" height="14.9" />

            <path className="ct" d="M499 163.5L499 158.9L501.3 156.6L503.6 158.9L503.6 163.5M499 160.63L503.6 160.63M506.36 163.5L506.36 156.6L509.81 156.6L510.96 157.75L510.96 158.9L509.81 160.05L506.36 160.05M513.72 163.5L513.72 156.6L517.17 156.6L518.32 157.75L518.32 158.9L517.17 160.05L513.72 160.05M528.44 157.75L529.59 156.6L531.89 156.6L533.04 157.75L533.04 158.9L528.44 163.5L533.04 163.5M536.95 156.6L539.25 156.6L540.4 157.75L540.4 162.35L539.25 163.5L536.95 163.5L535.8 162.35L535.8 157.75L536.95 156.6M540.4 157.75L535.8 162.35M544.31 156.6L546.61 156.6L547.76 157.75L547.76 162.35L546.61 163.5L544.31 163.5L543.16 162.35L543.16 157.75L544.31 156.6M547.76 157.75L543.16 162.35M559.03 156.6L561.33 156.6L562.48 157.75L562.48 162.35L561.33 163.5L559.03 163.5L557.88 162.35L557.88 157.75L559.03 156.6M565.24 156.6L565.24 163.5M569.84 156.6L565.24 161.2M566.97 160.05L569.84 163.5" />

          </g>

        </g>

      </svg>
    </div>
  );
}

function AIVisual() {
  return (
    <div className="w-full h-full bg-white border overflow-hidden" style={{ borderColor: 'rgba(0, 0, 0, 0.2)' }}>
      <svg className="sf-dna" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 720 460" fill="none" stroke="#1daf9c" role="img" aria-labelledby="sf-dna-t" aria-describedby="sf-dna-d" data-illos="scifi/pharmacogenomics" data-illos-id="pgx9a4c81e2f" preserveAspectRatio="xMidYMid meet">

          <title id="sf-dna-t">Pharmacogenomics drug-gene interaction analysis</title>

          <desc id="sf-dna-d">Therapeutic Rx compound signals flow from an isometric drug molecule node across 16 sample cards labeled with A-T, G-C, C-G, T-A, and U-A base pairs, converging at the active CYP2D6 U-A variant locus to drive poor-metabolizer dosing telemetry.</desc>

          <defs>

            <filter id="sf-dna-glow" x="-15%" y="-15%" width="130%" height="130%">

              <feGaussianBlur stdDeviation="2.2"></feGaussianBlur>

            </filter>

          </defs>

          <style>{`

            @scope (svg.sf-dna) {

              :scope {

                --_ground: #ffffff;

                --_ink: #2a2a2a;

                --_line: #7a7a7a;

                --_faint: #dadadc;

                --_accent: #60a5fa;

                --_accent-dim: #93c5fd;

                --_alert: #d02533;

                stroke: none;

              }

              @media (prefers-color-scheme: dark) {

                :scope {

                  --_ground: #101112;

                  --_ink: #dadadc;

                  --_line: #8a8a8a;

                  --_faint: #2a2a2a;

                  --_accent: #60a5fa;

                  --_accent-dim: #3b82f6;

                  --_alert: #fb3748;

                }

              }

              /* Route 0: Solid sequencing & drug-metabolism pipeline across isometric cards */

              @keyframes sf-dna_r0p0 {

                0%      { transform: translate(0px, 0px); animation-timing-function: linear; }

                33.333% { transform: translate(110.85px, 64px); animation-timing-function: linear; }

                66.667% { transform: translate(0px, 128px); animation-timing-function: linear; }

                100%    { transform: translate(110.85px, 192px); animation-timing-function: linear; }

              }

              @keyframes sf-dna_f0p0 {

                0%    { opacity: 0; animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }

                6.25% { opacity: 1; }

                92.5% { opacity: 1; animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }

                100%  { opacity: 0; }

              }

              .r0p0 { animation: sf-dna_r0p0 4.5s linear infinite; }

              .r0p0 .pf { animation: sf-dna_f0p0 4.5s linear infinite; }

              @keyframes sf-dna_r0p1 {

                0%      { transform: translate(83.14px, 48px); animation-timing-function: linear; }

                8.333%  { transform: translate(110.85px, 64px); animation-timing-function: linear; }

                41.667% { transform: translate(0px, 128px); animation-timing-function: linear; }

                75%     { transform: translate(110.85px, 192px); animation-timing-function: linear; }

                75.025% { transform: translate(0px, 0px); animation-timing-function: linear; }

                100%    { transform: translate(83.14px, 48px); animation-timing-function: linear; }

              }

              @keyframes sf-dna_f0p1 {

                0%     { opacity: 1; }

                67.5%  { opacity: 1; animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }

                75%    { opacity: 0; }

                81.25% { opacity: 1; }

                100%   { opacity: 1; }

              }

              .r0p1 { animation: sf-dna_r0p1 4.5s linear infinite; }

              .r0p1 .pf { animation: sf-dna_f0p1 4.5s linear infinite; }

              @keyframes sf-dna_r0p2 {

                0%      { transform: translate(55.43px, 96px); animation-timing-function: linear; }

                16.667% { transform: translate(0px, 128px); animation-timing-function: linear; }

                50%     { transform: translate(110.85px, 192px); animation-timing-function: linear; }

                50.025% { transform: translate(0px, 0px); animation-timing-function: linear; }

                83.35%  { transform: translate(110.85px, 64px); animation-timing-function: linear; }

                100%    { transform: translate(55.43px, 96px); animation-timing-function: linear; }

              }

              @keyframes sf-dna_f0p2 {

                0%     { opacity: 1; }

                42.5%  { opacity: 1; animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }

                50%    { opacity: 0; }

                56.25% { opacity: 1; }

                100%   { opacity: 1; }

              }

              .r0p2 { animation: sf-dna_r0p2 4.5s linear infinite; }

              .r0p2 .pf { animation: sf-dna_f0p2 4.5s linear infinite; }

              /* Route 1: Dashed complementary readout path across isometric cards */

              @keyframes sf-dna_r1p0 {

                0%      { transform: translate(0px, 0px); animation-timing-function: linear; }

                28.571% { transform: translate(-110.85px, -64px); animation-timing-function: linear; }

                57.143% { transform: translate(-221.7px, 0px); animation-timing-function: linear; }

                71.429% { transform: translate(-277.13px, -32px); animation-timing-function: linear; }

                100%    { transform: translate(-387.98px, 32px); animation-timing-function: linear; }

              }

              .r1p0 { animation: sf-dna_r1p0 4.5s linear infinite; }

              .r1p0 .pf { animation: sf-dna_f0p0 4.5s linear infinite; }

              @keyframes sf-dna_r1p1 {

                0%      { transform: translate(-96.99px, -56px); animation-timing-function: linear; }

                3.571%  { transform: translate(-110.85px, -64px); animation-timing-function: linear; }

                32.143% { transform: translate(-221.7px, 0px); animation-timing-function: linear; }

                46.429% { transform: translate(-277.13px, -32px); animation-timing-function: linear; }

                75%     { transform: translate(-387.98px, 32px); animation-timing-function: linear; }

                75.025% { transform: translate(0px, 0px); animation-timing-function: linear; }

                100%    { transform: translate(-96.99px, -56px); animation-timing-function: linear; }

              }

              .r1p1 { animation: sf-dna_r1p1 4.5s linear infinite; }

              .r1p1 .pf { animation: sf-dna_f0p1 4.5s linear infinite; }

              @keyframes sf-dna_r1p2 {

                0%      { transform: translate(-193.99px, -16px); animation-timing-function: linear; }

                7.143%  { transform: translate(-221.7px, 0px); animation-timing-function: linear; }

                21.429% { transform: translate(-277.13px, -32px); animation-timing-function: linear; }

                50%     { transform: translate(-387.98px, 32px); animation-timing-function: linear; }

                50.025% { transform: translate(0px, 0px); animation-timing-function: linear; }

                78.593% { transform: translate(-110.85px, -64px); animation-timing-function: linear; }

                100%    { transform: translate(-193.99px, -16px); animation-timing-function: linear; }

              }

              .r1p2 { animation: sf-dna_r1p2 4.5s linear infinite; }

              .r1p2 .pf { animation: sf-dna_f0p2 4.5s linear infinite; }

              /* Route 2: Therapeutic Rx compound feed from left molecule node into array */

              @keyframes sf-dna_rx {

                0%   { transform: translate(0px, 0px); opacity: 0; }

                15%  { opacity: 1; }

                50%  { transform: translate(67.7px, 39px); opacity: 1; }

                85%  { transform: translate(115.7px, 11px); opacity: 1; }

                100% { transform: translate(115.7px, 11px); opacity: 0; }

              }

              .rx-pkt0 { animation: sf-dna_rx 4.5s linear infinite; }

              .rx-pkt1 { animation: sf-dna_rx 4.5s linear -2.25s infinite; }

              /* Route 3: Clinical decision telemetry pulse from CYP2D6 locus up to HUD */

              @keyframes sf-dna_hud {

                0%, 28% { transform: translate(0px, 0px); opacity: 0; }

                34%     { opacity: 1; }

                62%     { transform: translate(0px, -110px); opacity: 1; }

                90%     { transform: translate(146.57px, -110px); opacity: 1; }

                100%    { transform: translate(146.57px, -110px); opacity: 0; }

              }

              .hud-pkt { animation: sf-dna_hud 4.5s linear infinite; }

              /* Concentric scanner ring pulses at active CYP2D6 U-A junction card (391.43, 246) */

              @keyframes sf-dna_h0 {

                0%     { opacity: 0; transform: scale(1); }

                10%    { opacity: 0; transform: scale(1); animation-timing-function: step-end; }

                10.25% { opacity: 1; transform: scale(1); animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }

                37.5%  { opacity: 0; transform: scale(3.2); }

                100%   { opacity: 0; transform: scale(3.2); }

              }

              .h0 {

                opacity: 0;

                transform-box: view-box;

                transform-origin: 391.43px 246px;

                animation: sf-dna_h0 4.5s linear infinite;

              }

              @keyframes sf-dna_h1 {

                0%     { opacity: 0; transform: scale(1); }

                60%    { opacity: 0; transform: scale(1); animation-timing-function: step-end; }

                60.25% { opacity: 1; transform: scale(1); animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1); }

                87.5%  { opacity: 0; transform: scale(3.2); }

                100%   { opacity: 0; transform: scale(3.2); }

              }

              .h1 {

                opacity: 0;

                transform-box: view-box;

                transform-origin: 391.43px 246px;

                animation: sf-dna_h1 4.5s linear infinite;

              }

              /* Subtle mutation alert beacon blink on CYP2D6 U-A card */

              @keyframes sf-dna_alert_pulse {

                0%, 100% { opacity: 0.45; }

                50% { opacity: 1; }

              }

              .alert-beacon {

                animation: sf-dna_alert_pulse 2.25s ease-in-out infinite;

              }

              .still { display: none; }

              @media (prefers-reduced-motion: reduce) {

                .still { display: inline; }

                .moving { display: none; }

                * { animation: none !important; }

              }

              * {

                animation-play-state: var(--illos-play, running) !important;

              }

            }

          `}</style>

          {/* Soft ambient phosphor glow pass */}

          <use href="#sf-dna-glow-src" filter="url(#sf-dna-glow)" opacity="0.8"></use>

          {/* Primary Vector Layer */}

          <g id="sf-dna-glow-src">

            {/* Outer Isometric Octagonal Platform Frame */}

            <path d="M349.86 142L575.02 272L575.02 288L349.86 418L322.14 418L96.98 288L96.98 272L322.14 142L349.86 142" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            {/* Outer Dashed Isometric Containment Perimeter */}

            <path d="M336 125L604.47 280L336 435L67.53 280L336 125" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeDasharray="46 7 5 7"></path>

            {/* 4 Cardinal Isometric Corner Chevrons */}

            <path d="M311.75 130L336 116L360.25 130" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <path d="M595.81 294L620.06 280L595.81 266" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <path d="M360.25 430L336 444L311.75 430" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <path d="M76.19 266L51.94 280L76.19 294" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            {/* ============================================================ */}

            {/* LEFT-SIDE DRUG MOLECULE / RX COMPOUND INPUT NODE ("RX -> DNA") */}

            {/* ============================================================ */}

            <g strokeLinecap="round" strokeLinejoin="round" fill="none">

              {/* Isometric Hexagon Platform under Drug Molecule */}

              <path d="M122 146L153.18 164L122 182L90.82 164L122 146" stroke="var(--illos-line,var(--_line))" strokeWidth="1.1" vectorEffect="non-scaling-stroke"></path>

              {/* Benzene / Quinoline Pharmacophore Ring Structure */}

              <path d="M114 156L122 151.4L130 156V165.2L122 169.8L114 165.2Z" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.25" vectorEffect="non-scaling-stroke"></path>

              {/* Double-bond inner struts */}

              <path d="M116.5 157.5L122 154.3M127.5 157.5V163.7M122 166.9L116.5 163.7" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>

              {/* Functional Side-Chain Groups */}

              <path d="M130 156L137 152M122 151.4V144.5M114 165.2L107 169.2" stroke="var(--illos-ink,var(--_ink))" strokeWidth="1.15" vectorEffect="non-scaling-stroke"></path>

              <circle cx="137" cy="152" r="1.8" fill="var(--illos-accent,var(--_accent))"></circle>

              <circle cx="122" cy="144.5" r="1.8" fill="var(--illos-alert,var(--_alert))"></circle>

              <circle cx="107" cy="169.2" r="1.8" fill="var(--illos-ink,var(--_ink))"></circle>

              {/* Drug Feed Channel connecting Rx Node to Genomic Grid Card [2,0] */}

              <path d="M153.18 164L220.88 203L268.88 175" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.35" strokeDasharray="4 3" vectorEffect="non-scaling-stroke"></path>

              {/* Top-Left Badge: "RX -> DNA" */}

              <rect x="64" y="114" width="84" height="19" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2" vectorEffect="non-scaling-stroke"></rect>

              <rect x="68" y="118.5" width="9.5" height="9.5" fill="var(--illos-accent,var(--_accent))" opacity="0.22" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" vectorEffect="non-scaling-stroke"></rect>

              {/* Geometric Stroke Typography: "RX -> DNA" */}

              <g strokeWidth="1.15">

                {/* R */}

                <path d="M83 127.5V119.5H86.8L87.8 120.5V122.5L86.8 123.5H83M85.6 123.5L88 127.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

                {/* X */}

                <path d="M90.5 119.5L95 127.5M95 119.5L90.5 127.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

                {/* Arrow -> */}

                <path d="M98.5 123.5H106.5M104.2 121.2L106.5 123.5L104.2 125.8" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

                {/* D */}

                <path d="M110.5 119.5H113.8L115.2 121V126L113.8 127.5H110.5Z" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

                {/* N */}

                <path d="M118 127.5V119.5L122.8 127.5V119.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

                {/* A */}

                <path d="M125.5 127.5L128 119.5L130.5 127.5M126.3 124.8H129.7" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            {/* Isometric Sequencing Progress Ticks (Bottom-Left Edge) */}

            <g stroke="var(--illos-faint,var(--_faint))" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">

              <path d="M96.11 296.5L99.58 298.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M103.91 301L107.37 303" vectorEffect="non-scaling-stroke"></path>

              <path d="M111.7 305.5L115.16 307.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M119.49 310L122.96 312" vectorEffect="non-scaling-stroke"></path>

              <path d="M127.29 314.5L130.75 316.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M135.08 319L138.55 321" vectorEffect="non-scaling-stroke"></path>

              <path d="M142.88 323.5L146.34 325.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M150.67 328L154.13 330" vectorEffect="non-scaling-stroke"></path>

              <path d="M158.46 332.5L161.93 334.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M166.26 337L169.72 339" vectorEffect="non-scaling-stroke"></path>

              <path d="M174.05 341.5L177.52 343.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M181.85 346L185.31 348" vectorEffect="non-scaling-stroke"></path>

              <path d="M189.64 350.5L193.11 352.5" vectorEffect="non-scaling-stroke"></path>

              <path d="M197.44 355L200.9 357" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Geometric Vector Base-Pair Bar (A T G C / U A) along Lower-Left Perimeter */}

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              {/* A */}

              <path d="M 86.5 313 L 89.0 306 L 91.5 313 M 87.3 310.8 H 90.7" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              {/* T */}

              <path d="M 97.5 311 H 102.5 M 100.0 311 V 318" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* G */}

              <path d="M 113.5 317.5 H 109.5 V 323.5 H 113.5 V 320.5 H 111.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              {/* C */}

              <path d="M 124.5 323.5 H 120.5 V 329.5 H 124.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* Divider Slash */}

              <path d="M 131.5 335.5 L 135.5 329.5" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              {/* U (RNA Transcription / Alert Accent) */}

              <path d="M 141.5 335 V 341 H 145.5 V 335" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

              {/* A */}

              <path d="M 151.5 347 L 154.0 340 L 156.5 347 M 152.3 344.8 H 155.7" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* ============================================================ */}

            {/* BOTTOM-RIGHT METABOLIZER PHENOTYPE SCALE (UM · NM · IM · PM) */}

            {/* ============================================================ */}

            <g strokeLinecap="round" strokeLinejoin="round" fill="none">

              {/* Isometric Spectrum Bar along Bottom-Right Edge */}

              <path d="M446 376L566 307" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2" vectorEffect="non-scaling-stroke"></path>

              {/* Tick 1: UM (Ultrarapid) */}

              <path d="M454 371.4L457 376.6" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.6" vectorEffect="non-scaling-stroke"></path>

              {/* Tick 2: NM (Normal) */}

              <path d="M488 351.8L491 357.0" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.6" vectorEffect="non-scaling-stroke"></path>

              {/* Tick 3: IM (Intermediate) */}

              <path d="M522 332.2L525 337.4" stroke="var(--illos-ink,var(--_ink))" strokeWidth="1.6" vectorEffect="non-scaling-stroke"></path>

              {/* Tick 4: PM (Poor Metabolizer - Active Alert) */}

              <path d="M556 312.6L560 319.5" stroke="var(--illos-alert,var(--_alert))" strokeWidth="2.2" vectorEffect="non-scaling-stroke"></path>

              <circle cx="556" cy="312.6" r="2.8" fill="var(--illos-alert,var(--_alert))"></circle>

              {/* Geometric Labels: UM, NM, IM, PM */}

              <g strokeWidth="1.1">

                {/* UM */}

                <path d="M455 383V388.5H459V383M461.5 388.5V383L464 386L466.5 383V388.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

                {/* NM */}

                <path d="M489 369V363.5L493 369V363.5M495.5 369V363.5L498 366.5L500.5 363.5V369" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

                {/* IM */}

                <path d="M524 344V349.5M527 349.5V344L529.5 347L532 344V349.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

                {/* PM (Alert Crimson) */}

                <path d="M559 330V324.5H562.5L563.5 325.5V327L562.5 328H559M566 330V324.5L568.5 327.5L571 324.5V330" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.25" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            {/* ============================================================ */}

            {/* 16 ISOMETRIC DNA SAMPLE CARDS (4x4 GRID) WITH BASE PAIRS     */}

            {/* ============================================================ */}

            {/* Card [0,0] Top-North (336, 168)   Base Pair: A-T */}

            <path d="M336 166L367.18 184L336 202L304.82 184L336 166M336 150L367.18 168L336 186L304.82 168L336 150M336 166L336 150M367.18 184L367.18 168M336 202L336 186M304.82 184L304.82 168" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 328.2 170.5 L 330.2 165.5 L 332.2 170.5 M 328.9 168.8 H 331.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 334.6 168.0 H 337.4" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 339.8 165.5 H 343.8 M 341.8 165.5 V 170.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [0,1] (391.43, 182)   Base Pair: G-C */}

            <path d="M391.43 198L422.6 216L391.43 234L360.25 216L391.43 198M391.43 164L422.6 182L391.43 200L360.25 182L391.43 164M391.43 198L391.43 164M422.6 216L422.6 182M391.43 234L391.43 200M360.25 216L360.25 182" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 387.8 179.5 H 384.2 V 184.5 H 387.8 V 182.0 H 386.1" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 390.1 182.0 H 392.7" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 398.6 179.5 H 395.0 V 184.5 H 398.6" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [0,2] (446.85, 236)   Base Pair: C-G */}

            <path d="M446.85 230L478.03 248L446.85 266L415.67 248L446.85 230M446.85 218L478.03 236L446.85 254L415.67 236L446.85 218M446.85 230L446.85 218M478.03 248L478.03 236M446.85 266L446.85 254M415.67 248L415.67 236" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 443.2 233.5 H 439.6 V 238.5 H 443.2" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 445.5 236.0 H 448.1" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 454.1 233.5 H 450.5 V 238.5 H 454.1 V 236.0 H 452.4" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [0,3] Far-East (502.28, 236)   Base Pair: T-A */}

            <path d="M502.28 262L533.45 280L502.28 298L471.1 280L502.28 262M502.28 218L533.45 236L502.28 254L471.1 236L502.28 218M502.28 262L502.28 218M533.45 280L533.45 236M502.28 298L502.28 254M471.1 280L471.1 236" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 494.5 233.5 H 498.5 M 496.5 233.5 V 238.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 500.9 236.0 H 503.7" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 506.0 238.5 L 508.0 233.5 L 510.0 238.5 M 506.7 236.8 H 509.3" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [1,0] (280.57, 188)   Base Pair: C-G */}

            <path d="M280.57 198L311.75 216L280.57 234L249.4 216L280.57 198M280.57 170L311.75 188L280.57 206L249.4 188L280.57 170M280.57 198L280.57 170M311.75 216L311.75 188M280.57 234L280.57 206M249.4 216L249.4 188" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 276.9 185.5 H 273.3 V 190.5 H 276.9" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 279.2 188.0 H 281.8" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 287.8 185.5 H 284.2 V 190.5 H 287.8 V 188.0 H 286.1" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [1,1] (336, 234)   Base Pair: U-A */}

            <path d="M336 230L367.18 248L336 266L304.82 248L336 230M336 216L367.18 234L336 252L304.82 234L336 216M336 230L336 216M367.18 248L367.18 234M336 266L336 252M304.82 248L304.82 234" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 328.8 231.5 V 236.5 H 332.4 V 231.5" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 334.7 234.0 H 337.3" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 339.6 236.5 L 341.6 231.5 L 343.6 236.5 M 340.3 234.8 H 342.9" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [1,2] ACTIVE CYP2D6 VARIANT LOCUS CARD (391.43, 230)   Highlighted Base Pair: U-A */}

            <path d="M391.43 262L422.6 280L391.43 298L360.25 280L391.43 262M391.43 212L422.6 230L391.43 248L360.25 230L391.43 212M391.43 262L391.43 212M422.6 280L422.6 230M391.43 298L391.43 248M360.25 280L360.25 230" fill="none" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.25" className="alert-beacon">

              <path d="M 384.2 227.5 V 232.5 H 387.8 V 227.5" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 390.1 230.0 H 392.7" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 395.0 232.5 L 397.0 227.5 L 399.0 232.5 M 395.7 230.8 H 398.3" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [1,3] (446.85, 294)   Base Pair: A-T */}

            <path d="M446.85 294L478.03 312L446.85 330L415.67 312L446.85 294M446.85 276L478.03 294L446.85 312L415.67 294L446.85 276M446.85 294L446.85 276M478.03 312L478.03 294M446.85 330L446.85 312M415.67 312L415.67 294" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 439.0 296.5 L 441.0 291.5 L 443.0 296.5 M 439.7 294.8 H 442.3" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 445.4 294.0 H 448.2" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 450.6 291.5 H 454.6 M 452.6 291.5 V 296.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [2,0] (225.15, 238)   Base Pair: G-C */}

            <path d="M225.15 230L256.33 248L225.15 266L193.97 248L225.15 230M225.15 220L256.33 238L225.15 256L193.97 238L225.15 220M225.15 230L225.15 220M256.33 248L256.33 238M225.15 266L225.15 256M193.97 248L193.97 238" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 221.5 235.5 H 217.9 V 240.5 H 221.5 V 238.0 H 219.8" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 223.8 238.0 H 226.4" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 232.3 235.5 H 228.7 V 240.5 H 232.3" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [2,1] (280.57, 240)   Base Pair: A-T */}

            <path d="M280.57 262L311.75 280L280.57 298L249.4 280L280.57 262M280.57 222L311.75 240L280.57 258L249.4 240L280.57 222M280.57 262L280.57 222M311.75 280L311.75 240M280.57 298L280.57 258M249.4 280L249.4 240" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 272.8 242.5 L 274.8 237.5 L 276.8 242.5 M 273.5 240.8 H 276.1" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 279.2 240.0 H 282.0" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 284.4 237.5 H 288.4 M 286.4 237.5 V 242.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [2,2] (336, 290)   Base Pair: T-A */}

            <path d="M336 294L367.18 312L336 330L304.82 312L336 294M336 272L367.18 290L336 308L304.82 290L336 272M336 294L336 272M367.18 312L367.18 290M336 330L336 308M304.82 312L304.82 290" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 328.2 287.5 H 332.2 M 330.2 287.5 V 292.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 334.6 290.0 H 337.4" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 339.8 292.5 L 341.8 287.5 L 343.8 292.5 M 340.5 290.8 H 343.1" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [2,3] (391.43, 332)   Base Pair: C-G */}

            <path d="M391.43 326L422.6 344L391.43 362L360.25 344L391.43 326M391.43 314L422.6 332L391.43 350L360.25 332L391.43 314M391.43 326L391.43 314M422.6 344L422.6 332M391.43 362L391.43 350M360.25 344L360.25 332" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 387.8 329.5 H 384.2 V 334.5 H 387.8" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 390.1 332.0 H 392.7" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 398.6 329.5 H 395.0 V 334.5 H 398.6 V 332.0 H 396.9" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [3,0] Far-West (169.72, 238)   Base Pair: T-A */}

            <path d="M169.72 262L200.9 280L169.72 298L138.55 280L169.72 262M169.72 220L200.9 238L169.72 256L138.55 238L169.72 220M169.72 262L169.72 220M200.9 280L200.9 238M169.72 298L169.72 256M138.55 280L138.55 238" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 162.0 235.5 H 166.0 M 164.0 235.5 V 240.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 168.4 238.0 H 171.2" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 173.5 240.5 L 175.5 235.5 L 177.5 240.5 M 174.2 238.8 H 176.8" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [3,1] (225.15, 294)   Base Pair: U-A */}

            <path d="M225.15 294L256.33 312L225.15 330L193.97 312L225.15 294M225.15 276L256.33 294L225.15 312L193.97 294L225.15 276M225.15 294L225.15 276M256.33 312L256.33 294M225.15 330L225.15 312M193.97 312L193.97 294" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 218.0 291.5 V 296.5 H 221.6 V 291.5" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 223.9 294.0 H 226.5" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 228.8 296.5 L 230.8 291.5 L 232.8 296.5 M 229.5 294.8 H 232.1" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [3,2] (280.57, 314)   Base Pair: G-C */}

            <path d="M280.57 326L311.75 344L280.57 362L249.4 344L280.57 326M280.57 296L311.75 314L280.57 332L249.4 314L280.57 296M280.57 326L280.57 296M311.75 344L311.75 314M280.57 362L280.57 332M249.4 344L249.4 314" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 276.9 311.5 H 273.3 V 316.5 H 276.9 V 314.0 H 275.2" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 279.2 314.0 H 281.8" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 287.8 311.5 H 284.2 V 316.5 H 287.8" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Card [3,3] Bottom-South (336, 352)   Base Pair: A-T */}

            <path d="M336 358L367.18 376L336 394L304.82 376L336 358M336 334L367.18 352L336 370L304.82 352L336 334M336 358L336 334M367.18 376L367.18 352M336 394L336 370M304.82 376L304.82 352" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.15">

              <path d="M 328.2 354.5 L 330.2 349.5 L 332.2 354.5 M 328.9 352.8 H 331.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 334.6 352.0 H 337.4" stroke="var(--illos-line,var(--_line))" vectorEffect="non-scaling-stroke"></path>

              <path d="M 339.8 349.5 H 343.8 M 341.8 349.5 V 354.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* ============================================================ */}

            {/* SEQUENCING ROUTING CHANNELS BETWEEN SAMPLE CARDS             */}

            {/* ============================================================ */}

            <path d="M280.57 182L391.43 246L280.57 310L391.43 374" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.85"></path>

            <path d="M557.7 278L446.85 214L336 278L280.57 246L169.72 310" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" strokeDasharray="8 5" opacity="0.85"></path>

            {/* ============================================================ */}

            {/* CONCENTRIC SCANNER RINGS AROUND ACTIVE CYP2D6 CARD (391.43,246) */}

            {/* ============================================================ */}

            <ellipse cx="391.43" cy="246" rx="14.69" ry="8.49" fill="none" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.15" vectorEffect="non-scaling-stroke"></ellipse>

            <ellipse cx="391.43" cy="246" rx="29.39" ry="16.97" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" vectorEffect="non-scaling-stroke"></ellipse>

            <ellipse cx="391.43" cy="246" rx="46.54" ry="26.87" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" vectorEffect="non-scaling-stroke"></ellipse>

            {/* ============================================================ */}

            {/* TOP-RIGHT PHARMACOGENOMICS CLINICAL TELEMETRY HUD PANEL      */}

            {/* ============================================================ */}

            <path d="M391.43 246V136H538.00" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

            {/* Outer PGx Clinical Decision Card (x=542..674, y=88..154) */}

            <rect x="542" y="88" width="132" height="66" fill="none" stroke="var(--illos-line,var(--_line))" strokeWidth="1.2" vectorEffect="non-scaling-stroke"></rect>

            {/* Header Divider Line */}

            <path d="M542 108H674" stroke="var(--illos-line,var(--_line))" strokeWidth="1" vectorEffect="non-scaling-stroke"></path>

            {/* Alert Indicator Square */}

            <rect x="547" y="93" width="9" height="9" fill="var(--illos-alert,var(--_alert))" opacity="0.24" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.2" vectorEffect="non-scaling-stroke"></rect>

            {/* Header Vector Readout: "PGX·CYP2D6" */}

            <g strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="1.1">

              {/* P */}

              <path d="M561 101.5V94.5H564.5L565.5 95.5V97L564.5 98H561" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* G */}

              <path d="M572.5 94.5H568.5V101.5H572.5V98H570.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* X */}

              <path d="M575.5 94.5L579.5 101.5M579.5 94.5L575.5 101.5" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* Dot */}

              <path d="M582.5 97.8V98.4" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              {/* C */}

              <path d="M589.5 94.5H586V101.5H589.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              {/* Y */}

              <path d="M592 94.5L594.2 98L596.4 94.5M594.2 98V101.5" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              {/* P */}

              <path d="M599 101.5V94.5H602.2L603.2 95.5V97L602.2 98H599" stroke="var(--illos-accent,var(--_accent))" vectorEffect="non-scaling-stroke"></path>

              {/* 2 */}

              <path d="M606 95.8L607.2 94.5H609.2L610.4 95.8V97L606 101.5H610.4" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* D */}

              <path d="M613.2 94.5H616L617.4 96V100L616 101.5H613.2Z" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* 6 */}

              <path d="M624 94.5H621L620 95.8V100.2L621 101.5H623.5L624.5 100.2V98.5L623.5 97.5H620" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              {/* *4 Variant Tag in Alert Crimson */}

              <path d="M629.5 95.5V99.5M627.8 96.5L631.2 98.5M631.2 96.5L627.8 98.5M637 94.5L634 99H638.5M637 94.5V101.5" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

            </g>

            {/* Therapeutic Window & Pharmacokinetic Dose-Response Curve inside HUD */}

            <g strokeLinecap="round" strokeLinejoin="round" fill="none">

              {/* Therapeutic Window Band (Dashed Top & Bottom Thresholds) */}

              <path d="M548 121H622" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.9" strokeDasharray="3 2.5" opacity="0.7" vectorEffect="non-scaling-stroke"></path>

              <path d="M548 142H622" stroke="var(--illos-accent,var(--_accent))" strokeWidth="0.9" strokeDasharray="3 2.5" opacity="0.7" vectorEffect="non-scaling-stroke"></path>

              {/* Normal Metabolizer Baseline Curve (Teal) */}

              <path d="M548 146C558 146 564 127 575 127C588 127 598 144 622 146" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.2" vectorEffect="non-scaling-stroke"></path>

              {/* Poor Metabolizer Elevated Toxicity Spike Curve (Crimson) */}

              <path d="M548 146C556 146 562 113 572 113C584 113 594 133 622 138" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.35" vectorEffect="non-scaling-stroke"></path>

              <circle cx="572" cy="113" r="2.1" fill="var(--illos-alert,var(--_alert))"></circle>

              {/* Right Sub-Panel: Rx Capsule Icon + "PM / -50%" Dosing Recommendation */}

              <path d="M628 112V150" stroke="var(--illos-line,var(--_line))" strokeWidth="0.9" vectorEffect="non-scaling-stroke"></path>

              {/* Geometric Therapeutic Capsule Icon */}

              <g transform="translate(649, 122) rotate(-35)">

                <rect x="-8" y="-3.5" width="16" height="7" rx="3.5" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.15" vectorEffect="non-scaling-stroke"></rect>

                <path d="M0 -3.5V3.5" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.15" vectorEffect="non-scaling-stroke"></path>

              </g>

              {/* Readout: "PM · -50%" */}

              <g strokeWidth="1.1">

                {/* P */}

                <path d="M634 146V139.5H637L638 140.5V142L637 143H634" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

                {/* M */}

                <path d="M640.5 146V139.5L643 143L645.5 139.5V146" stroke="var(--illos-alert,var(--_alert))" vectorEffect="non-scaling-stroke"></path>

                {/* -50% Dose Adjustment */}

                <path d="M649 142.8H652M657.5 139.5H654.5V142.2H657L657.8 143.2V145L657 146H654.5M661.2 139.5H663.5L664.3 140.5V145L663.5 146H661.2L660.4 145V140.5Z" stroke="var(--illos-ink,var(--_ink))" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

          </g>

          {/* Reduced-Motion Static Fallback Layer */}

          <g className="still">

            <circle cx="320.48" cy="205.04" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

            <circle cx="389.21" cy="247.28" r="2.6" fill="var(--illos-alert,var(--_alert))"></circle>

            <circle cx="316.05" cy="289.52" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

            <circle cx="391.43" cy="374" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

            <circle cx="504.49" cy="247.28" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

            <circle cx="267.27" cy="253.68" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

            <circle cx="169.72" cy="310" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

            <circle cx="220.88" cy="203" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

          </g>

          {/* Animated Drug–Gene Interaction Packets & Concentric Scanner Pulses */}

          <g className="moving">

            {/* Therapeutic Rx Compound Packets flowing from Drug Molecule into Genomic Array */}

            <g className="rx-pkt0">

              <circle cx="153.18" cy="164" r="2.6" fill="var(--illos-accent,var(--_accent))"></circle>

              <circle cx="153.18" cy="164" r="5.6" fill="var(--illos-accent,var(--_accent))" opacity="0.24"></circle>

            </g>

            <g className="rx-pkt1">

              <circle cx="153.18" cy="164" r="2.6" fill="var(--illos-alert,var(--_alert))"></circle>

              <circle cx="153.18" cy="164" r="5.6" fill="var(--illos-alert,var(--_alert))" opacity="0.24"></circle>

            </g>

            {/* Clinical Decision Telemetry Packet ascending from CYP2D6 U-A Locus to PGx HUD */}

            <g className="hud-pkt">

              <circle cx="391.43" cy="246" r="2.7" fill="var(--illos-alert,var(--_alert))"></circle>

              <circle cx="391.43" cy="246" r="6" fill="var(--illos-alert,var(--_alert))" opacity="0.26"></circle>

            </g>

            {/* Route 0 Flowing Nucleotide Packets (A, G, U) */}

            <g className="r0p0">

              <g className="pf">

                <circle cx="280.57" cy="182" r="2.8" fill="var(--illos-accent,var(--_accent))"></circle>

                <circle cx="280.57" cy="182" r="6" fill="var(--illos-accent,var(--_accent))" opacity="0.22"></circle>

                <path d="M 278.9 173.5 L 280.57 169.0 L 282.2 173.5 M 279.4 172.0 H 281.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            <g className="r0p1">

              <g className="pf">

                <circle cx="280.57" cy="182" r="2.8" fill="var(--illos-accent,var(--_accent))"></circle>

                <circle cx="280.57" cy="182" r="6" fill="var(--illos-accent,var(--_accent))" opacity="0.22"></circle>

                <path d="M 282.2 169.0 H 278.9 V 173.5 H 282.2 V 171.3 H 280.7" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            <g className="r0p2">

              <g className="pf">

                <circle cx="280.57" cy="182" r="2.8" fill="var(--illos-alert,var(--_alert))"></circle>

                <circle cx="280.57" cy="182" r="6" fill="var(--illos-alert,var(--_alert))" opacity="0.24"></circle>

                <path d="M 278.9 169.0 V 173.5 H 282.2 V 169.0" fill="none" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            {/* Route 1 Flowing Complementary Packets (T, C, A) */}

            <g className="r1p0">

              <g className="pf">

                <circle cx="557.7" cy="278" r="2.8" fill="var(--illos-accent,var(--_accent))"></circle>

                <circle cx="557.7" cy="278" r="6" fill="var(--illos-accent,var(--_accent))" opacity="0.22"></circle>

                <path d="M 556.0 269.0 H 559.4 M 557.7 269.0 V 273.5" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            <g className="r1p1">

              <g className="pf">

                <circle cx="557.7" cy="278" r="2.8" fill="var(--illos-accent,var(--_accent))"></circle>

                <circle cx="557.7" cy="278" r="6" fill="var(--illos-accent,var(--_accent))" opacity="0.22"></circle>

                <path d="M 559.3 269.0 H 556.1 V 273.5 H 559.3" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            <g className="r1p2">

              <g className="pf">

                <circle cx="557.7" cy="278" r="2.8" fill="var(--illos-accent,var(--_accent))"></circle>

                <circle cx="557.7" cy="278" r="6" fill="var(--illos-accent,var(--_accent))" opacity="0.22"></circle>

                <path d="M 556.0 273.5 L 557.7 269.0 L 559.4 273.5 M 556.6 272.0 H 558.8" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"></path>

              </g>

            </g>

            {/* Expanding Isometric Scanner Ring 1 */}

            <g className="h0">

              <ellipse cx="391.43" cy="246" rx="14.69" ry="8.49" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="3.9" opacity="0.22" vectorEffect="non-scaling-stroke"></ellipse>

              <ellipse cx="391.43" cy="246" rx="14.69" ry="8.49" fill="none" stroke="var(--illos-accent,var(--_accent))" strokeWidth="1.3" vectorEffect="non-scaling-stroke"></ellipse>

            </g>

            {/* Expanding Isometric Scanner Ring 2 (Staggered) */}

            <g className="h1">

              <ellipse cx="391.43" cy="246" rx="14.69" ry="8.49" fill="none" stroke="var(--illos-alert,var(--_alert))" strokeWidth="3.7" opacity="0.22" vectorEffect="non-scaling-stroke"></ellipse>

              <ellipse cx="391.43" cy="246" rx="14.69" ry="8.49" fill="none" stroke="var(--illos-alert,var(--_alert))" strokeWidth="1.25" vectorEffect="non-scaling-stroke"></ellipse>

            </g>

          </g>

        </svg>
    </div>
  );
}

function PharmaVisual() {
  return (
    <div className="w-full h-full bg-white border overflow-hidden" style={{ borderColor: 'rgba(0, 0, 0, 0.2)' }}>
      <svg 
        className="li-queue" 
        xmlns="http://www.w3.org/2000/svg" 
        width="100%" 
        height="100%" 
        viewBox="0 0 720 460" 
        fill="none" 
        stroke="#2a2a2a" 
        role="img" 
        aria-labelledby="li-queue-t" 
        aria-describedby="li-queue-d"
        preserveAspectRatio="xMidYMid meet"
      >
        <title id="li-queue-t">Pharmacogenomics Analysis Pipeline</title>
        <desc id="li-queue-d">Drug prescriptions move through genomic analysis pipeline, matching medications to patient DNA profiles in real-time.</desc>

        <style>{`
          @scope (svg.li-queue) {
            :scope{stroke:none;--d:var(--illos-dark,0);--g:var(--illos-ground,#ffffff);--ink:var(--illos-ink,#2a2a2a);--accent:var(--illos-accent,#60a5fa);--mute:color-mix(in srgb,var(--ink) 45%,var(--g))}
            path,polygon,ellipse,circle{vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-linejoin:round}
            .top{fill:color-mix(in srgb,var(--ink) calc(var(--d)*10% + (1 - var(--d))* 0%),var(--g))}
            .left{fill:color-mix(in srgb,var(--ink) calc(var(--d)*5% + (1 - var(--d))* 4%),var(--g))}
            .right{fill:color-mix(in srgb,var(--ink) calc(var(--d)*2% + (1 - var(--d))* 9%),var(--g))}
            .recess{fill:color-mix(in srgb,var(--ink) calc(var(--d)*4% + (1 - var(--d))* 6%),var(--g))}
            .ttop{fill:color-mix(in srgb,var(--accent) calc(var(--d)*30% + (1 - var(--d))* 10%),var(--g))}
            .tleft{fill:color-mix(in srgb,var(--accent) calc(var(--d)*22% + (1 - var(--d))* 18%),var(--g))}
            .tright{fill:color-mix(in srgb,var(--accent) calc(var(--d)*16% + (1 - var(--d))* 26%),var(--g))}
            .e,.m,.te,.tem{fill:none;stroke-width:1px}
            .e{stroke:var(--ink)}.m{stroke:var(--mute)}.te{stroke:var(--accent)}
            .tcell{fill:color-mix(in srgb,var(--accent) 75%,var(--g));stroke:var(--accent);stroke-width:1px}
            .tem{stroke:color-mix(in srgb,var(--accent) 45%,var(--g))}
            .d{stroke-dasharray:2 3}
            .dot{fill:var(--ink)}.tdot{fill:var(--accent)}.mdot{fill:var(--mute)}
            .fd{stroke-width:2px}
            .jo{transform-box:fill-box;transform-origin:50% 50%}
            .j0{animation:li-queue_x0 3.2s linear infinite}.j0 .jo{animation:li-queue_o0 3.2s linear infinite}.j0 .jf{animation:li-queue_f0 3.2s linear infinite}
            .j1{animation:li-queue_x1 3.2s linear infinite}.j1 .jo{animation:li-queue_o1 3.2s linear infinite}.j1 .jf{animation:li-queue_f1 3.2s linear infinite}
            .j2{animation:li-queue_x2 3.2s linear infinite}.j2 .jo{animation:li-queue_o2 3.2s linear infinite}.j2 .jf{animation:li-queue_f2 3.2s linear infinite}
            .j3{animation:li-queue_x3 3.2s linear infinite}.j3 .jo{animation:li-queue_o3 3.2s linear infinite}.j3 .jf{animation:li-queue_f3 3.2s linear infinite}
            .j4{animation:li-queue_x4 3.2s linear infinite}.j4 .jo{animation:li-queue_o4 3.2s linear infinite}.j4 .jf{animation:li-queue_f4 3.2s linear infinite}
            .j5{animation:li-queue_x5 3.2s linear infinite}.j5 .jo{animation:li-queue_o5 3.2s linear infinite}.j5 .jf{animation:li-queue_f5 3.2s linear infinite}
            .flash{animation:li-queue_r 3.2s linear infinite}
            .nextlab{animation:li-queue_n 3.2s linear infinite}
            @keyframes li-queue_x0{0%{transform:translate(-197.45px,-114px)}12.52%{transform:translate(-197.45px,-114px);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}22.535%{transform:translate(-226.9px,-131px)}100%{transform:translate(-226.9px,-131px)}}
            @keyframes li-queue_o0{0%{opacity:1;transform:scale(1)}18.779%{opacity:1;transform:scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}22.535%{opacity:0;transform:scale(0.94)}100%{opacity:0;transform:scale(0.94)}}
            @keyframes li-queue_f0{0%{opacity:1}100%{opacity:1}}
            @keyframes li-queue_x1{0%{transform:translate(-131.64px,-76px)}20.188%{transform:translate(-131.64px,-76px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}37.402%{transform:translate(-197.45px,-114px)}62.598%{transform:translate(-197.45px,-114px);animation-timing-function:cubic-bezier(0.77,0,0.175,1)}72.613%{transform:translate(-226.9px,-131px)}100%{transform:translate(-226.9px,-131px)}}
            @keyframes li-queue_o1{0%{opacity:1;transform:scale(1)}68.858%{opacity:1;transform:scale(1);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}72.613%{opacity:0;transform:scale(0.94)}100%{opacity:0;transform:scale(0.94)}}
            @keyframes li-queue_f1{0%{opacity:0}28.247%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}34.507%{opacity:1}100%{opacity:1}}
            @keyframes li-queue_x2{0%{transform:translate(-65.82px,-38px)}21.596%{transform:translate(-65.82px,-38px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}38.811%{transform:translate(-131.64px,-76px)}70.266%{transform:translate(-131.64px,-76px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}87.48%{transform:translate(-197.45px,-114px)}100%{transform:translate(-197.45px,-114px)}}
            @keyframes li-queue_o2{0%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
            @keyframes li-queue_f2{0%{opacity:0}78.326%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}84.585%{opacity:1}100%{opacity:1}}
            @keyframes li-queue_x3{0%{transform:translate(0px,0px)}23.005%{transform:translate(0px,0px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}40.219%{transform:translate(-65.82px,-38px)}71.674%{transform:translate(-65.82px,-38px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}88.889%{transform:translate(-131.64px,-76px)}100%{transform:translate(-131.64px,-76px)}}
            @keyframes li-queue_o3{0%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
            @keyframes li-queue_f3{0%{opacity:0}100%{opacity:0}}
            @keyframes li-queue_x4{0%{transform:translate(25.98px,15px)}28.013%{transform:translate(25.98px,15px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}45.227%{transform:translate(0px,0px)}73.083%{transform:translate(0px,0px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}90.297%{transform:translate(-65.82px,-38px)}100%{transform:translate(-65.82px,-38px)}}
            @keyframes li-queue_o4{0%{opacity:0;transform:scale(0.92)}28.013%{opacity:0;transform:scale(0.92);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}37.402%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
            @keyframes li-queue_f4{0%{opacity:0}100%{opacity:0}}
            @keyframes li-queue_x5{0%{transform:translate(25.98px,15px)}78.091%{transform:translate(25.98px,15px);animation-timing-function:cubic-bezier(0.32,0.72,0,1)}95.305%{transform:translate(0px,0px)}100%{transform:translate(0px,0px)}}
            @keyframes li-queue_o5{0%{opacity:0;transform:scale(0.92)}78.091%{opacity:0;transform:scale(0.92);animation-timing-function:cubic-bezier(0.23,1,0.32,1)}87.48%{opacity:1;transform:scale(1)}100%{opacity:1;transform:scale(1)}}
            @keyframes li-queue_f5{0%{opacity:0}100%{opacity:0}}
            @keyframes li-queue_r{0%{opacity:0}22.535%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}25.039%{opacity:1;animation-timing-function:ease}40.689%{opacity:0}72.613%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}75.117%{opacity:1;animation-timing-function:ease}90.767%{opacity:0}100%{opacity:0}}
            @keyframes li-queue_n{0%{opacity:1}10.642%{opacity:1;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}14.397%{opacity:0}30.829%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}38.654%{opacity:1}60.72%{opacity:1;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}64.476%{opacity:0}80.908%{opacity:0;animation-timing-function:cubic-bezier(0.23,1,0.32,1)}88.732%{opacity:1}100%{opacity:1}}
            @media (prefers-reduced-motion: reduce){.j0{transform:translate(-197.45px,-114px)}.j0 .jo{opacity:1;transform:none}.j0 .jf{opacity:1}.j1{transform:translate(-131.64px,-76px)}.j1 .jo{opacity:1;transform:none}.j1 .jf{opacity:0}.j2{transform:translate(-65.82px,-38px)}.j2 .jo{opacity:1;transform:none}.j2 .jf{opacity:0}.j3{transform:translate(0px,0px)}.j3 .jo{opacity:1;transform:none}.j3 .jf{opacity:0}.j4 .jo{opacity:0}.j5 .jo{opacity:0}.flash{opacity:0}}
            *{animation-iteration-count:infinite!important;animation-fill-mode:both!important;animation-play-state:running!important}
            @media (prefers-reduced-motion: reduce){*{animation:none!important}}
          }
        `}</style>

        <polygon className="right" points="321.65,100.5 321.37,102.16 320.54,103.75 319.18,105.21 317.35,106.5 230.75,156.5 228.52,157.56 225.98,158.34 223.22,158.82 220.35,158.99 220.35,266.99 223.22,266.82 225.98,266.34 228.52,265.56 230.75,264.5 317.35,214.5 319.18,213.21 320.54,211.75 321.37,210.16 321.65,208.5"/>
        <polygon className="left" points="220.35,158.99 217.49,158.82 214.73,158.34 212.19,157.56 209.96,156.5 132.02,111.5 130.19,110.21 128.83,108.75 128,107.16 127.72,105.5 127.72,213.5 128,215.16 128.83,216.75 130.19,218.21 132.02,219.5 209.96,264.5 212.19,265.56 214.73,266.34 217.49,266.82 220.35,266.99"/>
        <polygon className="top" points="218.62,49.5 220.85,48.44 223.39,47.66 226.15,47.18 229.01,47.01 231.88,47.18 234.64,47.66 237.18,48.44 239.41,49.5 317.35,94.5 319.18,95.79 320.54,97.25 321.37,98.84 321.65,100.5 321.37,102.16 320.54,103.75 319.18,105.21 317.35,106.5 230.75,156.5 228.52,157.56 225.98,158.34 223.22,158.82 220.35,158.99 217.49,158.82 214.73,158.34 212.19,157.56 209.96,156.5 132.02,111.5 130.19,110.21 128.83,108.75 128,107.16 127.72,105.5 128,103.84 128.83,102.25 130.19,100.79 132.02,99.5"/>
        <path className="e" d="M218.62 49.5L220.85 48.44L223.39 47.66L226.15 47.18L229.01 47.01L231.88 47.18L234.64 47.66L237.18 48.44L239.41 49.5L317.35 94.5L319.18 95.79L320.54 97.25L321.37 98.84L321.65 100.5L321.37 102.16L320.54 103.75L319.18 105.21L317.35 106.5L230.75 156.5L228.52 157.56L225.98 158.34L223.22 158.82L220.35 158.99L217.49 158.82L214.73 158.34L212.19 157.56L209.96 156.5L132.02 111.5L130.19 110.21L128.83 108.75L128 107.16L127.72 105.5L128 103.84L128.83 102.25L130.19 100.79L132.02 99.5ZM321.65 208.5L321.37 210.16L320.54 211.75L319.18 213.21L317.35 214.5L230.75 264.5L228.52 265.56L225.98 266.34L223.22 266.82L220.35 266.99L217.49 266.82L214.73 266.34L212.19 265.56L209.96 264.5L132.02 219.5L130.19 218.21L128.83 216.75L128 215.16L127.72 213.5M321.65 100.5L321.65 208.5M127.72 105.5L127.72 213.5"/>

        <polygon className="recess" points="251.53,206.5 251.71,204.84 252.23,203.1 253.05,201.38 254.13,199.8 255.38,198.48 256.73,197.5 291.37,177.5 292.71,176.93 293.97,176.8 295.04,177.14 295.87,177.9 296.39,179.05 296.56,180.5 296.56,208.5 296.39,210.16 295.87,211.9 295.04,213.62 293.97,215.2 292.71,216.52 291.37,217.5 256.73,237.5 255.38,238.07 254.13,238.2 253.05,237.86 252.23,237.1 251.71,235.95 251.53,234.5"/>
        <path className="e" d="M251.53 206.5L251.71 204.84L252.23 203.1L253.05 201.38L254.13 199.8L255.38 198.48L256.73 197.5L291.37 177.5L292.71 176.93L293.97 176.8L295.04 177.14L295.87 177.9L296.39 179.05L296.56 180.5L296.56 208.5L296.39 210.16L295.87 211.9L295.04 213.62L293.97 215.2L292.71 216.52L291.37 217.5L256.73 237.5L255.38 238.07L254.13 238.2L253.05 237.86L252.23 237.1L251.71 235.95L251.53 234.5Z"/>

        <path className="m" d="M255 201.5L292.23 180"/>

        <ellipse className="m" cx="229.01" cy="58.5" rx="3.67" ry="2.12"/>
        <ellipse className="m" cx="301.76" cy="100.5" rx="3.67" ry="2.12"/>
        <ellipse className="m" cx="147.61" cy="105.5" rx="3.67" ry="2.12"/>
        <ellipse className="m" cx="220.35" cy="147.5" rx="3.67" ry="2.12"/>

        <ellipse className="e" cx="181.38" cy="106" rx="19.6" ry="11.31"/>
        <ellipse className="e" cx="221.22" cy="131" rx="8.57" ry="4.95"/>
        <ellipse className="dot flash" cx="221.22" cy="131" rx="4.29" ry="2.47"/>

        <polygon className="recess" points="237.68,196.5 237.01,196.73 236.45,196.62 236.07,196.19 235.94,195.5 235.94,181.5 236.07,180.66 236.45,179.79 237.01,179.03 237.68,178.5 267.12,161.5 267.78,161.27 268.34,161.38 268.72,161.81 268.85,162.5 268.85,176.5 268.72,177.34 268.34,178.21 267.78,178.97 267.12,179.5"/>

        <path className="m" d="M223.82 54.5L224.93 53.97L226.2 53.58L227.58 53.34L229.01 53.26L230.45 53.34L231.83 53.58L233.1 53.97L234.21 54.5L308.69 97.5L309.6 98.14L310.28 98.88L310.7 99.67L310.84 100.5L310.7 101.33L310.28 102.12L309.6 102.86L308.69 103.5L225.55 151.5L224.44 152.03L223.17 152.42L221.79 152.66L220.35 152.74L218.92 152.66L217.54 152.42L216.27 152.03L215.16 151.5L140.68 108.5L139.77 107.86L139.09 107.12L138.67 106.33L138.53 105.5L138.67 104.67L139.09 103.88L139.77 103.14L140.68 102.5ZM235.08 67L278.38 92M227.28 71.5L270.58 96.5M219.49 76L262.79 101M211.69 80.5L255 105.5M203.9 85L247.2 110M171.86 100.5L190.91 111.5M190.91 100.5L171.86 111.5M132.02 197.5L209.96 242.5M133.75 180.5L164.06 198M133.75 172.5L164.06 190M133.75 164.5L164.06 182M133.75 156.5L164.06 174M133.75 148.5L164.06 166M133.75 140.5L164.06 158M133.75 132.5L164.06 150M133.75 124.5L164.06 142M181.64 154.95L182.86 164.05L184.07 160.55L185.28 165.45L186.49 157.75M190.62 160.13L193.04 161.53L194.25 163.63L194.25 169.23L193.04 169.93L190.62 168.53L189.4 166.43L189.4 160.83L190.62 160.13M194.25 163.63L189.4 166.43M200.8 174.41L200.8 166.01L197.16 169.51L202.01 172.31M191.78 207L191.78 201M233.34 254L231.36 254.69L229.67 254.36L228.54 253.07L228.15 251L228.15 173L228.54 170.48L229.67 167.88L231.36 165.6L233.34 164L314.75 117L316.74 116.31L318.43 116.64L319.55 117.93L319.95 120L319.95 198L319.55 200.52L318.43 203.12L316.74 205.4L314.75 207ZM241.14 188.5L241.14 181.3L244.26 179.5L245.3 180.1L245.3 181.3L244.26 183.1L241.14 184.9M243.22 183.7L245.3 186.1M247.79 177.46L247.79 183.46L248.83 184.06L250.91 182.86L251.95 181.06L251.95 175.06M254.44 180.82L254.44 173.62L258.6 178.42L258.6 171.22M235.51 237.75L235.51 213.75M243.3 233.25L243.3 209.25M304.79 197.75L304.79 173.75M312.59 193.25L312.59 169.25"/>
        <path className="e" d="M229.01 56.5L229.01 60.5M301.76 98.5L301.76 102.5M147.61 103.5L147.61 107.5M220.35 145.5L220.35 149.5M176.19 165L175.52 164.47L174.96 163.71L174.59 162.84L174.46 162L174.46 148L174.59 147.31L174.96 146.88L175.52 146.77L176.19 147L207.36 165L208.03 165.53L208.59 166.29L208.96 167.16L209.1 168L209.1 182L208.96 182.69L208.59 183.12L208.03 183.23L207.36 183ZM196.11 210.5L195.53 207.67L193.94 204.92L191.78 203L189.61 202.42L188.03 203.33L187.45 205.5L188.03 208.33L189.61 211.08L191.78 213L193.94 213.58L195.53 212.67ZM236.38 245.25L236.09 244.17L235.29 243.71L234.21 244L233.13 244.96L232.34 246.33L232.05 247.75L232.34 248.83L233.13 249.29L234.21 249L235.29 248.04L236.09 246.67ZM236.38 169.25L236.09 168.17L235.29 167.71L234.21 168L233.13 168.96L232.34 170.33L232.05 171.75L232.34 172.83L233.13 173.29L234.21 173L235.29 172.04L236.09 170.67ZM316.05 199.25L315.76 198.17L314.97 197.71L313.89 198L312.8 198.96L312.01 200.33L311.72 201.75L312.01 202.83L312.8 203.29L313.89 203L314.97 202.04L315.76 200.67ZM316.05 123.25L315.76 122.17L314.97 121.71L313.89 122L312.8 122.96L312.01 124.33L311.72 125.75L312.01 126.83L312.8 127.29L313.89 127L314.97 126.04L315.76 124.67ZM237.68 196.5L237.01 196.73L236.45 196.62L236.07 196.19L235.94 195.5L235.94 181.5L236.07 180.66L236.45 179.79L237.01 179.03L237.68 178.5L267.12 161.5L267.78 161.27L268.34 161.38L268.72 161.81L268.85 162.5L268.85 176.5L268.72 177.34L268.34 178.21L267.78 178.97L267.12 179.5ZM283.05 161.3L282.78 160.26L282.02 159.82L280.98 160.1L279.94 161.02L279.18 162.34L278.9 163.7L279.18 164.74L279.94 165.18L280.98 164.9L282.02 163.98L282.78 162.66ZM291.72 156.3L291.44 155.26L290.68 154.82L289.64 155.1L288.6 156.02L287.84 157.34L287.56 158.7L287.84 159.74L288.6 160.18L289.64 159.9L290.68 158.98L291.44 157.66ZM300.38 151.3L300.1 150.26L299.34 149.82L298.3 150.1L297.26 151.02L296.5 152.34L296.22 153.7L296.5 154.74L297.26 155.18L298.3 154.9L299.34 153.98L300.1 152.66Z"/>

        <polygon className="right" points="591.29,377 591.1,378.1 590.54,379.16 589.63,380.14 588.42,381 543.38,407 541.9,407.7 540.2,408.23 538.37,408.55 536.45,408.66 536.45,422.66 538.37,422.55 540.2,422.23 541.9,421.7 543.38,421 588.42,395 589.63,394.14 590.54,393.16 591.1,392.1 591.29,391"/>
        <polygon className="left" points="536.45,408.66 534.54,408.55 532.7,408.23 531.01,407.7 529.53,407 251.53,246.5 250.31,245.64 249.41,244.66 248.85,243.6 248.66,242.5 248.66,256.5 248.85,257.6 249.41,258.66 250.31,259.64 251.53,260.5 529.53,421 531.01,421.7 532.7,422.23 534.54,422.55 536.45,422.66"/>
        <polygon className="top" points="296.56,212.5 298.05,211.8 299.74,211.27 301.58,210.95 303.49,210.84 305.4,210.95 307.24,211.27 308.94,211.8 310.42,212.5 588.42,373 589.63,373.86 590.54,374.84 591.1,375.9 591.29,377 591.1,378.1 590.54,379.16 589.63,380.14 588.42,381 543.38,407 541.9,407.7 540.2,408.23 538.37,408.55 536.45,408.66 534.54,408.55 532.7,408.23 531.01,407.7 529.53,407 251.53,246.5 250.31,245.64 249.41,244.66 248.85,243.6 248.66,242.5 248.85,241.4 249.41,240.34 250.31,239.36 251.53,238.5"/>
        <path className="e" d="M296.56 212.5L298.05 211.8L299.74 211.27L301.58 210.95L303.49 210.84L305.4 210.95L307.24 211.27L308.94 211.8L310.42 212.5L588.42 373L589.63 373.86L590.54 374.84L591.1 375.9L591.29 377L591.1 378.1L590.54 379.16L589.63 380.14L588.42 381L543.38 407L541.9 407.7L540.2 408.23L538.37 408.55L536.45 408.66L534.54 408.55L532.7 408.23L531.01 407.7L529.53 407L251.53 246.5L250.31 245.64L249.41 244.66L248.85 243.6L248.66 242.5L248.85 241.4L249.41 240.34L250.31 239.36L251.53 238.5ZM591.29 391L591.1 392.1L590.54 393.16L589.63 394.14L588.42 395L543.38 421L541.9 421.7L540.2 422.23L538.37 422.55L536.45 422.66L534.54 422.55L532.7 422.23L531.01 421.7 L529.53 421L251.53 260.5L250.31 259.64L249.41 258.66L248.85 257.6L248.66 256.5M591.29 377L591.29 391M248.66 242.5L248.66 256.5"/>

        <path className="m" d="M310.42 218.5L261.92 246.5M323.41 226L274.91 254M336.4 233.5L287.9 261.5M349.39 241L300.89 269M362.38 248.5L313.89 276.5M375.37 256L326.88 284M388.36 263.5L339.87 291.5M401.35 271L352.86 299M414.34 278.5L365.85 306.5M427.33 286L378.84 314M440.32 293.5L391.83 321.5M453.32 301L404.82 329M466.31 308.5L417.81 336.5M479.3 316L430.8 344M492.29 323.5L443.79 351.5M505.28 331L456.78 359M518.27 338.5L469.77 366.5M531.26 346L482.76 374M544.25 353.5L495.75 381.5M557.24 361L508.74 389M570.23 368.5L521.73 396.5"/>
        <path className="m fd" d="M258.46 257.5h0M285.31 273h0M312.15 288.5h0M339 304h0M365.85 319.5h0M392.69 335h0M419.54 350.5h0M446.39 366h0M473.23 381.5h0M500.08 397h0M526.93 412.5h0M584.95 390h0M546.85 412h0"/>

        <g className="j j0"><g className="jo"><polygon className="right" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="left" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="top" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="e" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="m" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/><g className="jf"><polygon className="tright" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="tleft" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="ttop" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="te" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36 L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="tem" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/></g></g></g>

        <g className="j j1"><g className="jo"><polygon className="right" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="left" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="top" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="e" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="m" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/><g className="jf"><polygon className="tright" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="tleft" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="ttop" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="te" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="tem" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/></g></g></g>

        <g className="j j2"><g className="jo"><polygon className="right" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="left" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="top" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="e" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="m" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/><g className="jf"><polygon className="tright" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="tleft" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="ttop" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="te" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="tem" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/></g></g></g>

        <g className="j j3"><g className="jo"><polygon className="right" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="left" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="top" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="e" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="m" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/><g className="jf"><polygon className="tright" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="tleft" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="ttop" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="te" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="tem" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/></g></g></g>

        <g className="j j4"><g className="jo"><polygon className="right" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="left" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="top" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="e" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="m" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/><g className="jf"><polygon className="tright" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="tleft" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="ttop" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="te" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="tem" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/></g></g></g>

        <g className="j j5"><g className="jo"><polygon className="right" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="left" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="top" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="e" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="m" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/><g className="jf"><polygon className="tright" points="543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 512.21,381.24 513.64,381.16 515.02,380.92 516.29,380.53 517.4,380 541.65,366 542.56,365.36 543.24,364.62 543.66,363.83 543.8,363"/><polygon className="tleft" points="512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.61,363 480.75,363.83 481.17,364.62 481.85,365.36 482.76,366 507.01,380 508.12,380.53 509.39,380.92 510.77,381.16 512.21,381.24"/><polygon className="ttop" points="507.01,316 508.12,315.47 509.39,315.08 510.77,314.84 512.21,314.76 513.64,314.84 515.02,315.08 516.29,315.47 517.4,316 541.65,330 542.56,330.64 543.24,331.38 543.66,332.17 543.8,333 543.66,333.83 543.24,334.62 542.56,335.36 541.65,336 517.4,350 516.29,350.53 515.02,350.92 513.64,351.16 512.21,351.24 510.77,351.16 509.39,350.92 508.12,350.53 507.01,350 482.76,336 481.85,335.36 481.17,334.62 480.75,333.83 480.61,333 480.75,332.17 481.17,331.38 481.85,330.64 482.76,330"/><path className="te" d="M507.01 316L508.12 315.47L509.39 315.08L510.77 314.84L512.21 314.76L513.64 314.84L515.02 315.08L516.29 315.47L517.4 316L541.65 330L542.56 330.64L543.24 331.38L543.66 332.17L543.8 333L543.66 333.83L543.24 334.62L542.56 335.36L541.65 336L517.4 350L516.29 350.53L515.02 350.92L513.64 351.16L512.21 351.24L510.77 351.16L509.39 350.92L508.12 350.53L507.01 350L482.76 336L481.85 335.36L481.17 334.62L480.75 333.83L480.61 333L480.75 332.17L481.17 331.38L481.85 330.64L482.76 330ZM543.8 363L543.66 363.83L543.24 364.62L542.56 365.36L541.65 366L517.4 380L516.29 380.53L515.02 380.92L513.64 381.16L512.21 381.24L510.77 381.16L509.39 380.92L508.12 380.53L507.01 380L482.76 366L481.85 365.36L481.17 364.62L480.75 363.83L480.61 363M543.8 333L543.8 363M480.61 333L480.61 363"/><path className="tem" d="M500.08 326L524.33 340M484.49 349L505.28 361M484.49 357L496.62 364M536.45 361L536.45 347M530.39 364.5L530.39 350.5M524.33 368L524.33 354"/></g></g></g>

        <g className="nextlab"><g className="lab"><circle className="tdot" cx="339" cy="219" r="1.75"/><path className="te" d="M339 219V185H620"/><path className="te" d="M628 188.6L628 181.4L632.8 188.6L632.8 181.4M640.48 181.4L635.68 181.4L635.68 188.6L640.48 188.6M635.68 185L639.28 185M643.36 181.4L648.16 188.6M648.16 181.4L643.36 188.6M651.04 181.4L655.84 181.4M653.44 181.4L653.44 188.6"/></g></g>

        {/* Pharmacogenomics Drug Labels - Layer on top */}
        <g className="pharma-labels" style={{pointerEvents: 'none'}}>
          {/* Drug names on packages - positioned to be visible */}
          <text x="315" y="335" textAnchor="middle" style={{fontSize: '7px', fontFamily: 'monospace', fontWeight: '600', fill: '#1daf9c'}}>WARFARIN</text>
          <text x="315" y="343" textAnchor="middle" style={{fontSize: '5px', fontFamily: 'monospace', fill: '#16645a', opacity: 0.8}}>CYP2C9*2</text>
          
          <text x="380" y="358" textAnchor="middle" style={{fontSize: '7px', fontFamily: 'monospace', fontWeight: '600', fill: '#1daf9c'}}>SIMVASTATIN</text>
          <text x="380" y="366" textAnchor="middle" style={{fontSize: '5px', fontFamily: 'monospace', fill: '#16645a', opacity: 0.8}}>SLCO1B1</text>
          
          <text x="445" y="381" textAnchor="middle" style={{fontSize: '7px', fontFamily: 'monospace', fontWeight: '600', fill: '#1daf9c'}}>CLOPIDOGREL</text>
          <text x="445" y="389" textAnchor="middle" style={{fontSize: '5px', fontFamily: 'monospace', fill: '#16645a', opacity: 0.8}}>CYP2C19</text>
          
          {/* Gene Analysis Labels */}
          <text x="180" y="118" textAnchor="middle" style={{fontSize: '6px', fontFamily: 'monospace', fill: '#2a2a2a', opacity: 0.6}}>ANALYZING DNA</text>
          <text x="221" y="145" textAnchor="middle" style={{fontSize: '6px', fontFamily: 'monospace', fontWeight: '600', fill: '#1daf9c'}}>MATCH FOUND ✓</text>
          
          {/* Gene Markers */}
          <text x="145" y="102" style={{fontSize: '6px', fontFamily: 'monospace', fill: '#1daf9c', opacity: 0.7}}>TPMT</text>
          <text x="225" y="55" style={{fontSize: '6px', fontFamily: 'monospace', fill: '#1daf9c', opacity: 0.7}}>CYP3A4</text>
          <text x="300" y="98" style={{fontSize: '6px', fontFamily: 'monospace', fill: '#1daf9c', opacity: 0.7}}>VKORC1</text>
          
          {/* Pipeline Status */}
          <text x="275" y="225" textAnchor="middle" style={{fontSize: '5.5px', fontFamily: 'monospace', fill: '#2a2a2a', opacity: 0.5}}>Genomic Analysis Pipeline</text>
        </g>

        {/* DNA Helix Icon */}
        <g className="dna-helix" transform="translate(170, 92)" opacity="0.6">
          <circle cx="0" cy="0" r="1.8" fill="#1daf9c"/>
          <circle cx="0" cy="6" r="1.8" fill="#1daf9c"/>
          <circle cx="0" cy="12" r="1.8" fill="#1daf9c"/>
          <line x1="0" y1="0" x2="0" y2="12" stroke="#1daf9c" strokeWidth="0.8"/>
          <circle cx="8" cy="3" r="1.8" fill="#1daf9c"/>
          <circle cx="8" cy="9" r="1.8" fill="#1daf9c"/>
          <line x1="8" y1="3" x2="8" y2="9" stroke="#1daf9c" strokeWidth="0.8"/>
          <line x1="0" y1="0" x2="8" y2="3" stroke="#1daf9c" strokeWidth="0.6" strokeDasharray="1,1"/>
          <line x1="0" y1="6" x2="8" y2="9" stroke="#1daf9c" strokeWidth="0.6" strokeDasharray="1,1"/>
          <line x1="0" y1="12" x2="8" y2="15" stroke="#1daf9c" strokeWidth="0.6" strokeDasharray="1,1"/>
        </g>

        <g className="lab"><circle className="dot" cx="539.92" cy="337" r="1.75"/><path className="e" d="M539.92 337H620"/><path className="e" d="M628 333.4L629.2 340.6L630.4 337L631.6 340.6L632.8 333.4M635.68 340.6L635.68 335.8L638.08 333.4L640.48 335.8L640.48 340.6M635.68 337.6L640.48 337.6M644.56 333.4L646.96 333.4M645.76 333.4L645.76 340.6M644.56 340.6L646.96 340.6M651.04 333.4L655.84 333.4M653.44 333.4L653.44 340.6M659.92 333.4L662.32 333.4M661.12 333.4L661.12 340.6M659.92 340.6L662.32 340.6M666.4 340.6L666.4 333.4L671.2 340.6L671.2 333.4M678.88 334.6L677.68 333.4L675.28 333.4L674.08 334.6L674.08 339.4L675.28 340.6L677.68 340.6L678.88 339.4L678.88 337L676.48 337M689.44 334.6L690.64 333.4L693.04 333.4L694.24 334.6L694.24 335.8L693.04 337L691.84 337M693.04 337L694.24 338.2L694.24 339.4L693.04 340.6L690.64 340.6L689.44 339.4"/></g>

        {/* Drug Labels on Packages */}
        <g className="drug-labels" style={{fontSize: '7px', fontFamily: 'monospace', fill: 'var(--accent)'}}>
          <text x="512" y="340" textAnchor="middle">WARFARIN</text>
          <text x="512" y="348" textAnchor="middle" style={{fontSize: '5px', opacity: 0.6}}>CYP2C9</text>
        </g>

        {/* DNA Helix Icon */}
        <g className="dna-icon" transform="translate(170, 95)">
          <circle cx="0" cy="0" r="2" className="tdot"/>
          <circle cx="0" cy="6" r="2" className="tdot"/>
          <circle cx="0" cy="12" r="2" className="tdot"/>
          <line x1="0" y1="0" x2="0" y2="12" className="te" strokeWidth="0.5"/>
          <circle cx="8" cy="3" r="2" className="tdot"/>
          <circle cx="8" cy="9" r="2" className="tdot"/>
          <line x1="8" y1="3" x2="8" y2="9" className="te" strokeWidth="0.5"/>
          <line x1="0" y1="0" x2="8" y2="3" className="te" strokeWidth="0.5" strokeDasharray="1,1"/>
          <line x1="0" y1="6" x2="8" y2="9" className="te" strokeWidth="0.5" strokeDasharray="1,1"/>
        </g>

        <g className="lab"><circle className="dot" cx="300.03" cy="130.5" r="1.75"/><path className="e" d="M300.03 130.5H620"/><path className="e" d="M628 126.9L629.2 134.1L630.4 130.5L631.6 134.1L632.8 126.9M636.88 126.9L639.28 126.9L640.48 128.1L640.48 132.9L639.28 134.1L636.88 134.1L635.68 132.9L635.68 128.1L636.88 126.9M643.36 134.1L643.36 126.9L646.96 126.9L648.16 128.1L648.16 129.3L646.96 130.5L643.36 130.5M645.76 130.5L648.16 134.1M651.04 126.9L651.04 134.1M655.84 126.9L651.04 131.7M652.84 130.5L655.84 134.1M663.52 126.9L658.72 126.9L658.72 134.1L663.52 134.1M658.72 130.5L662.32 130.5M666.4 134.1L666.4 126.9L670 126.9L671.2 128.1L671.2 129.3L670 130.5L666.4 130.5M668.8 130.5L671.2 134.1"/></g>
        
        {/* Additional Gene Markers */}
        <g className="gene-markers" style={{fontSize: '6px', fontFamily: 'monospace'}}>
          <text x="145" y="102" className="te" opacity="0.7">TPMT</text>
          <text x="225" y="55" className="te" opacity="0.7">SLCO1B1</text>
          <text x="300" y="98" className="te" opacity="0.7">CYP3A4</text>
        </g>
        
        {/* Processing Status Labels */}
        <g className="status-labels" style={{fontSize: '5.5px', fontFamily: 'monospace', fill: 'var(--mute)'}}>
          <text x="181" y="120" textAnchor="middle">ANALYZING</text>
          <text x="221" y="145" textAnchor="middle" className="te">MATCH FOUND</text>
        </g>
      </svg>
    </div>
  );
}

function SecurityVisual() {
  return (
    <div className="w-full h-full bg-white border overflow-hidden" style={{ borderColor: 'rgba(0, 0, 0, 0.2)' }}>
      <svg className="cyb-dna-system" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 720 460" fill="none" role="img" aria-labelledby="cyb-dna-system-t" preserveAspectRatio="xMidYMid meet">

        <title id="cyb-dna-system-t">Cybernetic DNA Closed-Loop Sequencer &amp; Control System</title>

        <defs>

          <clipPath id="cyb-system-strand-clip">

            <rect x="64" y="138" width="592" height="184" />

          </clipPath>

        </defs>

        <style>{`

          @scope (svg.cyb-dna-system) {

            :scope {

              --_ground: #ffffff;

              --_ink: #2a2a2a;

              --_ramp-1: #3b82f6;

              --_ramp-2: #60a5fa;

              --_ramp-3: #93c5fd;

              --_ramp-4: #dbeafe;

              --_mark: #60a5fa;

              --_spark: #1e40af;

            }

            @media (prefers-color-scheme: dark) {

              :scope {

                --_ground: #101112;

                --_ink: #dadadc;

                --_ramp-1: #93c5fd;

                --_ramp-2: #60a5fa;

                --_ramp-3: #3b82f6;

                --_ramp-4: #1e3a8a;

                --_mark: #60a5fa;

                --_spark: #ffffff;

              }

            }

            :scope {

              stroke: none;

              --g: var(--illos-ground, var(--_ground));

              --k: var(--illos-ink, var(--_ink));

            }

            /* Strict rectilinear cybernetic styling */

            path, rect, line, polyline {

              stroke-linecap: square;

              stroke-linejoin: miter;

            }

            .sc {

              fill: none;

              stroke: rgb(from color-mix(in srgb, var(--illos-ramp-4, var(--_ramp-4)) 18%, var(--g)) r g b / clamp(.33, (r + g + b)/382.5, 1));

              stroke-width: .8;

            }

            .gr {

              fill: none;

              stroke: rgb(from color-mix(in srgb, var(--k) 9%, var(--g)) r g b / clamp(.67, (r + g + b)/382.5, 1));

              stroke-width: 1;

            }

            /* 4-tier DNA helix & base-pair rungs */

            .b0, .b1, .b2, .b3 { fill: none; stroke-dasharray: 7 2.4; }

            .b0 { stroke: var(--illos-ramp-1, var(--_ramp-1)); }

            .b1 { stroke: var(--illos-ramp-2, var(--_ramp-2)); }

            .b2 { stroke: var(--illos-ramp-3, var(--_ramp-3)); }

            .b3 { stroke: var(--illos-ramp-4, var(--_ramp-4)); opacity: .55; }

            .rung-at {

              fill: none;

              stroke: var(--illos-ramp-2, var(--_ramp-2));

              stroke-width: 1.55;

            }

            .rung-gc {

              fill: none;

              stroke: var(--illos-ramp-3, var(--_ramp-3));

              stroke-width: 1.85;

            }

            .base-tick {

              fill: none;

              stroke: var(--illos-ramp-1, var(--_ramp-1));

              stroke-width: 1.25;

            }

            .sp {

              fill: none;

              stroke: var(--illos-spark, var(--_spark));

              stroke-width: 1.4;

              opacity: .9;

            }

            /* Cybernetic hardware, buses & feedback loop */

            .bus-main {

              fill: none;

              stroke: var(--illos-mark, var(--_mark));

              stroke-width: 1.4;

            }

            .bus-sub {

              fill: none;

              stroke: var(--illos-mark, var(--_mark));

              stroke-width: 1.1;

              stroke-dasharray: 4 3;

            }

            .bus-signal {

              fill: none;

              stroke: var(--illos-ramp-3, var(--_ramp-3));

              stroke-width: 1.8;

            }

            .bx {

              fill: var(--g);

              stroke: var(--illos-mark, var(--_mark));

              stroke-width: 1.3;

            }

            .bx-accent {

              fill: var(--g);

              stroke: var(--illos-ramp-2, var(--_ramp-2));

              stroke-width: 1.4;

            }

            .dot { fill: var(--illos-mark, var(--_mark)); }

            .dot-hot { fill: var(--illos-ramp-3, var(--_ramp-3)); }

            .cf { fill: var(--illos-mark, var(--_mark)); }

            .ct {

              fill: none;

              stroke: var(--g);

              stroke-width: 1.25;

              stroke-linecap: round;

              stroke-linejoin: round;

            }

            .tx {

              fill: none;

              stroke: var(--illos-mark, var(--_mark));

              stroke-width: 1.1;

              stroke-linecap: round;

              stroke-linejoin: round;

            }

            /* Slow 18s cybernetic strand progression & telemetry pulses */

            @keyframes cyb-sys-scroll {

              0%   { transform: translateX(-168px); }

              100% { transform: translateX(0px); }

            }

            @keyframes cyb-sys-pulse {

              0%, 100% { opacity: 0.35; }

              50%      { opacity: 1; }

            }

            @keyframes cyb-sys-loop {

              0%, 100% { opacity: 0.45; }

              50%      { opacity: 1; }

            }

            .cyb-sys-track {

              animation: cyb-sys-scroll 18s linear infinite;

              will-change: transform;

            }

            .cyb-sys-sparks {

              animation: cyb-sys-pulse 6s ease-in-out infinite;

            }

            .cyb-sys-feedback {

              animation: cyb-sys-loop 9s ease-in-out infinite;

            }

            @media (prefers-reduced-motion: reduce) {

              .cyb-sys-track, .cyb-sys-sparks, .cyb-sys-feedback {

                animation: none !important;

              }

            }

          }

        `}</style>

        

        <path className="sc" d="M4 0V460M11 0V460M18 0V460M25 0V460M32 0V460M39 0V460M46 0V460M53 0V460M60 0V460M67 0V460M74 0V460M81 0V460M88 0V460M95 0V460M102 0V460M109 0V460M116 0V460M123 0V460M130 0V460M137 0V460M144 0V460M151 0V460M158 0V460M165 0V460M172 0V460M179 0V460M186 0V460M193 0V460M200 0V460M207 0V460M214 0V460M221 0V460M228 0V460M235 0V460M242 0V460M249 0V460M256 0V460M263 0V460M270 0V460M277 0V460M284 0V460M291 0V460M298 0V460M305 0V460M312 0V460M319 0V460M326 0V460M333 0V460M340 0V460M347 0V460M354 0V460M361 0V460M368 0V460M375 0V460M382 0V460M389 0V460M396 0V460M403 0V460M410 0V460M417 0V460M424 0V460M431 0V460M438 0V460M445 0V460M452 0V460M459 0V460M466 0V460M473 0V460M480 0V460M487 0V460M494 0V460M501 0V460M508 0V460M515 0V460M522 0V460M529 0V460M536 0V460M543 0V460M550 0V460M557 0V460M564 0V460M571 0V460M578 0V460M585 0V460M592 0V460M599 0V460M606 0V460M613 0V460M620 0V460M627 0V460M634 0V460M641 0V460M648 0V460M655 0V460M662 0V460M669 0V460M676 0V460M683 0V460M690 0V460M697 0V460M704 0V460M711 0V460M718 0V460" />

        <path className="gr" d="M0 0V460M96 0V460M192 0V460M288 0V460M384 0V460M480 0V460M576 0V460M672 0V460M0 0H720M0 96H720M0 192H720M0 288H720M0 384H720" />

        

        <g className="cyb-sys-feedback">

          

          <path className="bus-main" d="M144 150V114H240V96M336 150V114H432V96M528 150V114H576V96" />

          

          <path className="bus-sub" d="M576 364V396H144V310M360 396V364M468 396V364" />

          

          <path className="bus-signal" d="M64 230H656" />

          

          <circle className="dot" cx="144" cy="114" r="2.2" />

          <circle className="dot" cx="240" cy="114" r="2.2" />

          <circle className="dot" cx="336" cy="114" r="2.2" />

          <circle className="dot" cx="432" cy="114" r="2.2" />

          <circle className="dot" cx="528" cy="114" r="2.2" />

          <circle className="dot-hot" cx="360" cy="230" r="2.6" />

        </g>

        

        <g clipPath="url(#cyb-system-strand-clip)">

          <g className="cyb-sys-track">

            

            <path className="b3" strokeWidth="1.1" d="

              M48 154H132V306H216V154

              M216 154H300V306H384V154

              M384 154H468V306H552V154

              M552 154H636V306H720V154

              M48 306H132V154H216V306

              M216 306H300V154H384V306

              M384 306H468V154H552V306

              M552 306H636V154H720V306

            " />

            

            <path className="rung-at" d="

              M69 164V224 M69 236V296

              M111 184V224 M111 236V276

              M153 184V224 M153 236V276

              M195 164V224 M195 236V296

              M237 164V224 M237 236V296

              M279 184V224 M279 236V276

              M321 184V224 M321 236V276

              M363 164V224 M363 236V296

              M405 164V224 M405 236V296

              M447 184V224 M447 236V276

              M489 184V224 M489 236V276

              M531 164V224 M531 236V296

              M573 164V224 M573 236V296

              M615 184V224 M615 236V276

              M657 184V224 M657 236V276

              M699 164V224 M699 236V296

            " />

            

            <path className="rung-gc" d="

              M90 174V286 M132 194V266 M174 174V286

              M258 174V286 M300 194V266 M342 174V286

              M426 174V286 M468 194V266 M510 174V286

              M594 174V286 M636 194V266 M678 174V286

            " />

            

            <path className="base-tick" d="

              M65 180H73 M65 280H73 M86 194H94 M86 266H94 M107 200H115 M107 260H115 M128 214H136 M128 246H136

              M149 200H157 M149 260H157 M170 194H178 M170 266H178 M191 180H199 M191 280H199

              M233 180H241 M233 280H241 M254 194H262 M254 266H262 M275 200H283 M275 260H283 M296 214H304 M296 246H304

              M317 200H325 M317 260H325 M338 194H346 M338 266H346 M359 180H367 M359 280H367

              M401 180H409 M401 280H409 M422 194H430 M422 266H430 M443 200H451 M443 260H451 M464 214H472 M464 246H472

              M485 200H493 M485 260H493 M506 194H514 M506 266H514 M527 180H535 M527 280H535

              M569 180H577 M569 280H577 M590 194H598 M590 266H598 M611 200H619 M611 260H619 M632 214H640 M632 246H640

              M653 200H661 M653 260H661 M674 194H682 M674 266H682 M695 180H703 M695 280H703

            " />

            

            <path className="b1" strokeWidth="2.7" d="

              M48 154H132V306H216V154

              M216 154H300V306H384V154

              M384 154H468V306H552V154

              M552 154H636V306H720V154

              M48 306H132V154H216V306

              M216 306H300V154H384V306

              M384 306H468V154H552V306

              M552 306H636V154H720V306

            " />

            

            <path className="b0" strokeWidth="3.6" d="

              M48 154H76 M104 154H160 M188 154H244 M272 154H328 M356 154H412 M440 154H496 M524 154H580 M608 154H664 M692 154H720

              M48 306H76 M104 306H160 M188 306H244 M272 306H328 M356 306H412 M440 306H496 M524 306H580 M608 306H664 M692 306H720

            " />

            

            <path className="sp cyb-sys-sparks" d="

              M69 229v2 M90 229v2 M111 229v2 M132 229v2 M153 229v2 M174 229v2 M195 229v2

              M237 229v2 M258 229v2 M279 229v2 M300 229v2 M321 229v2 M342 229v2 M363 229v2

              M405 229v2 M426 229v2 M447 229v2 M468 229v2 M489 229v2 M510 229v2 M531 229v2

              M573 229v2 M594 229v2 M615 229v2 M636 229v2 M657 229v2 M678 229v2 M699 229v2

            " />

          </g>

        </g>

        

        <g className="box">

          <rect className="bx" x="72" y="56" width="120" height="40" />

          <circle className="dot" cx="72" cy="56" r="2.2" />

          <circle className="dot" cx="192" cy="56" r="2.2" />

          <circle className="dot" cx="72" cy="96" r="2.2" />

          <circle className="dot" cx="192" cy="96" r="2.2" />

          <rect className="cf" x="72" y="56" width="84" height="14.9" />

          <path className="ct" d="M77 66.5L77 61.9L79.3 59.6L81.6 61.9L81.6 66.5M77 63.63L81.6 63.63M85.5 66.5V59.6L89.5 66.5V59.6M93.5 60.7L92.35 59.6H90.05L88.9 60.7L90.05 63.05H92.35L93.5 64.2V65.35L92.35 66.5H90.05L88.9 65.35" />

          

          <path className="bus-main" d="M84 80H108M116 80H148M156 80H178" />

        </g>

        

        <g className="box">

          <rect className="bx-accent" x="288" y="56" width="144" height="40" />

          <circle className="dot-hot" cx="288" cy="56" r="2.2" />

          <circle className="dot-hot" cx="432" cy="56" r="2.2" />

          <circle className="dot-hot" cx="288" cy="96" r="2.2" />

          <circle className="dot-hot" cx="432" cy="96" r="2.2" />

          <rect className="cf" x="288" y="56" width="96" height="14.9" />

          <path className="ct" d="M298 60.8L296.85 59.6H294.55L293.4 60.8V65.3L294.55 66.5H296.85L298 65.3M302 59.6H305.45L306.6 60.75V65.35L305.45 66.5H302L300.85 65.35V60.75L302 59.6M310 66.5V59.6L312.3 63.1L314.6 59.6V66.5" />

          <path className="bus-signal" d="M300 80H332M340 80H376M384 80H418" />

        </g>

        

        <g className="box">

          <rect className="bx" x="504" y="56" width="144" height="40" />

          <circle className="dot" cx="504" cy="56" r="2.2" />

          <circle className="dot" cx="648" cy="56" r="2.2" />

          <circle className="dot" cx="504" cy="96" r="2.2" />

          <circle className="dot" cx="648" cy="96" r="2.2" />

          <rect className="cf" x="504" y="56" width="84" height="14.9" />

          <path className="ct" d="M510 66.5L510 61.9L512.3 59.6L514.6 61.9L514.6 66.5M510 63.63L514.6 63.63M522 60.8L520.85 59.6H518.55L517.4 60.8V65.3L518.55 66.5H520.85L522 65.3M525 59.6H529.6M527.3 59.6V66.5" />

          <path className="bus-main" d="M516 80H552M560 80H596M604 80H634" />

        </g>

        

        <g className="box">

          <rect className="bx" x="252" y="328" width="216" height="36" />

          <circle className="dot" cx="252" cy="328" r="2.2" />

          <circle className="dot" cx="468" cy="328" r="2.2" />

          <circle className="dot" cx="252" cy="364" r="2.2" />

          <circle className="dot" cx="468" cy="364" r="2.2" />

          <rect className="cf" x="252" y="328" width="112" height="14.9" />

          <path className="ct" d="M258 342V335.1H262.6M258 338.55H261.2M266 342V335.1H270.6M266 338.55H269.2M266 342H270.6M274 342V335.1H278.6M274 338.55H277.2M274 342H278.6" />

          <path className="bus-sub" d="M264 355H456" />

        </g>

      </svg>
    </div>
  );
}

function AnimatedVisual({ type }: { type: string }) {
  switch (type) {
    case "deploy":   return <DeployVisual />;
    case "ai":       return <AIVisual />;
    case "pharma":   return <PharmaVisual />;
    case "security": return <SecurityVisual />;
    default:         return <DeployVisual />;
  }
}

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const [isVisible, setIsVisible] = useState(false);
  const [letterTransitions, setLetterTransitions] = useState<number[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true); },
      { threshold: 0.2 }
    );
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    
    // Start letter transitions after card becomes visible
    const startDelay = 500; // Wait 500ms after card is visible
    const letterDelay = 40; // Delay between each letter transition
    const totalChars = feature.title.length;
    
    const transitions: number[] = [];
    for (let i = 0; i < totalChars; i++) {
      const timer = setTimeout(() => {
        setLetterTransitions(prev => [...prev, i]);
      }, startDelay + i * letterDelay);
      transitions.push(timer as unknown as number);
    }

    return () => {
      transitions.forEach(timer => clearTimeout(timer));
    };
  }, [isVisible, feature.title]);

  return (
    <div ref={cardRef}
      className={`group transition-all duration-700 ${isVisible?"opacity-100 translate-y-0":"opacity-0 translate-y-12"}`}
      style={{ transitionDelay:`${index*100}ms` }}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-24 py-12 lg:py-20 border-b items-center" style={{ borderColor: 'rgba(0, 0, 0, 0.1)' }}>
        <div>
          <span className="text-xs font-mono text-muted-foreground mb-4 block">{feature.number}</span>
          <h3 className="text-3xl lg:text-4xl mb-4 transition-transform duration-500">
            {feature.title.split("").map((char, charIndex) => (
              <span
                key={charIndex}
                className="inline-block transition-all duration-500"
                style={{
                  fontFamily: letterTransitions.includes(charIndex) 
                    ? "inherit" 
                    : 'var(--font-intore, sans-serif)',
                  fontWeight: letterTransitions.includes(charIndex) ? 400 : 700,
                  transform: letterTransitions.includes(charIndex) ? "scale(1)" : "scale(1.03)",
                }}
              >
                {char === " " ? "\u00A0" : char}
              </span>
            ))}
          </h3>
          <p className="text-base text-muted-foreground leading-relaxed max-w-sm">{feature.description}</p>
        </div>
        <div className="w-full aspect-[4/3] lg:aspect-auto lg:h-64">
          <AnimatedVisual type={feature.visual} />
        </div>
      </div>
    </div>
  );
}

export function FeaturesSection() {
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

  return (
    <section id="features" ref={sectionRef} className="relative py-24 lg:py-32">
      <div className="w-full px-3 lg:px-4">
        <div className="mb-16 lg:mb-24">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-6">Capabilities</span>
          <h2 className={`text-4xl lg:text-6xl font-display tracking-tight transition-all duration-700 ${isVisible?"opacity-100 translate-y-0":"opacity-0 translate-y-4"}`}>
            Everything you need.
            <br />
            <span className="text-muted-foreground">Nothing you don&apos;t.</span>
          </h2>
        </div>
        <div>
          {features.map((feature, index) => (
            <FeatureCard key={feature.number} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
