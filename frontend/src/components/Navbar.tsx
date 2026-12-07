'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Stethoscope, Pill, ArrowRight, Menu, X, Building2, Sparkles } from 'lucide-react';

interface NavbarProps {
  onOpenAuth: (defaultType?: 'clinic' | 'pharmacy') => void;
  onOpenTrial: (defaultPlan?: 'clinic' | 'pharmacy' | 'suite') => void;
}

export default function Navbar({ onOpenAuth, onOpenTrial }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        {/* Brand Logo (Clean, No Green Capsule) */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900 whitespace-nowrap block leading-none">
              SuperClinic
            </span>
            <p className="text-[11px] text-slate-500 hidden xl:block whitespace-nowrap mt-1">
              Clinic HIS & Pharmacy Store
            </p>
          </div>
        </Link>

        {/* Desktop Navigation Links — Even Spacing, Single Line */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-7 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-teal-600 transition-colors whitespace-nowrap">
            Features
          </a>
          <a href="#pharmacy-standalone" className="hover:text-emerald-600 transition-colors flex items-center gap-1.5 whitespace-nowrap">
            <Pill className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Pharmacy Store</span>
          </a>
          <a href="#how-it-works" className="hover:text-teal-600 transition-colors whitespace-nowrap">
            How It Works
          </a>
          <a href="#pricing" className="hover:text-teal-600 transition-colors whitespace-nowrap">
            Pricing
          </a>
          <a href="#faq" className="hover:text-teal-600 transition-colors whitespace-nowrap">
            FAQ
          </a>
          <a href="#contact" className="hover:text-teal-600 transition-colors whitespace-nowrap">
            Contact
          </a>
        </nav>

        {/* Action Buttons — Clean Single-Line Alignment */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onOpenAuth('clinic')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 text-teal-800 text-xs font-bold bg-teal-50 hover:bg-teal-100 transition whitespace-nowrap"
          >
            <Stethoscope className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span>Clinic Portal</span>
          </button>

          <button
            onClick={() => onOpenAuth('pharmacy')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 text-emerald-800 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 transition whitespace-nowrap"
          >
            <Pill className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Pharmacy Portal</span>
          </button>

          <button
            onClick={() => onOpenTrial('clinic')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition shadow-sm hover:shadow whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Try 30 Days Free</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Mobile menu toggle */}
        <div className="md:hidden flex items-center gap-2 shrink-0">
          <button
            onClick={() => onOpenTrial('clinic')}
            className="text-xs bg-slate-900 text-white font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap"
          >
            30-Day Free Trial
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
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
