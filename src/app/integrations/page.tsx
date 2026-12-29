import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function IntegrationsPage() {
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
          Integrations
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          Connect FourDNA with your favorite health and fitness apps to get the most out of your genetic insights.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          {[
            {
              name: "Health Apps",
              description: "Sync your genetic insights with popular health tracking applications for comprehensive wellness monitoring."
            },
            {
              name: "Fitness Trackers",
              description: "Connect wearable devices to combine genetic data with real-time fitness metrics for optimized training."
            },
            {
              name: "Nutrition Apps",
              description: "Integrate meal planning apps with your genetic nutrition profile for personalized dietary recommendations."
            },
            {
              name: "Electronic Health Records",
              description: "Securely share genetic insights with healthcare providers through EHR integration."
            },
            {
              name: "API Access",
              description: "Build custom integrations using our developer API for seamless data exchange."
            },
            {
              name: "Third-Party Services",
              description: "Connect with wellness coaches, genetic counselors, and healthcare professionals."
            }
          ].map((integration, i) => (
            <div key={i} className="p-6 border border-gray-200 rounded-lg">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">{integration.name}</h2>
              <p className="text-sm text-gray-600">{integration.description}</p>
            </div>
          ))}
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
