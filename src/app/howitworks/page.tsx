import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function HowItWorksPage() {
  return (
    <div className="bg-white">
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
          How It Works
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          Discover how <span className="font-semibold text-gray-900">fourdna.com</span> works and how we help you unlock the power of your DNA with personalized insights. From uploading your DNA to receiving detailed reports, it's easy to get started.
        </p>

        {/* Step-by-Step Process */}
        <div className="grid gap-8 md:grid-cols-2">
          <div className="step-card">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Step 1: Upload Your DNA Data</h3>
            <p className="text-sm text-gray-600">
              Upload your DNA data from major providers such as 23andMe, Ancestry, or other services. Our platform supports a wide range of file types for easy integration.
            </p>
          </div>

          <div className="step-card">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Step 2: AI-Powered Analysis</h3>
            <p className="text-sm text-gray-600">
              Once your data is uploaded, our advanced AI technology analyzes your genetic data. We generate precise, scientifically-backed insights that are tailored specifically to you.
            </p>
          </div>

          <div className="step-card">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Step 3: Explore Your DNA Insights</h3>
            <p className="text-sm text-gray-600">
              Our interactive dashboard makes it easy to explore your genetic data. From health to fitness and ancestry, visualize your results in an intuitive and easy-to-understand format.
            </p>
          </div>

          <div className="step-card">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Step 4: Receive Actionable Reports</h3>
            <p className="text-sm text-gray-600">
              After analyzing your data, you’ll receive a comprehensive report with actionable insights. Whether it’s for fitness, nutrition, or ancestry, the reports are scientifically accurate and easy to follow.
            </p>
          </div>

          <div className="step-card">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Step 5: Use Your Insights for Better Health</h3>
            <p className="text-sm text-gray-600">
              Utilize the insights gained from your DNA to make better health and wellness decisions. With personalized recommendations, you can take charge of your fitness, diet, and overall well-being.
            </p>
          </div>

          <div className="step-card">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Step 6: Stay Secure and Private</h3>
            <p className="text-sm text-gray-600">
              We take your privacy seriously. Your data is securely stored, and we ensure that all our processes are GDPR-compliant to protect your personal and genetic information.
            </p>
          </div>
        </div>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
