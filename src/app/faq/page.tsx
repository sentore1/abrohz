import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function FAQPage() {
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
          Frequently Asked Questions
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          Find answers to common questions about FourDNA's genetic analysis platform.
        </p>

        <div className="space-y-6">
          {[
            {
              question: "What DNA testing services do you support?",
              answer: "We support DNA data from 23andMe, AncestryDNA, MyHeritage, FamilyTreeDNA, and other major providers. Simply upload your raw DNA file."
            },
            {
              question: "How long does the analysis take?",
              answer: "Our AI-powered analysis typically completes in under 30 seconds after you upload your DNA file."
            },
            {
              question: "Is my genetic data secure?",
              answer: "Yes. We use enterprise-grade encryption, HIPAA-compliant infrastructure, and zero-knowledge architecture to protect your data."
            },
            {
              question: "Can I delete my data?",
              answer: "Absolutely. You have full control over your data and can request deletion at any time from your account settings."
            },
            {
              question: "What insights will I receive?",
              answer: "You'll receive insights on health risks, fitness potential, nutrition optimization, drug response, and ancestry information based on your DNA."
            },
            {
              question: "Do you share my data with third parties?",
              answer: "No. We never sell or share your genetic data without your explicit consent. Your privacy is our priority."
            },
            {
              question: "Are the results medically actionable?",
              answer: "Our insights are for informational purposes. Always consult with healthcare professionals before making medical decisions."
            },
            {
              question: "How accurate is the analysis?",
              answer: "We use clinical-grade algorithms and reference peer-reviewed studies. However, genetic predisposition doesn't guarantee outcomes."
            }
          ].map((faq, i) => (
            <div key={i}>
              <h2 className="text-sm font-semibold text-gray-900 mb-2">{faq.question}</h2>
              <p className="text-sm text-gray-600">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
