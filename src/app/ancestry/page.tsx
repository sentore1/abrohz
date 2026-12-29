import Link from "next/link";
import Header from "@/components/navbar";
import Footer from "@/components/footer";

export default function AncestryPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Component */}
      <Header />

      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Back Button */}
        <Link href="/" passHref>
          <button className="text-gray-600 hover:text-gray-800 mb-6">
            &larr; Back
          </button>
        </Link>

        {/* Title */}
        <h1 className="text-sm font-bold text-gray-900 mb-6">
          Unlock Your Ancestry with DNA Insights
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we help you explore your ancestry and uncover the story of your genetic lineage. Discover the regions and countries your ancestors came from, trace family migrations, and learn more about your heritage with our cutting-edge DNA analysis tools.
        </p>

        {/* Ancestry Features Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">What You Can Learn from Your Ancestry Test</h2>
          <p className="text-sm text-gray-600 mb-6">
            Our ancestry DNA test reveals your genetic roots and connects you with your heritage. Here’s what you can uncover:
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                title: "Ethnicity Estimate",
                description: "Discover the diverse regions and countries that make up your unique genetic heritage."
              },
              {
                title: "Ancestral Origins",
                description: "Trace the migration paths of your ancestors and see how they moved across the globe over generations."
              },
              {
                title: "Family Tree Mapping",
                description: "Build a family tree based on your genetic data and connect with distant relatives who share your DNA."
              },
              {
                title: "Deep Ancestral Insights",
                description: "Gain deep insights into the ancient populations your ancestors belonged to, including Neanderthal or Denisovan ancestry."
              },
              {
                title: "Genetic Matches",
                description: "Find genetic matches with others who have taken the test, and explore family connections worldwide."
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Why Choose Us for Your Ancestry Test */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">
            Why Choose Our Ancestry Test?
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            We use state-of-the-art technology and advanced algorithms to ensure the most accurate and detailed ancestry results. Here's why we're the best choice for your ancestry journey:
          </p>
          <ul className="list-disc pl-6 space-y-3 text-sm text-gray-600">
            <li>Accurate, science-backed ethnicity estimates.</li>
            <li>Advanced matching system to help you connect with distant relatives.</li>
            <li>Clear, easy-to-understand reports that are accessible to everyone.</li>
            <li>Comprehensive, interactive tools to explore your ancestral roots.</li>
            <li>Privacy-focused with a secure, GDPR-compliant platform to protect your data.</li>
          </ul>
        </section>

        {/* Call to Action Section */}
        <section className="text-center bg-blue-600 text-white p-12 rounded-xl mb-12">
          <h2 className="text-2xl font-semibold mb-4">Start Your Ancestry Journey Today</h2>
          <p className="mb-6">
            Ready to discover your roots? Our ancestry test will provide you with valuable insights into your family history and genetic heritage. Don’t wait, take the first step today!
          </p>
          <Link href="/signup" passHref>
            <button className="bg-white text-blue-600 px-6 py-3 rounded-full text-lg font-semibold hover:bg-gray-100">
              Order Your Test Now
            </button>
          </Link>
        </section>


      </div>
       {/* Footer Component */}
         <Footer />
    </div>
  );
}
