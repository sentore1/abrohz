"use client";

import Link from "next/link";
import Header from "@/components/navbar";
import Footer from "@/components/footer";
import { FeatureGate } from "@/components/feature-gate";

function FitnessContent() {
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
          Unlock Your Fitness, Nutrition, and Ancestry Potential
        </h1>

        {/* Introduction */}
        <p className="text-lg text-gray-700 mb-8">
          Discover how your DNA influences your fitness, nutrition, and ancestral roots. At{" "}
          <span className="font-semibold text-blue-600">4-DNA.com</span>, we provide you with personalized insights that empower you to take control of your health and well-being.
        </p>

        {/* Fitness Profile Section */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Fitness Profile</h2>
          <p className="text-gray-600 mb-6">
            Your genetic makeup plays a huge role in determining your fitness potential. With our fitness profile, we help you understand the best workout routines, recovery times, and how to optimize your fitness goals based on your unique DNA.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "Strength & Endurance", description: "Our fitness analysis helps you understand whether you're more suited for endurance activities or strength training, based on your genetic profile." },
              { title: "Recovery Time", description: "Your DNA can reveal how quickly your body recovers after exercise, helping you tailor rest periods and avoid overtraining." },
              { title: "Injury Risk", description: "We identify genetic factors that may increase your risk of injury during exercise and how to mitigate those risks." },
              { title: "Optimal Diet for Fitness", description: "Your fitness journey can be enhanced with the right diet. We offer recommendations based on your genetic makeup." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Nutrition Analysis Section */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Nutrition Analysis</h2>
          <p className="text-gray-600 mb-6">
            Your genetic data also plays a crucial role in how your body processes food and nutrients. Our nutrition analysis provides insights into your optimal diet based on your unique genetic profile.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "Carbohydrate Sensitivity", description: "Some people metabolize carbs better than others. We’ll tell you how your body processes carbohydrates and how to adjust your diet." },
              { title: "Vitamin and Mineral Absorption", description: "Your genetic makeup can influence how well you absorb certain vitamins and minerals. We offer tailored advice to ensure you’re getting the right nutrients." },
              { title: "Caffeine Sensitivity", description: "DNA can determine your tolerance to caffeine. We provide personalized recommendations for how much caffeine is ideal for you." },
              { title: "Food Intolerances", description: "Your DNA may indicate sensitivities or intolerances to foods like gluten or dairy. We can guide you on how to modify your diet accordingly." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Ancestry Section */}
        <section className="mb-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Ancestry</h2>
          <p className="text-gray-600 mb-6">
            Unlock the secrets of your ancestral past with our ancestry analysis. We trace your genetic markers to reveal where your ancestors came from and how their genetic legacy influences you today.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { title: "Ancestral Origins", description: "Discover the geographical regions your ancestors came from, and explore their ethnic and cultural background." },
              { title: "Genealogical Mapping", description: "We use cutting-edge tools to map your genetic lineage and show you connections between your DNA and ancient populations." },
              { title: "Health Traits in Ancestry", description: "Some health traits and genetic predispositions are passed down through generations. Learn more about your inherited health risks." },
              { title: "Family Connections", description: "Our platform helps you connect with distant relatives and discover shared genetic traits." }
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 bg-white rounded-xl border border-gray-100 shadow-lg hover:shadow-xl transition duration-300 ease-in-out"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
    </div>
  );
}

export default function FitnessNutritionAncestryPage() {
  return (
    <div>
      <Header />
      <FeatureGate feature="fitness_recommendations">
        <FitnessContent />
      </FeatureGate>
      <Footer />
    </div>
  );
}
