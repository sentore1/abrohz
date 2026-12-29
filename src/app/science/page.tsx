import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function SciencePage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Component */}
      <Navigation />

      <div className="w-full px-3 lg:px-4 py-24 lg:py-32 mt-9">
        {/* Back Button */}
        <Link href="/" passHref>
          <button className="text-gray-600 hover:text-gray-800 mb-6">
            &larr; Back
          </button>
        </Link>

        {/* Title */}
        <h1 className="text-sm font-bold text-gray-900 mb-6">
          The Science Behind Your DNA Insights
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we utilize the latest advancements in genetic research and artificial intelligence to offer you precise, actionable insights. Our science-backed process ensures that you're not only getting data, but valuable knowledge to help transform your health, fitness, and wellness.
        </p>

        {/* Scientific Breakdown */}
        <div className="grid gap-8 md:grid-cols-2">
          {[ 
            { title: "Genetic Sequencing", description: "We use high-throughput DNA sequencing technologies to decode your genome with exceptional accuracy." },
            { title: "AI-Powered Data Analysis", description: "Advanced AI algorithms interpret your genetic data, finding patterns that are invisible to the human eye." },
            { title: "Genetic Markers for Health", description: "We identify key genetic markers that can inform you about your predisposition to certain health conditions." },
            { title: "Ancestral DNA Mapping", description: "Using the latest methods in genealogy, we trace your ancestral origins to reveal the history encoded in your genes." },
            { title: "Cutting-Edge Research Partnerships", description: "We collaborate with top scientific institutions to stay ahead of the curve and integrate the latest findings into our platform." },
            { title: "Precision Nutrition", description: "Our platform considers your genetic variations to create personalized nutrition plans based on your DNA." }
          ].map((item, i) => (
            <div key={i} className="p-6 bg-white rounded-xl transition duration-300 ease-in-out">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-sm text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
