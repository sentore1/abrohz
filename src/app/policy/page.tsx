import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function PrivacyPolicyPage() {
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
          Privacy Policy
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, your privacy is of paramount importance. This privacy policy document outlines the types of personal information that is collected and recorded by <span className="font-semibold text-gray-900">fourdna.com</span> and how we use it. By using our services, you agree to the terms of this policy.
        </p>

        {/* Information Collection */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Information We Collect</h2>
          <p className="text-sm text-gray-700 mb-4">
            We collect personal information to provide you with the best experience on our platform. The types of information we collect include:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Personal Identification Information:</strong> Name, email address, phone number, and other contact information.</li>
            <li><strong>Genetic Information:</strong> DNA data uploaded by you from genetic testing services like 23andMe or Ancestry.com.</li>
            <li><strong>Usage Data:</strong> Information about how you interact with our website, including IP addresses, browser types, and activity logs.</li>
            <li><strong>Health Information:</strong> Data related to your health, fitness, and wellness goals that you share with us.</li>
          </ul>
        </section>

        {/* How We Use Your Data */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">How We Use Your Data</h2>
          <p className="text-sm text-gray-700 mb-4">
            The information we collect is used for the following purposes:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Provide Our Services:</strong> We use your data to analyze your DNA, provide health insights, and give you personalized fitness and wellness recommendations.</li>
            <li><strong>Improve User Experience:</strong> To make our platform more efficient, user-friendly, and responsive to your needs.</li>
            <li><strong>Communication:</strong> We may use your information to send you updates, promotions, or other communications related to our services.</li>
            <li><strong>Legal Requirements:</strong> We may be required to process your data to comply with legal obligations, resolve disputes, or enforce agreements.</li>
          </ul>
        </section>

        {/* Data Sharing */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Data Sharing</h2>
          <p className="text-sm text-gray-700 mb-4">
            We do not sell, rent, or trade your personal data to third parties. However, we may share your data with trusted third-party service providers who help us operate our platform, such as hosting services, email providers, and payment processors.
          </p>
          <p className="text-sm text-gray-700 mb-4">
            Any third-party service providers are bound by confidentiality agreements and are prohibited from using your data for any purpose other than to provide services to us.
          </p>
        </section>

        {/* Data Security */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Data Security</h2>
          <p className="text-sm text-gray-700 mb-4">
            We use industry-standard encryption technologies to protect your personal data. We implement a range of security measures to ensure the safety of your information and prevent unauthorized access, use, or disclosure.
          </p>
        </section>

        {/* Cookies */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Cookies</h2>
          <p className="text-sm text-gray-700 mb-4">
            Our website uses cookies to enhance your experience. Cookies are small text files stored on your device. These cookies allow us to remember your preferences, improve our services, and personalize content.
          </p>
          <p className="text-sm text-gray-700 mb-4">
            You can control cookie settings through your browser. However, disabling cookies may affect your ability to use certain features of our site.
          </p>
        </section>

        {/* Your Rights */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Your Rights</h2>
          <p className="text-sm text-gray-700 mb-4">
            As a user, you have the following rights regarding your personal data:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Right to Access:</strong> You can request a copy of the personal data we hold about you.</li>
            <li><strong>Right to Correct:</strong> You can request corrections to inaccurate or incomplete information.</li>
            <li><strong>Right to Erasure:</strong> You can request that we delete your personal data under certain circumstances.</li>
            <li><strong>Right to Object:</strong> You can object to the processing of your personal data for certain purposes.</li>
          </ul>
        </section>

        {/* Contact Us */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Contact Us</h2>
          <p className="text-sm text-gray-700 mb-4">
            If you have any questions or concerns about your privacy or this policy, please contact us:
          </p>
          <p className="text-sm text-gray-700 mb-4">
            <strong>Email:</strong> <a href="mailto:support@fourdna.com" className="text-gray-600 hover:text-gray-800">support@fourdna.com</a>
          </p>
        </section>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
