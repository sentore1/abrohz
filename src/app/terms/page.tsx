import React from 'react';
import { Navigation } from '@/components/landing/navigation';
import { FooterSection } from '@/components/landing/footer-section';
import Link from 'next/link';   

export default function PrivacyTermsPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Component */}
      <Navigation />

      <div className="w-full px-3 lg:px-4 py-24 lg:py-32 mt-9">
        {/* Title */}
        <h1 className="text-sm font-bold text-gray-900 mb-6">
          Privacy Policy & Terms of Service
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">4DNA.com</span>, your privacy and security are of utmost importance to us. Please review our Privacy Policy, Terms of Service, Data Security protocols, and GDPR Compliance details to understand how we handle your personal data and protect your rights.
        </p>

        {/* Privacy Policy Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Privacy Policy</h2>
          <p className="text-sm text-gray-700 mb-4">
            Your privacy is essential to us. We are committed to protecting the personal data you share with us. This policy explains how we collect, use, and protect your information when you use our services. We ensure that your data is stored securely and never shared with unauthorized third parties.
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li>We collect only the data necessary to provide our services, including DNA test results, health profiles, and account information.</li>
            <li>Your data will be stored securely, with encryption at rest and during transmission.</li>
            <li>We do not share your personal data without your consent unless required by law.</li>
            <li>You have the right to access, modify, or delete your personal information at any time.</li>
          </ul>
        </section>

        {/* Terms of Service Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Terms of Service</h2>
          <p className="text-sm text-gray-700 mb-4">
            By using our services, you agree to comply with the following terms and conditions. These terms govern your access to and use of our website and services.
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li>You must be at least 18 years old or have parental consent to use our services.</li>
            <li>You agree not to misuse our services and to follow all applicable laws.</li>
            <li>We reserve the right to modify or discontinue our services at any time.</li>
            <li>Your account is for personal use only, and you are responsible for maintaining the confidentiality of your login credentials.</li>
            <li>We are not responsible for any loss of data or damages resulting from your use of the service.</li>
          </ul>
        </section>

        {/* Data Security Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Data Security</h2>
          <p className="text-sm text-gray-700 mb-4">
            We take data security very seriously. We implement the latest security technologies to protect your data from unauthorized access, loss, or misuse.
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li>All sensitive information is encrypted using industry-standard encryption protocols.</li>
            <li>Access to personal data is strictly controlled and limited to authorized personnel only.</li>
            <li>We regularly audit our systems to ensure they remain secure and up-to-date with the latest security practices.</li>
            <li>We use firewalls and other protections to safeguard our platform from external threats.</li>
          </ul>
        </section>

        {/* GDPR Compliance Section */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">GDPR Compliance</h2>
          <p className="text-sm text-gray-700 mb-4">
            As part of our commitment to data privacy, we comply with the General Data Protection Regulation (GDPR). We respect your rights and ensure that your personal data is processed in compliance with EU regulations.
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li>You have the right to request access to your personal data, and we will provide it in a clear, understandable format.</li>
            <li>You can request to have your personal data corrected or deleted at any time.</li>
            <li>We will notify you of any data breaches that may compromise your personal information within 72 hours of discovery.</li>
            <li>Your consent is required for us to process certain types of personal data, such as health-related information.</li>
            <li>We ensure that third parties who process your data on our behalf are also GDPR-compliant.</li>
          </ul>
        </section>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
