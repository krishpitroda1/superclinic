'use client';

import React from 'react';
import { Sparkles, CheckCircle2, ArrowRight, ShieldCheck, Calendar, Stethoscope, Pill } from 'lucide-react';

interface FreeTrialSectionProps {
  onOpenTrial: (defaultPlan?: 'clinic' | 'pharmacy' | 'suite') => void;
}

export default function FreeTrialSection({ onOpenTrial }: FreeTrialSectionProps) {
  return (
    <section id="free-trial" className="py-20 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-950 p-5 sm:p-12 lg:p-14 text-white shadow-2xl overflow-hidden border border-teal-800/40">
          {/* Subtle decorative glows */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>30-Day Risk-Free Trial • ₹0 Due Today</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight">
                Try SuperClinic Free for Your{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-300">
                  First 30 Days
                </span>
              </h2>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                Experience the complete Hospital OPD Queue, Doctor Cabin Prescriptions, Reception Billing, and Top 30 Indian Medicines Pharmacy POS with zero upfront cost. Plans start at just <strong className="text-white">₹500/month</strong> after your 30-day free trial — plus save <strong className="text-emerald-300">10% off</strong> with annual billing.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3">
                  <Calendar className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-200">Full 30 Days Free Access</span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3">
                  <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-200">No Card Required Today</span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-medium text-slate-200">60-Second Setup</span>
                </div>
              </div>
            </div>

            {/* Right Interactive Signup Card */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 sm:p-7 space-y-5 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Instant Trial Activation</p>
                    <h3 className="text-xl font-extrabold text-white mt-0.5">₹0 for First 30 Days</h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-extrabold">
                    SAVE 10% ANNUALLY
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Instant dedicated Hospital or Pharmacy workspace</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Pre-loaded Top 30 Indian Medicines (100 units each)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Switch or cancel anytime before day 30 at zero cost</span>
                  </li>
                </ul>

                <div className="space-y-2.5 pt-1">
                  <button
                    onClick={() => onOpenTrial('clinic')}
                    className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-400 hover:from-teal-300 hover:to-emerald-300 text-slate-950 font-extrabold text-sm transition shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2"
                  >
                    <span>Start 30-Day Free Trial Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => onOpenTrial('clinic')}
                      className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition flex items-center justify-center gap-1.5"
                    >
                      <Stethoscope className="w-3.5 h-3.5 text-teal-300" />
                      <span>Clinic Trial</span>
                    </button>
                    <button
                      onClick={() => onOpenTrial('pharmacy')}
                      className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition flex items-center justify-center gap-1.5"
                    >
                      <Pill className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Pharmacy Trial</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
