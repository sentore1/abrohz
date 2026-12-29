import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function AboutPage() {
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
          About FourDNA
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">FourDNA</span>, we believe that understanding your DNA is the key to unlocking personalized health insights. Our mission is to make genetic analysis accessible, accurate, and actionable for everyone.
        </p>

        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Our Mission</h2>
            <p className="text-sm text-gray-600">
              We're dedicated to democratizing access to genetic insights through cutting-edge AI technology and clinical-grade analysis. Our platform processes billions of genetic markers to deliver personalized health recommendations.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Our Vision</h2>
            <p className="text-sm text-gray-600">
              To become the world's most trusted platform for genetic analysis, empowering individuals to make informed decisions about their health, fitness, and wellness based on their unique DNA.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Our Technology</h2>
            <p className="text-sm text-gray-600">
              We combine advanced artificial intelligence with clinical-grade sequencing technology to analyze your genetic data with unprecedented precision and speed.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Our Commitment</h2>
            <p className="text-sm text-gray-600">
              Your privacy and data security are our top priorities. We use enterprise-grade encryption and HIPAA-compliant infrastructure to protect your genetic information.
            </p>
          </div>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
