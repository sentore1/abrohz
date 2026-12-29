import Link from "next/link";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";

export default function HelpCenterScienceCommunityBlogPage() {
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
          Resources to Enhance Your DNA Journey
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we provide a wealth of resources to help you better understand your genetic data. From expert research to a vibrant community, we're here to support your journey.
        </p>

        {/* Help Center Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Help Center</h2>
          <p className="text-sm text-gray-600 mb-6">
            Our Help Center is here to assist you with any questions or issues you may encounter. Whether you're unsure how to upload your DNA data or need help interpreting your results, we've got you covered.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "Getting Started", description: "Learn how to upload your DNA and get started with your analysis." },
              { title: "Account Settings", description: "Manage your profile and privacy settings." },
              { title: "Understanding Your Results", description: "Help with interpreting your fitness, nutrition, and ancestry reports." },
              { title: "Contact Support", description: "Reach out to our support team for more help." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.description}</p>
                <Link href="/help-center" passHref>
                  <button className="text-gray-600 hover:text-gray-800 mt-2 text-sm">Learn More</button>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Science & Research Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Science & Research</h2>
          <p className="text-sm text-gray-600 mb-6">
            We are committed to advancing the science of genomics and personalized health. Our research section provides in-depth resources and articles to help you understand the science behind your DNA analysis.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "Genetic Research", description: "Stay updated on the latest discoveries in genetics and how they influence health." },
              { title: "DNA Analysis Methodology", description: "Learn about the cutting-edge technology and algorithms used to analyze your genetic data." },
              { title: "Health Research Publications", description: "Explore studies and papers that connect genetics to wellness and fitness." },
              { title: "Scientific Partnerships", description: "Read about our collaborations with top research institutions and universities." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.description}</p>
                <Link href="/science-research" passHref>
                  <button className="text-gray-600 hover:text-gray-800 mt-2 text-sm">Learn More</button>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Community Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Community</h2>
          <p className="text-sm text-gray-600 mb-6">
            Join our thriving community of DNA enthusiasts, health optimizers, and genetic explorers. Connect with like-minded individuals, share experiences, and learn from each other.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "Forums & Discussions", description: "Engage in meaningful conversations about genetics, health, fitness, and more." },
              { title: "Events & Webinars", description: "Participate in events to stay up-to-date with the latest in DNA science and wellness." },
              { title: "Genetic Meetups", description: "Meet people in your area who share your passion for genetics." },
              { title: "Collaborative Projects", description: "Join community-led research or health projects to advance DNA understanding." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.description}</p>
                <Link href="/community" passHref>
                  <button className="text-gray-600 hover:text-gray-800 mt-2 text-sm">Join Now</button>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Blog Section */}
        <section>
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Blog</h2>
          <p className="text-sm text-gray-600 mb-6">
            Our blog offers a treasure trove of articles, tips, and stories on genetics, health, wellness, and more. Dive into our insightful blog posts and stay informed on the latest trends in DNA science.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "The Future of DNA Analysis", description: "Explore the future of personalized health and DNA science." },
              { title: "Fitness and Genetics: A Winning Combination", description: "Learn how your genetics can unlock your fitness potential." },
              { title: "Nutrition and Your Genes", description: "Discover the role of genetics in how your body processes food." },
              { title: "Ancestral Insights from Your DNA", description: "Find out what your genetic data can tell you about your ancestral roots." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600">{item.description}</p>
                <Link href="/blog" passHref>
                  <button className="text-gray-600 hover:text-gray-800 mt-2 text-sm">Read More</button>
                </Link>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
