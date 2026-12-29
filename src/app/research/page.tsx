import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function ResearchPage() {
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
          Research & Publications
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          FourDNA is built on peer-reviewed scientific research. Our platform references thousands of published studies to provide evidence-based genetic insights.
        </p>

        <div className="space-y-8">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Our Research Foundation</h2>
            <p className="text-sm text-gray-600 mb-4">
              We analyze your DNA against a comprehensive database of scientific literature, including studies on:
            </p>
            <ul className="list-disc pl-6 text-sm text-gray-600 space-y-2">
              <li>Genetic markers for disease predisposition</li>
              <li>Pharmacogenomics and drug response</li>
              <li>Nutrigenomics and dietary optimization</li>
              <li>Exercise genetics and fitness performance</li>
              <li>Ancestry and population genetics</li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Scientific Advisory Board</h2>
            <p className="text-sm text-gray-600">
              Our team of geneticists, bioinformaticians, and clinical researchers ensures the accuracy and clinical relevance of our genetic analysis platform.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Collaborate With Us</h2>
            <p className="text-sm text-gray-600">
              Interested in research collaboration? Contact us at <a href="mailto:research@fourdna.com" className="text-blue-600 hover:underline">research@fourdna.com</a>
            </p>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
