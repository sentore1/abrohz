import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function CareersPage() {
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
          Careers at FourDNA
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          Join our team of innovators working to revolutionize personalized healthcare through genetic insights. We're looking for passionate individuals who want to make a difference.
        </p>

        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-2">Why Work With Us?</h2>
            <ul className="list-disc pl-6 text-sm text-gray-600 space-y-2">
              <li>Work on cutting-edge AI and genomics technology</li>
              <li>Make a real impact on people's health and wellness</li>
              <li>Competitive salary and equity packages</li>
              <li>Flexible remote work options</li>
              <li>Comprehensive health benefits</li>
              <li>Continuous learning and development opportunities</li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Open Positions</h2>
            <p className="text-sm text-gray-600">
              We're currently building our team. Check back soon for open positions or send us your resume at <a href="mailto:careers@fourdna.com" className="text-blue-600 hover:underline">careers@fourdna.com</a>
            </p>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
