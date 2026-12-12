"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function SuccessContent() {
  const [loading, setLoading] = useState(true);
  const [subscriptionCreated, setSubscriptionCreated] = useState(false);
  const hasRun = useRef(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const supabase = createClient();
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    const verifyCheckout = async () => {
      if (!sessionId || subscriptionCreated || hasRun.current) return;
      hasRun.current = true;

      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          router.push('/sign-in?redirect=dashboard');
          return;
        }

        // Poll for subscription creation (check every 2 seconds for up to 20 seconds)
        let attempts = 0;
        const maxAttempts = 10;
        
        const checkSubscription = async (): Promise<boolean> => {
          const { data: subscriptions } = await supabase
            .from("subscriptions")
            .select("*")
            .eq("user_id", user.id)
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .limit(1);
          
          return !!(subscriptions && subscriptions.length > 0);
        };

        const pollSubscription = async () => {
          attempts++;
          console.log(`Checking for subscription (attempt ${attempts}/${maxAttempts})...`);
          
          const hasSubscription = await checkSubscription();
          
          if (hasSubscription) {
            console.log('Subscription found! Redirecting to dashboard...');
            setSubscriptionCreated(true);
            setTimeout(() => {
              window.location.href = '/dashboard';
            }, 1000);
          } else if (attempts < maxAttempts) {
            // Try again in 2 seconds
            setTimeout(pollSubscription, 2000);
          } else {
            // Max attempts reached, redirect anyway
            console.log('Max attempts reached, redirecting to dashboard...');
            setSubscriptionCreated(true);
            setTimeout(() => {
              window.location.href = '/dashboard';
            }, 1000);
          }
        };

        // Start polling
        pollSubscription();
        
      } catch (error) {
        console.error('Error verifying checkout:', error);
      } finally {
        setLoading(false);
      }
    };

    verifyCheckout();
  }, [sessionId, supabase, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl max-w-md">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg font-medium text-gray-700">Processing your subscription...</p>
          <p className="text-sm text-gray-500 mt-2">Waiting for payment confirmation</p>
          <div className="mt-4 text-xs text-gray-400">
            This may take up to 20 seconds
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold mb-3 text-gray-900">Payment Successful!</h1>
          <p className="text-gray-600 text-lg">
            Thank you for your purchase. Your subscription has been activated.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Left side - DNA Animation */}
          <div className="bg-white rounded-2xl shadow-lg p-8 lg:sticky lg:top-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">What's Next?</h2>
            {/* DNA Sequencing Animation */}
            <div className="mb-6 flex justify-center w-full">
          <svg className="sh-dna-seq w-full h-auto" xmlns="http://www.w3.org/2000/svg" width="720" height="460" viewBox="0 0 720 460" fill="none" stroke="#2563eb" role="img" aria-labelledby="sh-dna-seq-t" aria-describedby="sh-dna-seq-d" style={{ maxHeight: '400px' }}>
            <title id="sh-dna-seq-t">Nucleotide Base Alignment &amp; Sequencing (A·T·G·C·U)</title>
            <desc id="sh-dna-seq-d">A target primer badge reading A·T·G·C·U emits a scan ring across a field of genomic fragments; three complementary base pairs (T-A, C-G, A-U) light up, align inward, and stream pulses across the bus to assemble a six-line SEQUENCE readout.</desc>
            <style>{`
              svg.sh-dna-seq {
                --_ground: #ffffff;
                --_ink: #2a2a2a;
                --_ramp-1: #1d4ed8;
                --_ramp-2: #2563eb;
                --_ramp-3: #60a5fa;
                --_ramp-4: #dbeafe;
                --_mark: #1e40af;
                --_spark: #0f172a;
                stroke: none;
              }
              svg.sh-dna-seq .sc {
                fill: none;
                stroke: #dbeafe;
                stroke-width: 0.8;
                opacity: 0.3;
              }
              svg.sh-dna-seq .gr {
                stroke: #e5e7eb;
                stroke-width: 1;
                opacity: 0.5;
              }
              svg.sh-dna-seq .b0, svg.sh-dna-seq .b1, svg.sh-dna-seq .b2, svg.sh-dna-seq .b3 {
                fill: none;
                stroke-dasharray: 7 2.4;
              }
              svg.sh-dna-seq .b0 { stroke: #1d4ed8; stroke-width: 3.4; }
              svg.sh-dna-seq .b1 { stroke: #2563eb; stroke-width: 2.5; }
              svg.sh-dna-seq .b2 { stroke: #60a5fa; stroke-width: 1.7; }
              svg.sh-dna-seq .b3 { stroke: #dbeafe; stroke-width: 1.1; opacity: 0.55; }
              svg.sh-dna-seq .nt-idle {
                fill: none;
                stroke: #60a5fa;
                stroke-width: 1.05;
                stroke-linecap: round;
                stroke-linejoin: round;
                opacity: 0.72;
              }
              svg.sh-dna-seq .nt-lit {
                fill: none;
                stroke: #1d4ed8;
                stroke-width: 1.25;
                stroke-linecap: round;
                stroke-linejoin: round;
              }
              svg.sh-dna-seq .sp {
                fill: none;
                stroke: #0f172a;
                stroke-width: 1.2;
                stroke-linecap: round;
                opacity: 0.85;
              }
              svg.sh-dna-seq .bx, svg.sh-dna-seq .ln, svg.sh-dna-seq .lv {
                fill: none;
                stroke: #1e40af;
                stroke-width: 1.2;
              }
              svg.sh-dna-seq .dot, svg.sh-dna-seq .cf { fill: #1e40af; }
              svg.sh-dna-seq .ct {
                fill: none;
                stroke: #ffffff;
                stroke-width: 1.25;
                stroke-linecap: round;
                stroke-linejoin: round;
              }
              svg.sh-dna-seq .tx {
                fill: none;
                stroke: #1e40af;
                stroke-width: 1.05;
                stroke-linecap: round;
                stroke-linejoin: round;
              }
              @keyframes dna-primer-pulse {
                0%, 6%    { opacity: 1; transform: translate(0px, 0px); }
                9.5%      { opacity: 0; transform: translate(-18px, 0px); }
                11%       { opacity: 0; transform: translate(-140px, 0px); }
                25%       { opacity: 1; transform: translate(0px, 0px); }
                100%      { opacity: 1; transform: translate(0px, 0px); }
              }
              svg.sh-dna-seq .qn {
                animation: dna-primer-pulse 4.5s cubic-bezier(0.23, 1, 0.32, 1) infinite;
              }
              @keyframes dna-scan-ring {
                0%, 24%   { opacity: 0; stroke-width: 2.4; }
                27%       { opacity: 0.78; }
                39%       { opacity: 0; stroke-width: 0.8; }
                100%      { opacity: 0; }
              }
              svg.sh-dna-seq .scan-ring {
                fill: none;
                stroke: #2563eb;
                stroke-dasharray: 5 3;
                animation: dna-scan-ring 4.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
              }
              @keyframes dna-scan-ring-2 {
                0%, 26%   { opacity: 0; stroke-width: 1.4; }
                29%       { opacity: 0.45; }
                41%       { opacity: 0; stroke-width: 0.5; }
                100%      { opacity: 0; }
              }
              svg.sh-dna-seq .scan-ring-2 {
                fill: none;
                stroke: #60a5fa;
                animation: dna-scan-ring-2 4.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
              }
              @keyframes dna-frag-1 {
                0%, 10%   { transform: translate(0px, 0px); opacity: 0.55; }
                32%       { transform: translate(0px, 0px); opacity: 1; }
                42%, 55%  { transform: translate(48px, 6px); opacity: 1; }
                58%       { transform: translate(48px, 6px); filter: brightness(1.35); }
                88%       { transform: translate(48px, 6px); opacity: 0.85; }
                96%, 100% { transform: translate(0px, 0px); opacity: 0.55; }
              }
              svg.sh-dna-seq .frag-1 {
                animation: dna-frag-1 4.5s cubic-bezier(0.32, 0.72, 0, 1) infinite;
              }
              @keyframes dna-frag-2 {
                0%, 10%   { transform: translate(0px, 0px); opacity: 0.55; }
                34%       { transform: translate(0px, 0px); opacity: 1; }
                44%, 61%  { transform: translate(-34px, -44px); opacity: 1; }
                63%       { transform: translate(-34px, -44px); filter: brightness(1.35); }
                88%       { transform: translate(-34px, -44px); opacity: 0.85; }
                96%, 100% { transform: translate(0px, 0px); opacity: 0.55; }
              }
              svg.sh-dna-seq .frag-2 {
                animation: dna-frag-2 4.5s cubic-bezier(0.32, 0.72, 0, 1) infinite;
              }
              @keyframes dna-frag-3 {
                0%, 10%   { transform: translate(0px, 0px); opacity: 0.55; }
                36%       { transform: translate(0px, 0px); opacity: 1; }
                46%, 67%  { transform: translate(-48px, 50px); opacity: 1; }
                69%       { transform: translate(-48px, 50px); filter: brightness(1.35); }
                88%       { transform: translate(-48px, 50px); opacity: 0.85; }
                96%, 100% { transform: translate(0px, 0px); opacity: 0.55; }
              }
              svg.sh-dna-seq .frag-3 {
                animation: dna-frag-3 4.5s cubic-bezier(0.32, 0.72, 0, 1) infinite;
              }
              @keyframes dna-hot-1 { 0%, 55%, 62%, 100% { opacity: 0; } 58% { opacity: 1; } }
              @keyframes dna-hot-2 { 0%, 60%, 67%, 100% { opacity: 0; } 63% { opacity: 1; } }
              @keyframes dna-hot-3 { 0%, 66%, 73%, 100% { opacity: 0; } 69% { opacity: 1; } }
              svg.sh-dna-seq .hot-1 { animation: dna-hot-1 4.5s ease-in-out infinite; }
              svg.sh-dna-seq .hot-2 { animation: dna-hot-2 4.5s ease-in-out infinite; }
              svg.sh-dna-seq .hot-3 { animation: dna-hot-3 4.5s ease-in-out infinite; }
              @keyframes dna-bus-pulse-1 {
                0%, 58%   { transform: translateX(0px); opacity: 0; }
                60%       { opacity: 1; }
                68%       { transform: translateX(216px); opacity: 1; }
                70%, 100% { transform: translateX(216px); opacity: 0; }
              }
              @keyframes dna-bus-pulse-2 {
                0%, 64%   { transform: translateX(0px); opacity: 0; }
                66%       { opacity: 1; }
                74%       { transform: translateX(216px); opacity: 1; }
                76%, 100% { transform: translateX(216px); opacity: 0; }
              }
              @keyframes dna-bus-pulse-3 {
                0%, 70%   { transform: translateX(0px); opacity: 0; }
                72%       { opacity: 1; }
                80%       { transform: translateX(216px); opacity: 1; }
                82%, 100% { transform: translateX(216px); opacity: 0; }
              }
              svg.sh-dna-seq .pulse-1 { animation: dna-bus-pulse-1 4.5s cubic-bezier(0.32, 0.72, 0.25, 1) infinite; }
              svg.sh-dna-seq .pulse-2 { animation: dna-bus-pulse-2 4.5s cubic-bezier(0.32, 0.72, 0.25, 1) infinite; }
              svg.sh-dna-seq .pulse-3 { animation: dna-bus-pulse-3 4.5s cubic-bezier(0.32, 0.72, 0.25, 1) infinite; }
              @keyframes seq-row-1 { 0%, 66% { clip-path: inset(0 100% 0 0); opacity: 0; } 67% { opacity: 1; } 71%, 93% { clip-path: inset(0 0% 0 0); opacity: 1; } 98%, 100% { opacity: 0; } }
              @keyframes seq-row-2 { 0%, 70% { clip-path: inset(0 100% 0 0); opacity: 0; } 71% { opacity: 1; } 75%, 93% { clip-path: inset(0 0% 0 0); opacity: 1; } 98%, 100% { opacity: 0; } }
              @keyframes seq-row-3 { 0%, 73% { clip-path: inset(0 100% 0 0); opacity: 0; } 74% { opacity: 1; } 78%, 93% { clip-path: inset(0 0% 0 0); opacity: 1; } 98%, 100% { opacity: 0; } }
              @keyframes seq-row-4 { 0%, 77% { clip-path: inset(0 100% 0 0); opacity: 0; } 78% { opacity: 1; } 82%, 93% { clip-path: inset(0 0% 0 0); opacity: 1; } 98%, 100% { opacity: 0; } }
              @keyframes seq-row-5 { 0%, 80% { clip-path: inset(0 100% 0 0); opacity: 0; } 81% { opacity: 1; } 85%, 93% { clip-path: inset(0 0% 0 0); opacity: 1; } 98%, 100% { opacity: 0; } }
              @keyframes seq-row-6 { 0%, 84% { clip-path: inset(0 100% 0 0); opacity: 0; } 85% { opacity: 1; } 89%, 93% { clip-path: inset(0 0% 0 0); opacity: 1; } 98%, 100% { opacity: 0; } }
              svg.sh-dna-seq .seq-r1 { animation: seq-row-1 4.5s linear infinite; }
              svg.sh-dna-seq .seq-r2 { animation: seq-row-2 4.5s linear infinite; }
              svg.sh-dna-seq .seq-r3 { animation: seq-row-3 4.5s linear infinite; }
              svg.sh-dna-seq .seq-r4 { animation: seq-row-4 4.5s linear infinite; }
              svg.sh-dna-seq .seq-r5 { animation: seq-row-5 4.5s linear infinite; }
              svg.sh-dna-seq .seq-r6 { animation: seq-row-6 4.5s linear infinite; }
              @keyframes seq-head-1 { 0%, 66% { transform: translateX(0px); opacity: 0; } 67% { opacity: 1; } 71% { transform: translateX(88px); opacity: 1; } 72%, 100% { opacity: 0; } }
              @keyframes seq-head-2 { 0%, 70% { transform: translateX(0px); opacity: 0; } 71% { opacity: 1; } 75% { transform: translateX(84px); opacity: 1; } 76%, 100% { opacity: 0; } }
              @keyframes seq-head-3 { 0%, 73% { transform: translateX(0px); opacity: 0; } 74% { opacity: 1; } 78% { transform: translateX(88px); opacity: 1; } 79%, 100% { opacity: 0; } }
              @keyframes seq-head-4 { 0%, 77% { transform: translateX(0px); opacity: 0; } 78% { opacity: 1; } 82% { transform: translateX(84px); opacity: 1; } 83%, 100% { opacity: 0; } }
              @keyframes seq-head-5 { 0%, 80% { transform: translateX(0px); opacity: 0; } 81% { opacity: 1; } 85% { transform: translateX(88px); opacity: 1; } 86%, 100% { opacity: 0; } }
              @keyframes seq-head-6 { 0%, 84% { transform: translateX(0px); opacity: 0; } 85% { opacity: 1; } 89% { transform: translateX(84px); opacity: 1; } 90%, 100% { opacity: 0; } }
              svg.sh-dna-seq .wh-1 { animation: seq-head-1 4.5s linear infinite; }
              svg.sh-dna-seq .wh-2 { animation: seq-head-2 4.5s linear infinite; }
              svg.sh-dna-seq .wh-3 { animation: seq-head-3 4.5s linear infinite; }
              svg.sh-dna-seq .wh-4 { animation: seq-head-4 4.5s linear infinite; }
              svg.sh-dna-seq .wh-5 { animation: seq-head-5 4.5s linear infinite; }
              svg.sh-dna-seq .wh-6 { animation: seq-head-6 4.5s linear infinite; }
              @keyframes dna-field-breathe {
                0%, 100% { opacity: 0.72; }
                50%      { opacity: 0.96; }
              }
              svg.sh-dna-seq .field-shimmer {
                animation: dna-field-breathe 3.2s ease-in-out infinite;
              }
              @media (prefers-reduced-motion: reduce) {
                svg.sh-dna-seq * { animation: none !important; }
              }
            `}</style>
            <g className="sh-still">
              <path className="sc" d="M4 0V460M11 0V460M18 0V460M25 0V460M32 0V460M39 0V460M46 0V460M53 0V460M60 0V460M67 0V460M74 0V460M81 0V460M88 0V460M95 0V460M102 0V460M109 0V460M116 0V460M123 0V460M130 0V460M137 0V460M144 0V460M151 0V460M158 0V460M165 0V460M172 0V460M179 0V460M186 0V460M193 0V460M200 0V460M207 0V460M214 0V460M221 0V460M228 0V460M235 0V460M242 0V460M249 0V460M256 0V460M263 0V460M270 0V460M277 0V460M284 0V460M291 0V460M298 0V460M305 0V460M312 0V460M319 0V460M326 0V460M333 0V460M340 0V460M347 0V460M354 0V460M361 0V460M368 0V460M375 0V460M382 0V460M389 0V460M396 0V460M403 0V460M410 0V460M417 0V460M424 0V460M431 0V460M438 0V460M445 0V460M452 0V460M459 0V460M466 0V460M473 0V460M480 0V460M487 0V460M494 0V460M501 0V460M508 0V460M515 0V460M522 0V460M529 0V460M536 0V460M543 0V460M550 0V460M557 0V460M564 0V460M571 0V460M578 0V460M585 0V460M592 0V460M599 0V460M606 0V460M613 0V460M620 0V460M627 0V460M634 0V460M641 0V460M648 0V460M655 0V460M662 0V460M669 0V460M676 0V460M683 0V460M690 0V460M697 0V460M704 0V460M711 0V460M718 0V460"></path>
              <path className="gr" d="M0 0V460M96 0V460M192 0V460M288 0V460M384 0V460M480 0V460M576 0V460M672 0V460M0 0H720M0 96H720M0 192H720M0 288H720M0 384H720"></path>
              <path className="b2" d="M298 238.5H535" strokeDasharray="3.5 7"></path>
              <g className="field-shimmer">
                <path className="b3" d="M53 52V98M60 52V98M67 52V98M74 52V98M81 52V98"></path>
                <path className="b2" d="M53 52V60M60 52V60M67 52V60"></path>
                <path className="nt-idle" d="M52 72L54 66L56 72M52.6 70H55.4 M60 66H64M62 66V72 M71 66H68V72H71V69H69.5 M77 67L76 66H74L73 67V71L74 72H76L77 71"></path>
                <path className="nt-idle" d="M52 78V83L53 84H55L56 83V78 M60 84L62 78L64 84M60.6 82H63.4 M68 78H72M70 78V84 M77 78H74V84H77V81H75.5"></path>
                <path className="b3" d="M137 32V82M144 32V82M151 32V82M158 32V82M165 32V82"></path>
                <path className="b2" d="M137 32V40M144 32V40M151 32V40"></path>
                <path className="nt-idle" d="M141 47H138V53H141V50H139.5 M148 48L147 47H145L144 48V52L145 53H147L148 52 M151 47V52L152 53H154L155 52V47 M158 53L160 47L162 53M158.6 51H161.4"></path>
                <path className="nt-idle" d="M138 66L140 60L142 66M138.6 64H141.4 M144 60H148M146 60V66 M155 60H152V66H155V63H153.5 M162 61L161 60H159L158 61V65L159 66H161L162 65"></path>
                <path className="b3" d="M235 38V90M242 38V90M249 38V90M256 38V90M263 38V90"></path>
                <path className="b2" d="M235 38V46M242 38V46M256 56V72"></path>
                <path className="nt-idle" d="M235 55H239M237 55V61 M242 61L244 55L246 61M242.6 59H245.4 M249 55V60L250 61H252L253 60V55 M260 56L259 55H257L256 56V60L257 61H259L260 60"></path>
                <path className="nt-idle" d="M235 74L237 68L239 74M235.6 72H238.4 M242 68H246M244 68V74 M253 68H250V74H253V71H251.5 M260 69L259 68H257L256 69V73L257 74H259L260 73"></path>
                <path className="b3" d="M375 38V90M382 38V90M389 38V90M396 38V90"></path>
                <path className="b2" d="M375 38V46M382 38V46M389 65V88"></path>
                <path className="nt-idle" d="M379 53L378 52H376L375 53V57L376 58H378L379 57 M386 52H383V58H386V55H384.5 M389 58L391 52L393 58M389.6 56H392.4 M395 52H399M397 52V58"></path>
                <path className="b3" d="M438 85V138M445 85V138M452 85V138M459 85V138M466 85V138"></path>
                <path className="b2" d="M438 85V92M445 85V92M452 85V92"></path>
                <path className="nt-idle" d="M438 100V105L439 106H441L442 105V100 M445 106L447 100L449 106M445.6 104H448.4 M456 100H453V106H456V103H454.5 M463 101L462 100H460L459 101V105L460 106H462L463 105"></path>
                <path className="nt-idle" d="M438 119L440 113L442 119M438.6 117H441.4 M445 113H449M447 113V119 M456 114L455 113H453L452 114V118L453 119H455L456 118 M463 113H460V119H463V116H461.5"></path>
                <path className="b3" d="M74 132V185M81 132V185M88 132V185M95 132V185M102 132V185"></path>
                <path className="b2" d="M74 132V139M81 132V139M88 132V139"></path>
                <path className="nt-idle" d="M74 152L76 146L78 152M74.6 150H77.4 M81 146V151L82 152H84L85 151V146 M92 147L91 146H89L88 147V151L89 152H91L92 151 M99 146H96V152H99V149H97.5"></path>
                <path className="nt-idle" d="M74 159H78M76 159V165 M81 165L83 159L85 165M81.6 163H84.4 M92 159H89V165H92V162H90.5 M99 160L98 159H96L95 160V164L96 165H98L99 164"></path>
                <path className="b3" d="M389 151V204M396 151V204M403 151V204M410 151V204M417 151V204"></path>
                <path className="b2" d="M389 151V158M396 151V158"></path>
                <path className="nt-idle" d="M393 166H390V172H393V169H391.5 M396 166H400M398 166V172 M403 172L405 166L407 172M403.6 170H406.4 M414 167L413 166H411L410 167V171L411 172H413L414 171"></path>
                <path className="b3" d="M46 282V335M53 282V335M60 282V335M67 282V335M74 282V335"></path>
                <path className="b2" d="M46 282V289M53 282V289M53 319V335"></path>
                <path className="nt-idle" d="M50 298L49 297H47L46 298V302L47 303H49L50 302 M53 303L55 297L57 303M53.6 301H56.4 M60 297H64M62 297V303 M67 297V302L68 303H70L71 302V297"></path>
                <path className="b3" d="M123 329V382M130 329V382M137 329V382M144 329V382M151 329V382"></path>
                <path className="b2" d="M123 329V336M130 329V336M137 329V336"></path>
                <path className="nt-idle" d="M123 345H127M125 345V351 M134 345H131V351H134V348H132.5 M141 346L140 345H138L137 346V350L138 351H140L141 350 M144 351L146 345L148 351M144.6 349H147.4"></path>
                <path className="nt-idle" d="M123 364L125 358L127 364M123.6 362H126.4 M130 358H134M132 358V364 M141 359L140 358H138L137 359V363L138 364H140L141 363 M144 358V363L145 364H147L148 363V358"></path>
                <path className="b3" d="M53 376V429M60 376V429M67 376V429M74 376V429M81 376V429"></path>
                <path className="b2" d="M53 376V383M60 376V383"></path>
                <path className="nt-idle" d="M53 391V396L54 397H56L57 396V391 M64 392L63 391H61L60 392V396L61 397H63L64 396 M71 391H68V397H71V394H69.5 M74 397L76 391L78 397M74.6 395H77.4"></path>
                <path className="b3" d="M193 376V429M200 376V429M207 376V429M214 376V429M221 376V429"></path>
                <path className="b2" d="M193 376V383M200 376V383M207 376V383"></path>
                <path className="nt-idle" d="M193 397L195 391L197 397M193.6 395H196.4 M200 391H204M202 391V397 M211 392L210 391H208L207 392V396L208 397H210L211 396 M218 391H215V397H218V394H216.5"></path>
                <path className="b3" d="M340 376V429M347 376V429M354 376V429M361 376V429M368 376V429"></path>
                <path className="b2" d="M340 376V383M347 376V383M354 376V383"></path>
                <path className="nt-idle" d="M344 391H341V397H344V394H342.5 M351 392L350 391H348L347 392V396L348 397H350L351 396 M354 391V396L355 397H357L358 396V391 M361 391H365M363 391V397"></path>
                <path className="b3" d="M438 357V410M445 357V410M452 357V410M459 357V410M466 357V410"></path>
                <path className="b2" d="M438 357V364M445 357V364M452 357V364"></path>
                <path className="nt-idle" d="M442 373L441 372H439L438 373V377L439 378H441L442 377 M445 372V377L446 378H448L449 377V372 M452 378L454 372L456 378M452.6 376H455.4 M463 372H460V378H463V375H461.5"></path>
                <path className="b3" d="M375 301V354M382 301V354M389 301V354M396 301V354M403 301V354"></path>
                <path className="b2" d="M375 301V308M382 301V308M389 301V308"></path>
                <path className="nt-idle" d="M375 316H379M377 316V322 M382 322L384 316L386 322M382.6 320H385.4 M393 316H390V322H393V319H391.5 M396 316V321L397 322H399L400 321V316"></path>
              </g>
              <path className="tx" d="M52 34.8V30L55.2 34.8V30 M57.6 30V34L58.4 34.8H60L60.8 34V30 M66.2 30.8L65.4 30H63.8L63 30.8V34L63.8 34.8H65.4L66.2 34 M68.4 30V34.8H71.4 M76.6 30H73.4V34.8H76.6M73.4 32.4H75.8 M79.4 30H81L81.8 30.8V34L81 34.8H79.4L78.6 34V30.8Z M83.8 30H87M85.4 30V34.8 M89 30H90.6M89.8 30V34.8M89 34.8H90.6 M92.8 30V34.8H95.2L96 34V30.8L95.2 30H92.8 M101.2 30H98V34.8H101.2M98 32.4H100.4 M107.2 30V34.8H109.8L110.6 34V33L109.8 32.4H107.2M109.8 32.4L110.6 31.8V30.8L109.8 30H107.2 M112.6 34.8L114.2 30L115.8 34.8M113.1 33.2H115.3 M120.8 30.8L120 30H118.4L117.6 30.8V31.6L118.4 32.4H120L120.8 33.2V34L120 34.8H118.4L117.6 34 M126 30H122.8V34.8H126M122.8 32.4H125.2 M131.2 30.8L130.4 30H128.8L128 30.8V31.6L128.8 32.4H130.4L131.2 33.2V34L130.4 34.8H128.8L128 34"></path>
            </g>
            <circle className="scan-ring" cx="250" cy="238" r="14"></circle>
            <circle className="scan-ring-2" cx="250" cy="238" r="10"></circle>
            <g className="frag-1">
              <path className="b3" d="M148 150V204M155 150V204M162 150V204M169 150V204M176 150V204"></path>
              <path className="b0" d="M148 150V157.4M155 150V157.4M162 150V157.4"></path>
              <path className="b1" d="M148 168V198M155 168V198M169 168V198M176 168V198"></path>
              <path className="nt-lit" d="M149 166H155M152 166V174 M159 170H163 M167 174L170 166L173 174M168 171.5H172"></path>
              <path className="nt-lit" d="M149 190L152 182L155 190M150 187.5H154 M159 186H163 M167 182H173M170 182V190"></path>
              <path className="sp" d="M148 152.8v1.2M162 152.8v1.2"></path>
              <g className="hot-1">
                <rect x="145" y="147" width="34" height="60" rx="2" fill="var(--illos-ramp-2,var(--_ramp-2))" fillOpacity="0.16" stroke="var(--illos-spark,var(--_spark))" strokeWidth="1.2"></rect>
              </g>
            </g>
            <g className="frag-2">
              <path className="b3" d="M284 322V376M291 322V376M298 322V376M305 322V376M312 322V376"></path>
              <path className="b0" d="M284 322V329.4M291 322V329.4M298 322V329.4"></path>
              <path className="b1" d="M284 340V370M291 340V370M305 340V370M312 340V370"></path>
              <path className="nt-lit" d="M291 339.5L289.5 338H286.5L285 339.5V344.5L286.5 346H289.5L291 344.5 M295 342H299 M309 338H304V346H309V342H306.8"></path>
              <path className="nt-lit" d="M291 354H286V362H291V358H288.8 M295 358H299 M309 355.5L307.5 354H304.5L303 355.5V360.5L304.5 362H307.5L309 360.5"></path>
              <path className="sp" d="M284 324.8v1.2M298 324.8v1.2"></path>
              <g className="hot-2">
                <rect x="281" y="319" width="34" height="60" rx="2" fill="var(--illos-ramp-2,var(--_ramp-2))" fillOpacity="0.16" stroke="var(--illos-spark,var(--_spark))" strokeWidth="1.2"></rect>
              </g>
            </g>
            <g className="frag-3">
              <path className="b3" d="M319 98V152M326 98V152M333 98V152M340 98V152M347 98V152"></path>
              <path className="b0" d="M319 98V105.4M326 98V105.4M333 98V105.4"></path>
              <path className="b1" d="M319 116V146M326 116V146M340 116V146M347 116V146"></path>
              <path className="nt-lit" d="M320 122L323 114L326 122M321 119.5H325 M330 118H334 M338 114V120.5L339.5 122H342.5L344 120.5V114"></path>
              <path className="nt-lit" d="M320 130V136.5L321.5 138H324.5L326 136.5V130 M330 134H334 M338 138L341 130L344 138M339 135.5H343"></path>
              <path className="sp" d="M319 100.8v1.2M333 100.8v1.2"></path>
              <g className="hot-3">
                <rect x="316" y="95" width="34" height="60" rx="2" fill="var(--illos-ramp-2,var(--_ramp-2))" fillOpacity="0.16" stroke="var(--illos-spark,var(--_spark))" strokeWidth="1.2"></rect>
              </g>
            </g>
            <g className="qn">
              <path d="M214 220H286V248H232L224 256V248H214Z" fill="var(--illos-ground,var(--_ground))" stroke="var(--illos-mark,var(--_mark))" strokeWidth="1.25" strokeLinejoin="round"></path>
              <path className="b1" d="M220 225H238M244 225H262M268 225H280"></path>
              <path className="tx" d="M220 241L222.5 233L225 241M220.8 238.5H224.2 M229 237H230 M233.5 233H238.5M236 233V241 M242 237H243 M251.5 233H247V241H251.5V237H249.2 M255.5 237H256.5 M265 234.5L263.5 233H261L259.5 234.5V239.5L261 241H263.5L265 239.5 M269 237H270 M273.5 233V239.5L275 241H277.5L279 239.5V233"></path>
            </g>
            <g className="pulse-1">
              <line x1="292" y1="238.5" x2="306" y2="238.5" stroke="var(--illos-ramp-3,var(--_ramp-3))" strokeWidth="2.2" strokeLinecap="round" opacity="0.65"></line>
              <circle cx="308" cy="238.5" r="3.4" fill="var(--illos-ramp-2,var(--_ramp-2))"></circle>
              <circle cx="308" cy="238.5" r="1.5" fill="var(--illos-spark,var(--_spark))"></circle>
            </g>
            <g className="pulse-2">
              <line x1="292" y1="238.5" x2="306" y2="238.5" stroke="var(--illos-ramp-3,var(--_ramp-3))" strokeWidth="2.2" strokeLinecap="round" opacity="0.65"></line>
              <circle cx="308" cy="238.5" r="3.4" fill="var(--illos-ramp-2,var(--_ramp-2))"></circle>
              <circle cx="308" cy="238.5" r="1.5" fill="var(--illos-spark,var(--_spark))"></circle>
            </g>
            <g className="pulse-3">
              <line x1="292" y1="238.5" x2="306" y2="238.5" stroke="var(--illos-ramp-3,var(--_ramp-3))" strokeWidth="2.2" strokeLinecap="round" opacity="0.65"></line>
              <circle cx="308" cy="238.5" r="3.4" fill="var(--illos-ramp-2,var(--_ramp-2))"></circle>
              <circle cx="308" cy="238.5" r="1.5" fill="var(--illos-spark,var(--_spark))"></circle>
            </g>
            <g className="box">
              <path className="bx" pathLength="1" d="M543 162H674V312.2H543Z"></path>
              <circle className="dot" cx="543" cy="162" r="2.2"></circle>
              <circle className="dot" cx="674" cy="162" r="2.2"></circle>
              <circle className="dot" cx="543" cy="312.2" r="2.2"></circle>
              <circle className="dot" cx="674" cy="312.2" r="2.2"></circle>
              <g className="chip">
                <rect className="cf" x="543" y="162" width="66.5" height="14.9"></rect>
                <path className="ct" d="M552.2 167.15L551.05 166H548.75L547.6 167.15V168.3L548.75 169.45H551.05L552.2 170.6V171.75L551.05 172.9H548.75L547.6 171.75 M559.5 166H554.9V172.9H559.5M554.9 169.45H558.35 M563.4 166H565.7L566.85 167.15V171.75L565.7 172.9H563.4L562.25 171.75V167.15Z M565.1 171.2L566.85 172.9 M569.6 166V171.75L570.75 172.9H573.05L574.2 171.75V166 M581.5 166H576.9V172.9H581.5M576.9 169.45H580.35 M584.2 172.9V166L588.8 172.9V166 M596.1 167.15L594.95 166H592.65L591.5 167.15V171.75L592.65 172.9H594.95L596.1 171.75 M603.4 166H598.8V172.9H603.4M598.8 169.45H602.25"></path>
              </g>
              <path className="b3" d="M557 184V301M564 184V301M571 184V301M578 184V301M585 184V301M592 184V301M599 184V301M606 184V301M613 184V301M620 184V301M627 184V301M634 184V301M641 184V301M648 184V301M655 184V301"></path>
              <g className="seq-r1">
                <path className="tx" d="M556 194L558.5 187L561 194M556.8 191.8H560.2 M564 190.5H567 M569.5 187H574.5M572 187V194"></path>
                <path className="b1" d="M582 187V194M589 187V194M596 187V194M603 187V194M610 187V194M617 187V194M624 187V194M631 187V194M638 187V194"></path>
                <path className="b0" d="M645 187V194"></path>
              </g>
              <rect className="wh-1" x="556" y="186" width="5" height="9" fill="var(--illos-spark,var(--_spark))"></rect>
              <g className="seq-r2">
                <path className="tx" d="M556 206H561M558.5 206V213 M564 209.5H567 M569.5 213L572 206L574.5 213M570.3 210.8H573.7"></path>
                <path className="b1" d="M582 206V213M589 206V213M596 206V213M603 206V213M610 206V213M617 206V213M624 206V213M631 206V213"></path>
                <circle className="dot" cx="645" cy="209.5" r="2.4"></circle>
              </g>
              <rect className="wh-2" x="556" y="205" width="5" height="9" fill="var(--illos-spark,var(--_spark))"></rect>
              <g className="seq-r3">
                <path className="tx" d="M561 225H556.5V232H561V228.5H558.8 M564 228.5H567 M574.5 226.3L573.2 225H570.8L569.5 226.3V230.7L570.8 232H573.2L574.5 230.7"></path>
                <path className="b1" d="M582 225V232M589 225V232M596 225V232M603 225V232M610 225V232M617 225V232M624 225V232M631 225V232M638 225V232"></path>
                <path className="b0" d="M645 225V232"></path>
              </g>
              <rect className="wh-3" x="556" y="224" width="5" height="9" fill="var(--illos-spark,var(--_spark))"></rect>
              <g className="seq-r4">
                <path className="tx" d="M561 245.3L559.7 244H557.3L556 245.3V249.7L557.3 251H559.7L561 249.7 M564 247.5H567 M574.5 244H570V251H574.5V247.5H572.3"></path>
                <path className="b1" d="M582 244V251M589 244V251M596 244V251M603 244V251M610 244V251M617 244V251M624 244V251"></path>
                <circle className="dot" cx="638" cy="247.5" r="2.4"></circle>
              </g>
              <rect className="wh-4" x="556" y="243" width="5" height="9" fill="var(--illos-spark,var(--_spark))"></rect>
              <g className="seq-r5">
                <path className="tx" d="M556 270L558.5 263L561 270M556.8 267.8H560.2 M564 266.5H567 M569.5 263V268.7L570.8 270H573.2L574.5 268.7V263"></path>
                <path className="b1" d="M582 263V270M589 263V270M596 263V270M603 263V270M610 263V270M617 263V270M624 263V270M631 263V270M638 263V270"></path>
                <path className="b0" d="M645 263V270"></path>
              </g>
              <rect className="wh-5" x="556" y="262" width="5" height="9" fill="var(--illos-spark,var(--_spark))"></rect>
              <g className="seq-r6">
                <path className="tx" d="M556 282V287.7L557.3 289H559.7L561 287.7V282 M564 285.5H567 M569.5 289L572 282L574.5 289M570.3 286.8H573.7"></path>
                <path className="b1" d="M582 282V289M589 282V289M596 282V289M603 282V289M610 282V289M617 282V289"></path>
                <circle className="dot" cx="631" cy="285.5" r="2.4"></circle>
              </g>
              <rect className="wh-6" x="556" y="281" width="5" height="9" fill="var(--illos-spark,var(--_spark))"></rect>
            </g>
          </svg>
        </div>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800 mb-3">
            Welcome to 4DNA! You now have access to all premium features.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-blue-600">
            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-600"></div>
            Redirecting to dashboard...
          </div>
        </div>
      </div>

      {/* Right side - Process Cards */}
      <div className="space-y-6">
        <div className="mb-6">
          <h3 className="text-sm font-mono text-gray-500 mb-2">Process</h3>
          <h2 className="text-3xl font-bold text-gray-900">
            Three steps.
            <br />
            <span className="text-gray-400">Infinite discoveries.</span>
          </h2>
        </div>

        {/* Step 1 Card */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-shadow duration-300">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-gray-300">I</span>
                <h3 className="text-xl font-bold text-gray-900">Upload your DNA file</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                Connect your genetic data in minutes. We support 23andMe, AncestryDNA, and other major providers.
              </p>
            </div>
          </div>
        </div>

        {/* Step 2 Card */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-shadow duration-300">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-gray-300">II</span>
                <h3 className="text-xl font-bold text-gray-900">AI analyzes your genome</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                Our AI engine scans millions of genetic variants and cross-references peer-reviewed research.
              </p>
            </div>
          </div>
        </div>

        {/* Step 3 Card */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-shadow duration-300">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-gray-300">III</span>
                <h3 className="text-xl font-bold text-gray-900">Receive personalized insights</h3>
              </div>
              <p className="text-gray-600 leading-relaxed">
                Get actionable health insights in under 30 seconds. Your results are secure, private, and yours.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Button */}
        <div className="pt-4">
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
          >
            Go to Dashboard Now →
          </button>
        </div>
      </div>
    </div>
  </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}