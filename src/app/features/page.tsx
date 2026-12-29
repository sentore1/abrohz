import Link from "next/link";
import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { UploadCloud, Monitor, FileText, Check, Lock } from "lucide-react";
export default function FeaturesPage() {
  return (
    <div className="bg-white">
      {/* Header Component */}
      <Navbar />

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Back Button */}
        <Link href="/" passHref>
          <button className="text-gray-600 hover:text-gray-800 mb-6">
            &larr; Back
          </button>
        </Link>

        {/* Title */}
        <h1 className="text-sm font-bold text-gray-900 mb-6">
          Unlock the Power of Your DNA with Advanced Features
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we harness the power of cutting-edge AI technology to decode your DNA and provide you with personalized insights. Explore your fitness potential, ancestral roots, and much more with our comprehensive DNA analysis.
        </p>

        {/* Features List */}
        <div className="grid gap-8 md:grid-cols-2">
          {[{
            title: "Upload DNA from Major Providers",
            description: "Easily upload your DNA from leading providers like 23andMe, Ancestry, and others.",
            icon: <UploadCloud className="h-4 w-4 text-gray-600 mr-3" />
          },
          {
            title: "AI-Powered Genome Analysis",
            description: "Leverage AI to analyze your genetic data with precision and accuracy.",
            icon: <Monitor className="h-4 w-4 text-gray-600 mr-3" />
          },
          {
            title: "Interactive Dashboard",
            description: "Explore your data with a beautiful, intuitive dashboard, designed to make complex data simple.",
            icon: <FileText className="h-4 w-4 text-gray-600 mr-3" />
          },
          {
            title: "Clear, Actionable Reports",
            description: "Receive clear, scientifically-backed reports tailored to your health and ancestry.",
            icon: <Check className="h-4 w-4 text-gray-600 mr-3" />
          },
          {
            title: "Secure and Private",
            description: "We prioritize your privacy with a secure, GDPR-compliant platform that protects your data.",
            icon: <Lock className="h-4 w-4 text-gray-600 mr-3" />
          }].map((feature, i) => (
            <div
              key={i}
              className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
            >
              <div className="flex items-center">
                {feature.icon}
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{feature.title}</h3>
              </div>
              <p className="text-sm text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Component */}
      <Footer />
    </div>
  );
}
