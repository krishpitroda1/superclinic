'use client';

import React from 'react';
import { ShieldCheck, Heart, Building2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-white border-t border-slate-900 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
                <img
                  src="/superclinic-mark.png"
                  alt="SuperClinic Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="font-extrabold text-lg text-white block leading-tight">SuperClinic &amp; Pharmacy Store</span>
                <span className="text-[11px] text-teal-400 font-semibold flex items-center gap-1 mt-0.5">
                  <Building2 className="w-3 h-3 shrink-0" />
                  <span>Parent Company: MediTrack Software Solutions LLP</span>
                </span>
              </div>
            </div>
            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-sm mb-4">
              A flagship healthcare software product of <strong className="text-slate-200">MediTrack Software Solutions LLP</strong>. Unified multi-tenant cloud software for Indian healthcare providers and retail pharmacies. Deploy independently as a Clinic HIS, standalone Pharmacy Store POS, or together with automated prescription QR dispensing.
            </p>
            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Protected with Supabase PostgreSQL Row-Level Security</span>
              </div>
              <p className="pt-1 text-slate-300">
                📞 <strong className="text-white">+91-7016120398</strong> • ✉️ contact@superclinic.app
              </p>
              <p className="text-slate-400">
                📍 Ahmedabad, Gujarat, India
              </p>
            </div>
          </div>

          {/* Column 1: Clinic HIS */}
          <div>
            <h4 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-4">Clinic HIS</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><a href="#features" className="hover:text-white transition">Smart Queue & Tokens</a></li>
              <li><a href="#features" className="hover:text-white transition">EMR Patient History</a></li>
              <li><a href="#features" className="hover:text-white transition">ICD-10 Prescriptions</a></li>
              <li><a href="#features" className="hover:text-white transition">Fee Collection & Invoices</a></li>
              <li><a href="#features" className="hover:text-white transition">WhatsApp Delays Broadcast</a></li>
            </ul>
          </div>

          {/* Column 2: Pharmacy Store */}
          <div>
            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-4">Pharmacy Store</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><a href="#pharmacy-standalone" className="hover:text-white transition">Standalone POS Software</a></li>
              <li><a href="#pharmacy-standalone" className="hover:text-white transition">Batch & Expiry Tracker</a></li>
              <li><a href="#pharmacy-standalone" className="hover:text-white transition">Walk-in Billing Counter</a></li>
              <li><a href="#pharmacy-standalone" className="hover:text-white transition">Monthly Turnover Charts</a></li>
              <li><a href="#features" className="hover:text-white transition">Prescription QR Bridge</a></li>
            </ul>
          </div>

          {/* Column 3: Platform & Legal */}
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Security & Legal</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><a href="#about" className="hover:text-white transition">HIPAA / GDPR Ready</a></li>
              <li><a href="#about" className="hover:text-white transition">Immutable Audit Logs</a></li>
              <li><a href="#pricing" className="hover:text-white transition">Pricing in ₹ INR</a></li>
              <li><a href="#faq" className="hover:text-white transition">FAQ Documentation</a></li>
              <li><a href="#contact" className="hover:text-white transition">Enterprise SLA</a></li>
              <li className="pt-1 text-slate-300 font-semibold">MediTrack Software Solutions LLP</li>
            </ul>
          </div>

        </div>

        <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} MediTrack Software Solutions LLP. All rights reserved.</p>
          <p className="flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for Indian doctors, pharmacists & patients.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
