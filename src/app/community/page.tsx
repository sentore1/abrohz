import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function CommunityPage() {
  return (
    <div className="bg-white min-h-screen">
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
          Join Our DNA Community
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we believe that understanding your DNA is not just about data it's about connecting with others who share your journey. Our community is built to provide support, share insights, and foster meaningful conversations about health, fitness, ancestry, and more.
        </p>

        {/* Community Features Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">What You Can Expect from Our Community</h2>
          <p className="text-sm text-gray-600 mb-6">
            When you join our community, you get exclusive access to a range of features designed to keep you informed and connected:
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                title: "Discussion Forums",
                description: "Participate in DNA-focused discussions, ask questions, and share your experiences with others."
              },
              {
                title: "Live Q&A Sessions",
                description: "Join live sessions with experts to answer all your burning questions about genetics, health, and fitness."
              },
              {
                title: "Exclusive Resources",
                description: "Access curated content including articles, podcasts, and webinars to expand your knowledge."
              },
              {
                title: "Member Success Stories",
                description: "Be inspired by real-life success stories of people who've transformed their lives using DNA insights."
              },
              {
                title: "Collaborative Challenges",
                description: "Engage in fitness and health challenges with fellow members to achieve your goals together."
              },
            ].map((feature, i) => (
              <div key={i}>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <FooterSection />
    </div>
  );
}
