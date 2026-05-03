import React from "react";
import Link from "next/link";       
import Header from "@/components/navbar";
import Footer from "@/components/footer";


export default function SupportedDNATestsPage() {
    return (
      <div className="bg-white">
        {/* Header Component */}
        <Header />
  
        {/* Main Content */}
        <div className="max-w-4xl mx-auto px-6 py-12">
          {/* Back Button */}
          <Link href="/" passHref>
            <button className="text-gray-600 hover:text-gray-800 mb-6">
              &larr; Back
            </button>
          </Link>
  
          {/* Title */}
          <h1 className="text-sm font-bold text-gray-900 mb-6">
            Supported DNA Tests
          </h1>
  
          {/* Introduction */}
          <p className="text-sm text-gray-700 mb-8">
            Explore the variety of supported DNA tests available at{" "}
            <span className="font-semibold text-gray-900">4-DNA.com</span>. We provide detailed insights into your health, fitness, nutrition, and ancestry based on cutting-edge genetic analysis.
          </p>
  
          {/* DNA Test Categories */}
          <div className="grid gap-8 md:grid-cols-2">
            {[
              { title: "Health Insights", description: "Gain deep insights into your health, including predispositions, genetic markers, and more." },
              { title: "Fitness Profile", description: "Understand your genetic potential for fitness, recovery, and performance." },
              { title: "Nutrition Analysis", description: "Get personalized nutrition advice based on your unique genetic makeup." },
              { title: "Ancestry", description: "Trace your roots and uncover your ancestral heritage through DNA analysis." }
            ].map((test, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-sm font-semibold text-gray-900 mb-2">{test.title}</h3>
                <p className="text-sm text-gray-600">{test.description}</p>
              </div>
            ))}
          </div>
  
          {/* Resources Section */}
          <div className="mt-12">
            <h2 className="text-sm font-semibold text-gray-900 mb-6">Resources</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {[
                { title: "Science & Research", description: "Learn more about the scientific foundations of DNA testing and the latest research." },
                { title: "Help Center", description: "Find answers to your questions and get help with our support center." },
                { title: "Community", description: "Join our community to connect with others who are exploring their genetic journeys." },
                { title: "Blog", description: "Stay up to date with the latest articles, updates, and genetic health tips on our blog." }
              ].map((resource, i) => (
                <div
                  key={i}
                  className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
                >
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">{resource.title}</h3>
                  <p className="text-sm text-gray-600">{resource.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
  
        {/* Footer Component */}
        <Footer />
      </div>
    );
  }