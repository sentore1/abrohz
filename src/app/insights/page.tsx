import Link from "next/link";
import Header from "@/components/navbar";
import Footer from "@/components/footer";

export default function InsightsPage() {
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
          Explore Your Genetic Insights
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we dive deep into your genetic makeup to provide insights that can transform your lifestyle. Whether it's improving your fitness, optimizing your nutrition, or learning more about your ancestry, we make sure that the data works for you.
        </p>

        {/* Sections List */}
        <div className="grid gap-8 md:grid-cols-2">
          {[ 
            { title: "Health Insights", description: "Unlock personalized health recommendations based on your genetic data to optimize your well-being." },
            { title: "Fitness Profile", description: "Discover your genetic potential for fitness, including strengths and areas for improvement." },
            { title: "Nutrition Analysis", description: "Get nutrition insights tailored to your DNA, helping you make informed choices for a healthy lifestyle." },
            { title: "Ancestry", description: "Trace your roots and explore the unique genetic history that makes you who you are." },
            { title: "Science & Research", description: "Access the latest scientific research related to genetic studies and DNA analysis." },
            { title: "Help Center", description: "Find answers to common questions and get support to make the most of your DNA analysis." },
            { title: "Community", description: "Join a community of people on the same journey of discovering the power of their DNA." },
            { title: "Blog", description: "Read articles and updates about genetic testing, health, fitness, and the latest trends in genomics." }
          ].map((item, i) => (
            <div key={i} className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-sm text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Component */}
      <Footer />
    </div>
  );
}
