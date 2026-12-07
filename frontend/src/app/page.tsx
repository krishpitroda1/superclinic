'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import PharmacyStoreOwnerSection from '@/components/PharmacyStoreOwnerSection';
import FeaturesShowcase from '@/components/FeaturesShowcase';
import RoleWorkflowsSection from '@/components/RoleWorkflowsSection';
import HowItWorks from '@/components/HowItWorks';
import PricingSection from '@/components/PricingSection';
import FreeTrialSection from '@/components/FreeTrialSection';
import FAQSection from '@/components/FAQSection';
import AboutSection from '@/components/AboutSection';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';
import AuthModal from '@/components/AuthModal';
import FreeTrialModal from '@/components/FreeTrialModal';
import PrivacyConsentBanner from '@/components/PrivacyConsentBanner';

export default function LandingPage() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [defaultType, setDefaultType] = useState<'clinic' | 'pharmacy'>('clinic');

  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [defaultTrialPlan, setDefaultTrialPlan] = useState<'clinic' | 'pharmacy' | 'suite'>('clinic');

  const handleOpenAuth = (type?: 'clinic' | 'pharmacy') => {
    if (type) setDefaultType(type);
    setAuthModalOpen(true);
  };

  const handleOpenTrial = (plan?: 'clinic' | 'pharmacy' | 'suite') => {
    if (plan) setDefaultTrialPlan(plan);
    setTrialModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-teal-500 selection:text-white">
      {/* Sticky Navigation */}
      <Navbar onOpenAuth={handleOpenAuth} onOpenTrial={handleOpenTrial} />

      {/* Main Content */}
      <main className="flex-grow">
        {/* Hero with interactive preview toggle */}
        <Hero onOpenAuth={handleOpenAuth} onOpenTrial={handleOpenTrial} />

        {/* Dedicated Standalone Pharmacy Store Owner Section */}
        <PharmacyStoreOwnerSection onOpenAuth={(type) => handleOpenAuth(type || 'pharmacy')} />

        {/* Complete Features Showcase (Clinic HIS vs Pharmacy POS vs Bridge) */}
        <FeaturesShowcase />

        {/* Tailored Role Workflows (Doctors, Receptionists, Clinic Admins, Pharmacy Owners) */}
        <RoleWorkflowsSection onOpenAuth={handleOpenAuth} />

        {/* 4-Step End-to-End Workflow */}
        <HowItWorks />

        {/* Transparent Pricing in ₹ INR (Starting ₹500/mo, Save 10% Annually) */}
        <PricingSection onOpenTrial={handleOpenTrial} />

        {/* Dedicated 30-Day Free Trial Section */}
        <FreeTrialSection onOpenTrial={handleOpenTrial} />

        {/* Interactive FAQ Accordion */}
        <FAQSection />

        {/* About Architecture & HIPAA Compliance */}
        <AboutSection />

        {/* Contact & Custom Demo Request Form */}
        <ContactSection />
      </main>

      {/* Footer */}
      <Footer />

      {/* Multi-Tenant Authentication Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultType={defaultType}
        onSwitchToTrial={() => handleOpenTrial(defaultType === 'pharmacy' ? 'pharmacy' : 'clinic')}
      />

      {/* 30-Day Free Trial Signup Modal */}
      <FreeTrialModal
        isOpen={trialModalOpen}
        onClose={() => setTrialModalOpen(false)}
        defaultPlan={defaultTrialPlan}
        onSwitchToSignIn={() => handleOpenAuth(defaultTrialPlan === 'pharmacy' ? 'pharmacy' : 'clinic')}
      />

      {/* Privacy & Cookie Consent Banner */}
      <PrivacyConsentBanner />
    </div>
  );
}
