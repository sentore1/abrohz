import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function BlogPage() {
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
          FourDNA Blog
        </h1>

        <p className="text-sm text-gray-700 mb-8">
          Stay updated with the latest insights on genetics, health, fitness, and personalized wellness.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          {[
            {
              title: "Understanding Your DNA Results",
              excerpt: "Learn how to interpret your genetic analysis results and what they mean for your health.",
              date: "December 15, 2026"
            },
            {
              title: "The Future of Personalized Medicine",
              excerpt: "Explore how genetic insights are transforming healthcare and wellness approaches.",
              date: "December 10, 2026"
            },
            {
              title: "Genetics and Fitness Performance",
              excerpt: "Discover how your DNA influences your athletic potential and recovery patterns.",
              date: "December 5, 2026"
            },
            {
              title: "Nutrition Based on Your Genes",
              excerpt: "Find out how personalized nutrition plans can optimize your health based on genetic variations.",
              date: "November 28, 2026"
            }
          ].map((post, i) => (
            <div key={i} className="p-6 border border-gray-200 rounded-lg">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">{post.title}</h2>
              <p className="text-xs text-gray-500 mb-3">{post.date}</p>
              <p className="text-sm text-gray-600">{post.excerpt}</p>
            </div>
          ))}
        </div>
      </div>

      <FooterSection />
    </div>
  );
}
