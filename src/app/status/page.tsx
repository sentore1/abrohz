import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function StatusPage() {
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
          System Status
        </h1>

        <div className="space-y-6">
          <div className="p-6 border border-green-500 bg-green-50 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <h2 className="text-sm font-semibold text-gray-900">All Systems Operational</h2>
            </div>
            <p className="text-sm text-gray-600">
              All FourDNA services are running smoothly. Last updated: December 29, 2026
            </p>
          </div>

          <div className="space-y-4">
            {[
              { name: "DNA Upload Service", status: "Operational" },
              { name: "Analysis Engine", status: "Operational" },
              { name: "Dashboard", status: "Operational" },
              { name: "API", status: "Operational" },
              { name: "Authentication", status: "Operational" },
              { name: "Data Storage", status: "Operational" }
            ].map((service, i) => (
              <div key={i} className="p-4 border border-gray-200 rounded-lg flex items-center justify-between">
                <span className="text-sm font-medium text-gray-900">{service.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span className="text-sm text-gray-600">{service.status}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 border border-gray-200 rounded-lg">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Subscribe to Updates</h2>
            <p className="text-sm text-gray-600">
              Want to receive notifications about system status? Contact us at <a href="mailto:support@fourdna.com" className="text-blue-600 hover:underline">support@fourdna.com</a>
            </p>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
