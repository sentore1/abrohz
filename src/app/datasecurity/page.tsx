import React from 'react';
import { Navigation } from '@/components/landing/navigation';
import { FooterSection } from '@/components/landing/footer-section';
import Link from 'next/link';

export default function DataSecurityPage() {
  return (
    <div className="bg-white min-h-screen">
      {/* Header Component */}
      <Navigation />

      <div className="w-full px-3 lg:px-4 py-24 lg:py-32 mt-9">
        {/* Title */}
        <h1 className="text-sm font-bold text-gray-900 mb-6">
          Data Security at fourdna.com
        </h1>

        {/* Introduction */}
        <p className="text-sm text-gray-700 mb-8">
          At <span className="font-semibold text-gray-900">fourdna.com</span>, we prioritize the security of your personal and genetic data. This page outlines the security measures we have in place to protect your information and how we ensure that your data remains safe and secure throughout its lifecycle.
        </p>

        {/* Security Measures */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Our Security Measures</h2>
          <p className="text-sm text-gray-700 mb-4">
            We implement state-of-the-art security protocols to safeguard your data from unauthorized access, loss, and theft. Our security measures include:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Data Encryption:</strong> We encrypt all sensitive data both in transit and at rest using advanced encryption algorithms (AES-256) to ensure that your information is secure.</li>
            <li><strong>Secure Infrastructure:</strong> Our infrastructure is built on secure cloud providers with top-tier security standards, including physical security, access control, and regular audits.</li>
            <li><strong>Multi-Factor Authentication (MFA):</strong> We require multi-factor authentication for accessing sensitive areas of our platform, adding an extra layer of protection for your account.</li>
            <li><strong>Data Redundancy:</strong> Our systems ensure that your data is backed up regularly to prevent data loss in case of an incident. These backups are stored in secure, geographically diverse data centers.</li>
          </ul>
        </section>

        {/* Privacy and Access Control */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Privacy and Access Control</h2>
          <p className="text-sm text-gray-700 mb-4">
            We believe that you should have control over your data. We implement strict access control policies to ensure that only authorized personnel can access your personal data. Here's how we maintain privacy and control over your data:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Role-Based Access Control:</strong> Access to personal data is limited based on roles within the organization. Only authorized users can access or manage specific data.</li>
            <li><strong>Auditing and Monitoring:</strong> We regularly audit access to sensitive data and monitor our systems for unusual activities, ensuring any potential security issues are addressed promptly.</li>
            <li><strong>Data Minimization:</strong> We collect only the minimum data necessary for the services we provide, ensuring that no unnecessary personal information is stored or processed.</li>
          </ul>
        </section>

        {/* Compliance with Data Protection Laws */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Compliance with Data Protection Laws</h2>
          <p className="text-sm text-gray-700 mb-4">
            We are committed to complying with relevant data protection laws and regulations, including the GDPR. This means:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>GDPR Compliance:</strong> We adhere to the General Data Protection Regulation (GDPR) requirements, ensuring that your personal data is processed lawfully and transparently.</li>
            <li><strong>Data Subject Rights:</strong> You have the right to access, correct, delete, and restrict the processing of your personal data. You can exercise these rights by contacting us directly.</li>
            <li><strong>Data Retention:</strong> We store your personal data only as long as necessary to fulfill our obligations or as required by law. Once it's no longer needed, we ensure it is securely deleted.</li>
          </ul>
        </section>

        {/* Data Breach Protocol */}
        <section className="mb-12">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Data Breach Protocol</h2>
          <p className="text-sm text-gray-700 mb-4">
            In the unlikely event of a data breach, we follow a strict protocol to mitigate any risks to your personal data. Our breach protocol includes:
          </p>
          <ul className="list-disc pl-6 text-sm text-gray-600">
            <li><strong>Immediate Notification:</strong> We will notify affected users within 72 hours of discovering the breach, as required by the GDPR, and provide details on the steps we are taking to mitigate any damage.</li>
            <li><strong>Investigation and Remediation:</strong> We immediately investigate the cause of the breach, address any vulnerabilities, and take action to prevent future incidents.</li>
            <li><strong>Support for Affected Users:</strong> We provide guidance to affected users on how they can protect their data and take any necessary actions (e.g., changing passwords).</li>
          </ul>
        </section>
      </div>

      {/* Footer Component */}
      <FooterSection />
    </div>
  );
}
