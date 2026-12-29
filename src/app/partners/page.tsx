import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function PartnersPage() {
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
          Partners & Collaborations
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          FourDNA collaborates with leading healthcare providers, research institutions, and technology partners to advance personalized genomics.
        </p>

        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Healthcare Partners</h2>
            <p className="text-sm text-gray-600">
              We work with healthcare providers worldwide to integrate genetic insights into clinical practice, improving patient outcomes through personalized treatment plans.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Research Institutions</h2>
            <p className="text-sm text-gray-600">
              Our partnerships with leading universities and research centers ensure our platform stays at the forefront of genetic science and innovation.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Technology Partners</h2>
            <p className="text-sm text-gray-600">
              We collaborate with AI and cloud infrastructure leaders to deliver fast, secure, and accurate genetic analysis at scale.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Become a Partner</h2>
            <p className="text-sm text-gray-600">
              Interested in partnering with FourDNA? Contact us at <a href="mailto:partnerships@fourdna.com" className="text-blue-600 hover:underline">partnerships@fourdna.com</a>
            </p>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
