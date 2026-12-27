'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Sparkles,
  Stethoscope,
  Pill,
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  CheckCircle2,
  ArrowRight,
  Calendar
} from 'lucide-react';
import { saveLocalAccount, UserRole } from '@/lib/authDirectory';

interface FreeTrialModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlan?: 'clinic' | 'pharmacy' | 'suite';
  onSwitchToSignIn?: () => void;
}

const TRIAL_PLANS = {
  clinic: {
    id: 'clinic' as const,
    title: 'Clinic Starter / OPD',
    subtitle: 'Doctor Cabin, Lobby Queue & EMR',
    monthlyPrice: 500,
    annualMonthlyPrice: 450,
    tenantType: 'clinic' as const,
    defaultRole: 'doctor',
    placeholderOrg: 'City Health Clinic'
  },
  pharmacy: {
    id: 'pharmacy' as const,
    title: 'Standalone Pharmacy Store',
    subtitle: 'Top 30 Medicines POS & Expiry Alerts',
    monthlyPrice: 800,
    annualMonthlyPrice: 720,
    tenantType: 'pharmacy' as const,
    defaultRole: 'pharmacy_owner',
    placeholderOrg: 'Shree Ganesh Medical Store'
  },
  suite: {
    id: 'suite' as const,
    title: 'Full Healthcare Suite',
    subtitle: 'Hospital OPD + In-House Pharmacy',
    monthlyPrice: 2500,
    annualMonthlyPrice: 2250,
    tenantType: 'clinic' as const,
    defaultRole: 'doctor',
    placeholderOrg: 'Apollo Multi-Speciality Hospital'
  }
};

