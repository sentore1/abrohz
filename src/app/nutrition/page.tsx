"use client";

import Link from "next/link";
import Header from "@/components/navbar";
import Footer from "@/components/footer";
import { ArrowLeft } from "lucide-react";
import { FeatureGate } from "@/components/feature-gate";

function NutritionContent() {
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
          Personalized Nutrition Analysis
        </h1>

        {/* Introduction */}
        <p className="text-lg text-gray-700 mb-8">
          At <span className="font-semibold text-blue-600">4-DNA.com</span>, we provide you with a comprehensive nutrition analysis tailored to your genetic profile. Our AI-powered platform evaluates your DNA to recommend optimal dietary choices and lifestyle adjustments for your unique needs.
        </p>

        {/* Nutrition Insights Section */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">What We Analyze</h2>
          <p className="text-gray-600 mb-6">
            We analyze various aspects of your DNA to help you make informed decisions about your diet and nutrition. Here’s a look at the key components we examine:
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                title: "Nutrient Absorption",
                description: "Understand how your body absorbs essential nutrients and which vitamins and minerals you might need more of.",
              },
              {
                title: "Food Sensitivities",
                description: "Identify any genetic predispositions to sensitivities or intolerances to foods like gluten, dairy, or specific proteins.",
              },
              {
                title: "Metabolism",
                description: "Learn about your body's ability to metabolize fats, proteins, and carbohydrates, and how to optimize your nutrition based on your metabolism type.",
              },
              {
                title: "Weight Management",
                description: "Get personalized guidance on maintaining a healthy weight by aligning your diet with your metabolic profile.",
              },
              {
                title: "Dietary Recommendations",
                description: "Receive custom dietary plans based on your unique genetic information to help you achieve your health and fitness goals.",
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

        {/* Actionable Insights Section */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">How This Helps You</h2>
          <p className="text-gray-600 mb-6">
            Our nutrition analysis empowers you to make informed decisions about your diet, helping you lead a healthier and more balanced life. Here's how it benefits you:
          </p>
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-lg">
            <ul className="list-disc pl-5 space-y-3">
              <li>Tailored dietary recommendations to optimize your health.</li>
              <li>Precise insights to manage food sensitivities and intolerances.</li>
              <li>Guidance on the best foods to support your metabolism and energy levels.</li>
              <li>Increased awareness of how your genes affect your weight and fitness goals.</li>
              <li>Clear, actionable recommendations for better nutrition and long-term health outcomes.</li>
            </ul>
          </div>
        </section>


    </div>
  );
}

export default function NutritionAnalysisPage() {
  return (
    <div>
      <Header />
      <FeatureGate feature="nutrition_advice">
        <NutritionContent />
      </FeatureGate>
      <Footer />
    </div>
  );
}
