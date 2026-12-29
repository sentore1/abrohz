import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function GDPRCompliancePage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Component */}
      <Navigation />

      <div className="w-full px-3 lg:px-4 py-24 lg:py-32 mt-9">
        {/* Back Home Link */}
        <Link href="/" passHref>
          <button className="text-gray-600 hover:text-gray-800 mb-6">
            &larr; Back to Home
          </button>
        </Link>

        {/* Title */}
        <h1 className="text-sm font-bold text-gray-900 mb-6">
          GDPR Compliance at fourdna.com
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we take privacy and data protection seriously. In line with the General Data Protection Regulation (GDPR), we are committed to safeguarding your personal data and ensuring your privacy rights are respected.
        </p>

        {/* GDPR Overview */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">What is GDPR?</h2>
          <p className="text-sm text-gray-700 mb-4">
            The General Data Protection Regulation (GDPR) is a European Union regulation that governs the processing of personal data. It ensures that individuals' privacy and data rights are protected and that organizations handle personal data responsibly.
          </p>
          <p className="text-sm text-gray-700 mb-4">
            GDPR applies to all companies and organizations that collect or process personal data of individuals residing in the EU, regardless of the company's location. At fourdna.com, we fully comply with GDPR requirements to give you control over your personal data.
          </p>
        </section>

        {/* Your Rights Under GDPR */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Your Rights Under GDPR</h2>
          <p className="text-sm text-gray-700 mb-4">
            As part of our commitment to GDPR compliance, we ensure that you have full access to your data and can exercise the following rights:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Right to Access:</strong> You have the right to request access to the personal data we hold about you.</li>
            <li><strong>Right to Rectification:</strong> You can correct inaccurate or incomplete information about yourself.</li>
            <li><strong>Right to Erasure (Right to be Forgotten):</strong> You can request that we delete your personal data when it's no longer necessary for the purposes we collected it for.</li>
            <li><strong>Right to Restriction of Processing:</strong> You can request that we limit the processing of your personal data in certain situations.</li>
            <li><strong>Right to Data Portability:</strong> You can request that your data be provided to you in a structured, commonly used, and machine-readable format.</li>
            <li><strong>Right to Object:</strong> You can object to the processing of your personal data in certain circumstances, including for direct marketing purposes.</li>
          </ul>
        </section>

        {/* Data Processing at fourdna.com */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">How We Process Your Data</h2>
          <p className="text-sm text-gray-700 mb-4">
            We process personal data only for specific purposes, such as providing our services, improving user experience, and complying with legal obligations. The categories of personal data we collect and process include:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Personal Identification Information:</strong> Name, email address, contact details, etc.</li>
            <li><strong>Genetic Data:</strong> DNA test results and related information for providing personalized insights.</li>
            <li><strong>Usage Data:</strong> Information on how you interact with our platform (e.g., browsing history, clicks).</li>
            <li><strong>Health Information:</strong> Information provided by you for health and wellness insights (e.g., fitness goals).</li>
          </ul>
        </section>

        {/* Data Storage and Retention */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Data Storage and Retention</h2>
          <p className="text-sm text-gray-700 mb-4">
            Your personal data is stored securely using industry-standard encryption technologies. We retain your data only for as long as necessary to fulfill the purposes outlined in this policy, after which it is securely deleted or anonymized.
          </p>
        </section>

        {/* How You Can Exercise Your Rights */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Exercising Your Rights</h2>
          <p className="text-sm text-gray-700 mb-4">
            To exercise any of your rights under GDPR, or if you have questions about how we handle your data, please contact us at:
          </p>
          <p className="text-sm text-gray-700 mb-4">
            <strong>Email:</strong> <a href="mailto:support@fourdna.com" className="text-gray-600 hover:text-gray-800">support@fourdna.com</a>
          </p>
          <p className="text-sm text-gray-700 mb-4">
            We are committed to responding to your requests within the timelines established by the GDPR.
          </p>
        </section>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
