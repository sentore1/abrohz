import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function DataProtectionPage() {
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
          Data Protection
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          At FourDNA, protecting your genetic data is our highest priority. We implement multiple layers of security to ensure your information remains private and secure.
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Encryption</h2>
            <p className="text-sm text-gray-600">
              All genetic data is encrypted at rest using AES-256 encryption and in transit using TLS 1.3. Your data is protected with military-grade encryption standards.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Access Control</h2>
            <p className="text-sm text-gray-600">
              We implement strict role-based access controls. Only authorized personnel with legitimate need can access systems, and all access is logged and monitored.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Data Isolation</h2>
            <p className="text-sm text-gray-600">
              Each analysis runs in an isolated environment. Your genetic data is never mixed with other users' data and is processed in secure, sandboxed containers.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">HIPAA Compliance</h2>
            <p className="text-sm text-gray-600">
              Our infrastructure is HIPAA-compliant, meeting stringent requirements for protecting sensitive health information.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Zero-Knowledge Architecture</h2>
            <p className="text-sm text-gray-600">
              We employ zero-knowledge encryption techniques where possible, meaning we cannot access your unencrypted data even if we wanted to.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Regular Audits</h2>
            <p className="text-sm text-gray-600">
              We conduct regular security audits and penetration testing to identify and address potential vulnerabilities before they can be exploited.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Your Rights</h2>
            <ul className="list-disc pl-6 text-sm text-gray-600 space-y-2">
              <li>Access your data at any time</li>
              <li>Request data correction or deletion</li>
              <li>Export your data in machine-readable format</li>
              <li>Withdraw consent for data processing</li>
              <li>Lodge complaints with regulatory authorities</li>
            </ul>
          </section>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
