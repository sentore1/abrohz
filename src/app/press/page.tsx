import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function PressPage() {
  return (
    <div className="bg-white min-h-screen">
      <Navigation />

      <div className="w-full px-3 lg:px-4 py-24 lg:py-32 mt-9">
        <Link href="/" passHref>
          <button className="text-gray-600 hover:text-gray-800 mb-6">
            &larr; Back
          </button>
        </Link>

        <h1 className="text-sm font-bold text-gray-900 mb-6">
          Press & Media
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          Latest news, press releases, and media coverage about FourDNA.
        </p>

        <div className="space-y-8">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Press Kit</h2>
            <p className="text-sm text-gray-600 mb-4">
              For media inquiries, please contact us at <a href="mailto:press@fourdna.com" className="text-blue-600 hover:underline">press@fourdna.com</a>
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Recent News</h2>
            <div className="space-y-4">
              {[
                {
                  title: "FourDNA Launches Revolutionary AI-Powered DNA Analysis Platform",
                  date: "December 2026",
                  outlet: "Tech News"
                },
                {
                  title: "Personalized Healthcare Takes a Leap Forward with FourDNA",
                  date: "November 2026",
                  outlet: "Health Innovation Today"
                }
              ].map((item, i) => (
                <div key={i} className="p-4 border border-gray-200 rounded">
                  <h3 className="text-sm font-medium text-gray-900">{item.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{item.outlet} • {item.date}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
