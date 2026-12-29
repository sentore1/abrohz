import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function CookiesPage() {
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
          Cookie Policy
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          This Cookie Policy explains how FourDNA uses cookies and similar technologies to recognize you when you visit our platform.
        </p>

        <div className="space-y-8">
          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">What Are Cookies?</h2>
            <p className="text-sm text-gray-600">
              Cookies are small data files placed on your device when you visit a website. They help us provide you with a better experience by remembering your preferences and understanding how you use our platform.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Types of Cookies We Use</h2>
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-2">Essential Cookies</h3>
                <p className="text-sm text-gray-600">
                  Required for the platform to function properly. These include authentication, security, and session management cookies.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-2">Analytics Cookies</h3>
                <p className="text-sm text-gray-600">
                  Help us understand how visitors interact with our platform by collecting and reporting information anonymously.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-2">Preference Cookies</h3>
                <p className="text-sm text-gray-600">
                  Remember your settings and preferences, such as language selection and display options.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Managing Cookies</h2>
            <p className="text-sm text-gray-600">
              You can control and manage cookies through your browser settings. However, disabling certain cookies may affect the functionality of our platform.
            </p>
          </section>
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