export default function FreeTrialModal({
  isOpen,
  onClose,
  defaultPlan = 'clinic',
  onSwitchToSignIn
}: FreeTrialModalProps) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<'clinic' | 'pharmacy' | 'suite'>(defaultPlan);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  const [orgName, setOrgName] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('doctor');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [trialActivated, setTrialActivated] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedPlan(defaultPlan);
      setRole(TRIAL_PLANS[defaultPlan].defaultRole);
      setOrgName('');
      setFullName('');
      setPhone('');
      setEmail('');
      setPassword('');
      setTrialActivated(false);
    }
  }, [isOpen, defaultPlan]);

  if (!isOpen) return null;

  const planDetails = TRIAL_PLANS[selectedPlan];
  const priceAfterTrial =
    billingCycle === 'annual' ? planDetails.annualMonthlyPrice : planDetails.monthlyPrice;

  const trialEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const handlePlanSelect = (planKey: 'clinic' | 'pharmacy' | 'suite') => {
    setSelectedPlan(planKey);
    setRole(TRIAL_PLANS[planKey].defaultRole);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const finalOrgName = orgName.trim() || planDetails.placeholderOrg;
    const finalName = fullName.trim() || (planDetails.tenantType === 'clinic' ? 'Dr. Rajesh Sharma' : 'Ramesh Store Owner');

    let persistedTenantId = `trial-${Date.now()}`;
    let persistedUserId = `user-${Date.now()}`;
    try {
      const res = await fetch('/api/trial-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgName: finalOrgName,
          fullName: finalName,
          email: email.trim(),
          phone: phone.trim(),
          password,
          role,
          selectedPlan,
          billingCycle,
          tenantType: planDetails.tenantType
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.tenant?.id) persistedTenantId = data.tenant.id;
        if (data?.user?.user_id) persistedUserId = data.user.user_id;
      }
    } catch (apiErr) {
      console.warn('Trial signup API fallback:', apiErr);
    }

    const sessionData = {
      tenant_id: persistedTenantId,
      tenant_name: finalOrgName,
      tenant_type: planDetails.tenantType,
      is_new_signup: true,
      plan: selectedPlan,
      billing_cycle: billingCycle,
      role,
      account_role: role,
      user_id: persistedUserId,
      full_name: finalName,
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      currency: 'INR',
      trial_active: true,
      trial_days_left: 30,
      trial_ends_at: trialEndDate
    };

    saveLocalAccount({
      user_id: persistedUserId,
      email: sessionData.email,
      password,
      full_name: finalName,
      role: role as UserRole,
      phone: phone.trim(),
      tenant_id: persistedTenantId,
      tenant_name: finalOrgName,
      tenant_type: planDetails.tenantType,
      is_new_signup: true
    });
    localStorage.setItem('superclinic_session', JSON.stringify(sessionData));
    try {
      const rawTenants = localStorage.getItem('superclinic_registered_tenants');
      const list = rawTenants ? JSON.parse(rawTenants) : [];
      const nextList = [
        { id: persistedTenantId, name: finalOrgName, type: planDetails.tenantType },
        ...(Array.isArray(list) ? list.filter((t: { id: string }) => t.id !== persistedTenantId) : []),
      ];
      localStorage.setItem('superclinic_registered_tenants', JSON.stringify(nextList));
    } catch {
      // Ignore storage write error
    }
    setIsSubmitting(false);
    setTrialActivated(true);
  };

  const handleLaunchWorkspace = () => {
    onClose();
    if (planDetails.tenantType === 'pharmacy') {
      router.push('/pharmacy');
    } else {
      router.push('/clinic');
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden relative my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition z-10"
          aria-label="Close trial signup modal"
        >
          <X className="w-5 h-5" />
        </button>

        {!trialActivated ? (
          <>
            {/* Modal Top Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 px-7 py-6 text-white">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm shrink-0">
                  <img src="/superclinic-mark.png" alt="SuperClinic Logo" className="w-full h-full object-contain" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>FIRST 30 DAYS COMPLETELY FREE • ₹0 DUE TODAY</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    SuperClinic by MediTrack Software Solutions LLP
                  </p>
                </div>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                Start Your 30-Day Free Trial
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Plans start at ₹500/mo after trial ends on <strong className="text-white">{trialEndDate}</strong>. Save 10% off on annual billing.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4">
              {/* Step 1: Choose Workspace Plan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  1. Choose Your Workspace Plan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handlePlanSelect('clinic')}
                    className={`p-3 rounded-2xl border-2 text-left transition ${
                      selectedPlan === 'clinic'
                        ? 'border-teal-600 bg-teal-50/70'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Stethoscope className="w-4 h-4 text-teal-600" />
                      <span className="text-[10px] font-bold text-teal-700">₹500/mo</span>
                    </div>
                    <p className="text-xs font-extrabold text-slate-900">Clinic HIS</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Queue, EMR & Rx</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlanSelect('pharmacy')}
                    className={`p-3 rounded-2xl border-2 text-left transition ${
                      selectedPlan === 'pharmacy'
                        ? 'border-emerald-600 bg-emerald-50/70'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Pill className="w-4 h-4 text-emerald-600" />
                      <span className="text-[10px] font-bold text-emerald-700">₹800/mo</span>
                    </div>
                    <p className="text-xs font-extrabold text-slate-900">Pharmacy Store</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">POS, Stock & Expiry</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlanSelect('suite')}
                    className={`p-3 rounded-2xl border-2 text-left transition ${
                      selectedPlan === 'suite'
                        ? 'border-slate-900 bg-slate-100'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Building2 className="w-4 h-4 text-slate-800" />
                      <span className="text-[10px] font-bold text-slate-700">₹2,500/mo</span>
                    </div>
                    <p className="text-xs font-extrabold text-slate-900">Full Suite</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Hospital + Pharmacy</p>
                  </button>
                </div>
              </div>

              {/* Billing Preference After Trial */}
              <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
                <div className="text-xs">
                  <span className="font-bold text-slate-800">Billing After 30 Days:</span>{' '}
                  <span className="text-teal-700 font-extrabold">₹{priceAfterTrial}/mo</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      billingCycle === 'monthly'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('annual')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      billingCycle === 'annual'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Annual (10% Off)
                  </button>
                </div>
              </div>

              {/* Step 2: Organization & Owner Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {planDetails.tenantType === 'clinic' ? 'Hospital / Clinic Name' : 'Pharmacy Store Name'}
                  </label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder={planDetails.placeholderOrg}
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Full Name</label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={planDetails.tenantType === 'clinic' ? 'Dr. Rajesh Sharma' : 'Ramesh Patel'}
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@superclinic.in"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile / WhatsApp (+91)</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91-7016120398"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-teal-600 font-medium"
                  >
                    {planDetails.tenantType === 'clinic' ? (
                      <>
                        <option value="doctor">Doctor / Clinic Owner</option>
                        <option value="clinic_admin">Clinic Admin (Buyer)</option>
                      </>
                    ) : (
                      <>
                        <option value="pharmacy_owner">Pharmacy Store Owner</option>
                        <option value="pharmacist">Chief Pharmacist / Cashier</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Create Password</label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-extrabold text-sm transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <span>Activate 30-Day Free Trial (₹0 Today)</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                <span>No credit card required • Cancel anytime</span>
                {onSwitchToSignIn && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSwitchToSignIn();
                    }}
                    className="text-teal-700 font-bold hover:underline"
                  >
                    Already have an account? Sign In →
                  </button>
                )}
              </div>
            </form>
          </>
        ) : (
          /* Success Confirmation View */
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold uppercase tracking-wider mb-2">
                30-Day Free Trial Activated
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900">
                Welcome, {fullName || 'Partner'}!
              </h3>
              <p className="text-xs text-slate-600 mt-1.5">
                Your workspace for <strong>{orgName || planDetails.placeholderOrg}</strong> is provisioned and ready.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Selected Plan:</span>
                <span className="font-bold text-slate-900">{planDetails.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Amount Charged Today:</span>
                <span className="font-extrabold text-emerald-700">₹0 (Free for 30 Days)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-teal-600" /> Trial Valid Until:
                </span>
                <span className="font-bold text-slate-900">{trialEndDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Rate After Trial:</span>
                <span className="font-semibold text-slate-700">
                  ₹{priceAfterTrial}/month ({billingCycle === 'annual' ? 'Annual • 10% Off' : 'Monthly'})
                </span>
              </div>
            </div>

            <button
              onClick={handleLaunchWorkspace}
              className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition shadow-lg flex items-center justify-center gap-2"
            >
              <span>Enter Your {planDetails.tenantType === 'pharmacy' ? 'Pharmacy Store POS' : 'Hospital / Clinic HIS'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
