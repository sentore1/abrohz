"use client";

import Link from "next/link";
import Header from "@/components/navbar";
import Footer from "@/components/footer";
import { FeatureGate } from "@/components/feature-gate";

function CommunityContent() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Back Button */}
        <Link href="/" passHref>
          <button className="text-blue-600 hover:text-blue-800 mb-6">
            &larr; Back
          </button>
        </Link>

        {/* Title */}
        <h1 className="text-4xl font-bold text-gray-900 mb-6">
          Join Our DNA Community
        </h1>

        {/* Introduction */}
        <p className="text-lg text-gray-700 mb-8">
          At <span className="font-semibold text-blue-600">4-DNA.com</span>, we believe that understanding your DNA is not just about data—it's about connecting with others who share your journey. Our community is built to provide support, share insights, and foster meaningful conversations about health, fitness, ancestry, and more.
        </p>

        {/* Community Features Section */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">What You Can Expect from Our Community</h2>
          <p className="text-gray-600 mb-6">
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
                description: "Be inspired by real-life success stories of people who’ve transformed their lives using DNA insights."
              },
              {
                title: "Collaborative Challenges",
                description: "Engage in fitness and health challenges with fellow members to achieve your goals together."
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Join Community Call-to-Action */}
        <section className="text-center bg-blue-600 text-white p-12 rounded-xl mb-12">
          <h2 className="text-2xl font-semibold mb-4">Ready to Join the Community?</h2>
          <p className="mb-6">
            Our community is a place to learn, grow, and thrive. Whether you're just starting to explore your DNA or you're already deep into your genetic journey, there’s a space for you here. Come join us!
          </p>
          <Link href="/signup" passHref>
            <button className="bg-white text-blue-600 px-6 py-3 rounded-full text-lg font-semibold hover:bg-gray-100">
              Sign Up Now
            </button>
          </Link>
        </section>
    </div>
  );
}

export default function CommunityPage() {
  return (
    <div>
      <Header />
      <FeatureGate feature="community_access">
        <CommunityContent />
      </FeatureGate>
      <Footer />
    </div>
  );
}
