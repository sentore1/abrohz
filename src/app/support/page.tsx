import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function SupportPage() {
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
          Contact Support
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          Need help? Our support team is here to assist you with any questions or issues.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Email Support</h2>
            <p className="text-sm text-gray-600 mb-2">
              Send us an email and we'll respond within 24 hours:
            </p>
            <a href="mailto:support@fourdna.com" className="text-sm text-blue-600 hover:underline">
              support@fourdna.com
            </a>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Help Center</h2>
            <p className="text-sm text-gray-600 mb-2">
              Browse our comprehensive help documentation:
            </p>
            <Link href="/help" className="text-sm text-blue-600 hover:underline">
              Visit Help Center →
            </Link>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Community Forum</h2>
            <p className="text-sm text-gray-600 mb-2">
              Connect with other users and get community support:
            </p>
            <Link href="/community" className="text-sm text-blue-600 hover:underline">
              Join Community →
            </Link>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">System Status</h2>
            <p className="text-sm text-gray-600 mb-2">
              Check the current status of our platform:
            </p>
            <Link href="/status" className="text-sm text-blue-600 hover:underline">
              View Status →
            </Link>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
