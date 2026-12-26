'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Stethoscope, Pill, ArrowRight, Menu, X, Building2, Sparkles } from 'lucide-react';
import LanguageSwitcher from '@/components/LanguageSwitcher';

interface NavbarProps {
  onOpenAuth: (defaultType?: 'clinic' | 'pharmacy') => void;
  onOpenTrial: (defaultPlan?: 'clinic' | 'pharmacy' | 'suite') => void;
}

export default function Navbar({ onOpenAuth, onOpenTrial }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[4.5rem] py-2.5 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0 group">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform shrink-0">
            <img
              src="/superclinic-mark.png"
              alt="SuperClinic Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 block leading-tight">
              SuperClinic
            </span>
            <p className="text-[10px] text-slate-500 hidden 2xl:block mt-0.5 leading-tight">
              by MediTrack Software Solutions LLP
            </p>
          </div>
        </Link>

        {/* Desktop Navigation Links — Responsive Wrapping Guard for Gujarati / Hindi */}
        <nav className="hidden xl:flex items-center gap-4 2xl:gap-6 text-[13px] font-medium text-slate-600 min-w-0">
          <a href="#features" className="hover:text-teal-600 transition-colors text-center leading-snug">
            Features
          </a>
          <a href="#pharmacy-standalone" className="hover:text-emerald-600 transition-colors flex items-center gap-1.5 text-center leading-snug">
            <Pill className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Pharmacy Store</span>
          </a>
          <a href="#how-it-works" className="hover:text-teal-600 transition-colors text-center leading-snug">
            How It Works
          </a>
          <a href="#pricing" className="hover:text-teal-600 transition-colors text-center leading-snug">
            Pricing
          </a>
          <a href="#faq" className="hover:text-teal-600 transition-colors text-center leading-snug">
            FAQ
          </a>
          <a href="#contact" className="hover:text-teal-600 transition-colors text-center leading-snug">
            Contact
          </a>
        </nav>

        {/* Action Buttons — Responsive Tablet & Desktop */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2">
            <LanguageSwitcher variant="light" />

            <button
              onClick={() => onOpenAuth('clinic')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-200 text-teal-800 text-xs font-bold bg-teal-50 hover:bg-teal-100 transition text-center leading-tight"
            >
              <Stethoscope className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>Clinic Portal</span>
            </button>

            <button
              onClick={() => onOpenAuth('pharmacy')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 text-emerald-800 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 transition text-center leading-tight"
            >
              <Pill className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Pharmacy Portal</span>
            </button>

            <button
              onClick={() => onOpenTrial('clinic')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition shadow-sm hover:shadow text-center leading-tight"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Try 30 Days Free</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>

          {/* Mobile Compact Controls */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <LanguageSwitcher variant="light" compact />
          </div>

          {/* Mobile & Tablet Menu Toggle (< xl) */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-b border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <a
            href="#features"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Features
          </a>
          <a
            href="#pharmacy-standalone"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-emerald-600"
          >
            Pharmacy Store POS
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            How It Works
          </a>
          <a
            href="#pricing"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Pricing
          </a>
          <a
            href="#faq"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            FAQ
          </a>
          <a
            href="#contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-slate-700"
          >
            Contact
          </a>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenAuth('clinic'); }}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 text-sm font-medium text-center"
            >
              Clinic Portal Sign In
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenAuth('pharmacy'); }}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-sm font-medium text-center"
            >
              Pharmacy Portal Sign In
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenTrial('clinic'); }}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold text-center flex items-center justify-center gap-2"
            >
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Start 30-Day Free Trial</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
