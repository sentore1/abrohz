"use client";
import Link from "next/link";
import { Instagram } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribeStatus, setSubscribeStatus] = useState("");
  const overlayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hintTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleOverlayHover = () => {
    hintTimerRef.current = setTimeout(() => setShowHint(true), 2000);
    overlayTimerRef.current = setTimeout(() => setIsModalOpen(false), 5000);
  };

  const handleOverlayLeave = () => {
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    setShowHint(false);
  };

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    };
  }, []);

  return (
    <footer className="bg-white border-t border-gray-100">
      <div className="container mx-auto px-4 py-20">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-8 mb-40 text-xs">
          {/* Logo Column */}
          <div className="flex justify-start">
            <img src="/logo.png" alt="4-DNA Logo" className="h-12 w-auto" />
          </div>

          {/* Product Column */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4 text-xs">Product</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/features"
                  className="text-gray-600 hover:text-gray-800 text-xs"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="text-gray-600 hover:text-gray-800 text-xs"
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="text-gray-600 hover:text-gray-800 text-xs"
                >
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/supported-dna-tests" className="text-gray-600 hover:text-gray-800 text-xs">
                  Supported DNA Tests
                </Link>
              </li>
            </ul>
          </div>

          {/* Reports Column */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4 text-xs">Reports</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/insights" className="text-gray-600 hover:text-gray-800 text-xs">
                  Health Insights
                </Link>
              </li>
              <li>
                <Link href="/fitness" className="text-gray-600 hover:text-gray-800 text-xs">
                  Fitness Profile
                </Link>
              </li>
              <li>
                <Link href="/nutrition" className="text-gray-600 hover:text-gray-800 text-xs">
                  Nutrition Analysis
                </Link>
              </li>
              <li>
                <Link href="/ancestry" className="text-gray-600 hover:text-gray-800 text-xs">
                  Ancestry
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources Column */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4 text-xs">Resources</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/science" className="text-gray-600 hover:text-gray-800 text-xs">
                  Science & Research
                </Link>
              </li>
              <li>
                <Link href="/help" className="text-gray-600 hover:text-gray-800 text-xs">
                  Help Center
                </Link>
              </li>
              <li>
                <Link href="/community" className="text-gray-600 hover:text-gray-800 text-xs">
                  Community
                </Link>
              </li>
              <li>
                <Link href="mailto:sentore@yahoo.com" className="text-gray-600 hover:text-gray-800 text-xs">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal Column */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4 text-xs">Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/policy" className="text-gray-600 hover:text-gray-800 text-xs">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-gray-600 hover:text-gray-800 text-xs">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/datasecurity" className="text-gray-600 hover:text-gray-800 text-xs">
                  Data Security
                </Link>
              </li>
              <li>
                <Link href="/compliance" className="text-gray-600 hover:text-gray-800 text-xs">
                  GDPR Compliance
                </Link>
              </li>
            </ul>
          </div>

          {/* Subscribe Column */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4 text-xs">Subscribe</h3>
            <form className="relative" onSubmit={async (e) => {
              e.preventDefault();
              if (email) {
                try {
                  const res = await fetch('/api/subscribe', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email })
                  });
                  if (res.ok) {
                    setSubscribeStatus("Thank you!");
                    setEmail("");
                    setTimeout(() => setSubscribeStatus(""), 3000);
                  } else {
                    setSubscribeStatus("Failed. Try again.");
                  }
                } catch (error) {
                  setSubscribeStatus("Error occurred.");
                }
              }
            }}>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 pr-14 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-500 text-xs placeholder:text-xs"
              />
              <button
                type="submit"
                className="absolute right-1 top-1 bottom-1 px-2 bg-blue-600 text-white rounded-md hover:bg-blue-600 focus:outline-none text-[10px] font-medium"
              >
                Send
              </button>
            </form>
            {subscribeStatus && <p className="text-xs text-green-600 mt-2">{subscribeStatus}</p>}
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-end md:items-center pt-8 border-t border-gray-200 text-xs">
          <div className="text-gray-600 mb-4 md:mb-0">
            © {currentYear} 4-DNA - Unlock your genetic potential with privacy and precision by{" "}
            <a href="https://instagram.com/fourdna" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-gray-800">@fourdna</a>
          </div>

          <div className="flex items-center space-x-4 self-end md:self-auto">
            <button
              onClick={() => setIsModalOpen(true)}
              className="text-gray-600 hover:text-gray-800 text-xs font-medium"
            >
              More Options
            </button>
            <a href="https://instagram.com/fourdna" className="text-gray-400 hover:text-gray-500 flex items-center gap-2">
              <Instagram className="h-5 w-5" />
              <span className="text-xs">@fourdna</span>
            </a>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 cursor-pointer transition-opacity"
          onClick={() => setIsModalOpen(false)}
          onMouseEnter={handleOverlayHover}
          onMouseLeave={handleOverlayLeave}
        >
          <div
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold mb-4">Additional Options</h2>
            <ul className="space-y-2">
              <li><Link href="/howitworks" className="text-gray-600 hover:text-gray-800">How It Works</Link></li>
              <li><Link href="/science" className="text-gray-600 hover:text-gray-800">Our Science</Link></li>
              <li><Link href="/help" className="text-gray-600 hover:text-gray-800">Support</Link></li>
            </ul>
            <button
              onClick={() => setIsModalOpen(false)}
              className="mt-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm"
            >
              Close
            </button>
          </div>
          {showHint && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-4 py-2 rounded text-xs">
              Click anywhere to close
            </div>
          )}
        </div>
      )}
    </footer>
  );
}
