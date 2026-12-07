'use client';

import React, { useState } from 'react';
import {
  Stethoscope,
  ClipboardList,
  Settings,
  Pill,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';

interface RoleWorkflowsSectionProps {
  onOpenAuth: (defaultType?: 'clinic' | 'pharmacy') => void;
}

const ROLE_WORKFLOWS = {
  doctor: {
    id: 'doctor' as const,
    tabLabel: 'For Doctors',
    icon: Stethoscope,
    badge: 'DOCTOR WORKSPACE',
    title: 'Doctor Cabin & Smart EMR Workspace',
    description:
      'Streamlined active consultation screen with a 1-click consultation timer, live patient vitals check, ICD-10 diagnosis validator, lab investigation ordering, and digital Rx generator with WhatsApp & PDF sharing.',
    highlights: [
      '1-Click Consultation Timer + Vitals review (BP, Pulse, Temp, SpO2, Weight)',
      'Digital Prescription builder with Indian medicine presets & ICD-10 lookup',
      'Order diagnostic Lab Tests & inspect patient lab report summaries directly',
      'Collect fee inside Doctor Cabin (UPI/Cash/Card) or route to Reception Desk'
    ],
    ctaLabel: 'Open Doctor Workspace Demo',
    ctaType: 'clinic' as const,
    accent: 'text-teal-700 bg-teal-50 border-teal-200'
  },
  receptionist: {
    id: 'receptionist' as const,
    tabLabel: 'For Receptionists',
    icon: ClipboardList,
    badge: 'RECEPTION DESK',
    title: 'Front-Desk Appointments, Queue & Fee Desk',
    description:
      'Built for zero-lag front-desk throughput. Manage time-slot appointments, check in walk-ins, trigger emergency queue bumps, send 1-tap WhatsApp booking confirmations, and settle consultation fees routed from Doctor Cabins.',
    highlights: [
      'Smart Time-Slot Appointments + Vertical Daily Schedule & Queue Token board',
      '1-Tap WhatsApp booking confirmations & multi-select patient delay broadcasts',
      'Automatic live sync with Doctor Cabin — completed patients leave lobby instantly',
      'Pending Fee Collection Desk for UPI QR, Cash, and branded A4 invoice printing'
    ],
    ctaLabel: 'Open Receptionist Desk Demo',
    ctaType: 'clinic' as const,
    accent: 'text-blue-700 bg-blue-50 border-blue-200'
  },
  admin: {
    id: 'admin' as const,
    tabLabel: 'For Clinic Admins',
    icon: Settings,
    badge: 'HOSPITAL ADMIN & ERP',
    title: 'Multi-Branch Control, HR Attendance, Referrals & Tally Export',
    description:
      'Complete operational & financial control across every branch of your practice. Track staff shifts & salary payouts, reconcile doctor referral commissions, monitor OPD growth metrics, and export ledgers to Tally ERP.',
    highlights: [
      'Multi-Location Branch Support (Main Clinic, Satellite Branches, Specialty OPDs)',
      'HR Staff Attendance, Shift Rosters & Monthly Salary Cashbook in ₹ INR',
      'Doctor Referrals & Commission Payout Ledger with automated % calculation',
      '1-Click Tally ERP Accounting Export (CSV & Tally XML) + Revenue Analytics'
    ],
    ctaLabel: 'Open Admin Analytics Demo',
    ctaType: 'clinic' as const,
    accent: 'text-purple-700 bg-purple-50 border-purple-200'
  },
  pharmacy: {
    id: 'pharmacy' as const,
    tabLabel: 'For Pharmacy Owners',
    icon: Pill,
    badge: 'PHARMACY STORE POS',
    title: 'Standalone Pharmacy Counter, Expiry & Profit Analytics',
    description:
      'Run an independent retail pharmacy store or an in-house hospital dispensary with Top 30 Indian essential medicines, batch expiry alerts, barcode checkout, and monthly gross margin analytics.',
    highlights: [
      'Pre-loaded Top 30 Indian Medicines inventory with real-time stock deduction',
      'Batch Expiry Guardian alerts (30 / 60 / 90 days) preventing expired sales',
      'Sub-second walk-in checkout + optional Clinic QR prescription auto-fill bridge',
      'Daily & Monthly ₹ INR Turnover, Cost-of-Goods, and Net Profit dashboard'
    ],
    ctaLabel: 'Open Pharmacy Store POS Demo',
    ctaType: 'pharmacy' as const,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200'
  }
};

export default function RoleWorkflowsSection({ onOpenAuth }: RoleWorkflowsSectionProps) {
  const [selectedRole, setSelectedRole] = useState<'doctor' | 'receptionist' | 'admin' | 'pharmacy'>('doctor');
  const active = ROLE_WORKFLOWS[selectedRole];
  const ActiveIcon = active.icon;

  return (
    <section id="role-workflows" className="py-24 bg-slate-50 border-t border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase tracking-widest font-bold text-teal-600">
            Tailored Workflows
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-2">
            Designed for Every Role in Your Practice
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Dedicated workspace views and permissions customized for Doctors, Receptionists, Clinic Administrators, and Pharmacy Store Owners.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {(Object.keys(ROLE_WORKFLOWS) as Array<keyof typeof ROLE_WORKFLOWS>).map((key) => {
            const roleItem = ROLE_WORKFLOWS[key];
            const Icon = roleItem.icon;
            const isSelected = selectedRole === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedRole(key)}
                className={`flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl border text-xs sm:text-sm font-bold transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-lg scale-[1.01]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-teal-400' : 'text-slate-500'}`} />
                <span>{roleItem.tabLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Active Role Detail Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${active.accent}`}>
                <ActiveIcon className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {active.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {active.title}
                </h3>
              </div>
            </div>

            <button
              onClick={() => onOpenAuth(active.ctaType)}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>{active.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {active.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {active.highlights.map((point, index) => (
              <div
                key={index}
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm font-medium text-slate-700">{point}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
