import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function DisclaimerPage() {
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
          Medical Disclaimer
        </h1>

        <div className="space-y-8">
          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Not Medical Advice</h2>
            <p className="text-sm text-gray-600 mb-4">
              FourDNA's genetic analysis and insights are not intended to diagnose, treat, cure, or prevent any disease. The information provided should not replace consultation with qualified healthcare professionals.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Consult Healthcare Professionals</h2>
            <p className="text-sm text-gray-600 mb-4">
              Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition. Never disregard professional medical advice or delay seeking it because of information from FourDNA.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Genetic Information Limitations</h2>
            <p className="text-sm text-gray-600 mb-4">
              Genetic predisposition does not guarantee that you will develop a particular condition. Many factors including lifestyle, environment, and other genetic variations influence health outcomes.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Research-Based Insights</h2>
            <p className="text-sm text-gray-600 mb-4">
              Our insights are based on peer-reviewed scientific research. However, genetic science is constantly evolving, and new discoveries may change the interpretation of genetic variants.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Emergency Medical Situations</h2>
            <p className="text-sm text-gray-600">
              If you think you may have a medical emergency, call your doctor or emergency services immediately. FourDNA does not provide emergency medical services.
            </p>
          </section>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
