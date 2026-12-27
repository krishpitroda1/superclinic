'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  ArrowRight,
  ShieldCheck,
  Lock,
  Building2,
  Stethoscope,
  Pill,
  User,
  Mail,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  UserPlus
} from 'lucide-react';
import {
  AccountRecord,
  UserRole,
  detectWorkspaceRoute,
  findLocalAccount,
  getRoleDisplayLabel,
  saveLocalAccount
} from '@/lib/authDirectory';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: 'clinic' | 'pharmacy';
  onSwitchToTrial?: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  defaultType = 'clinic',
  onSwitchToTrial
}: AuthModalProps) {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  // Sign In fields (strictly empty by default — Gmail + Password auto-detects Hospital/Pharmacy & Role)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [detectedBanner, setDetectedBanner] = useState<string | null>(null);

  // New Buyer Sign Up fields (zero dropdowns, clean text inputs)
  const [signupType, setSignupType] = useState<'clinic' | 'pharmacy'>(defaultType);
  const [orgName, setOrgName] = useState('');
  const [signupRole, setSignupRole] = useState<UserRole>(
    defaultType === 'pharmacy' ? 'pharmacy_owner' : 'doctor'
  );
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupError, setSignupError] = useState('');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setAuthMode('login');
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');
    setDetectedBanner(null);

    setSignupType(defaultType);
    setOrgName('');
    setSignupRole(defaultType === 'pharmacy' ? 'pharmacy_owner' : 'doctor');
    setFullName('');
    setSignupEmail('');
    setSignupPassword('');
    setSignupError('');
    setLoading(false);
  }, [isOpen, defaultType]);

  if (!isOpen) return null;

  const completeSignInSession = (account: AccountRecord) => {
    const resolvedType: 'clinic' | 'pharmacy' =
      account.role === 'pharmacist' ||
      account.role === 'pharmacy_owner' ||
      account.tenant_type === 'pharmacy'
        ? 'pharmacy'
        : 'clinic';

    const sessionData = {
      tenant_id: account.tenant_id,
      tenant_name: account.tenant_name,
      tenant_type: resolvedType,
      is_new_signup: account.is_new_signup ?? true,
      role: account.role,
      account_role: account.role,
      user_id: account.user_id,
      full_name: account.full_name,
      email: account.email,
      currency: 'INR'
    };

    localStorage.setItem('superclinic_session', JSON.stringify(sessionData));
    setDetectedBanner(
      `Detected ${account.tenant_name} • ${getRoleDisplayLabel(account.role)}`
    );

    const targetRoute = detectWorkspaceRoute(account.role, account.tenant_type);
    setTimeout(() => {
      setLoading(false);
      onClose();
      router.push(targetRoute);
    }, 550);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setDetectedBanner(null);

    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail || !loginPassword) {
      setLoginError('Please enter your Gmail / Email ID and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password: loginPassword })
      });
      const data = await res.json();

      if (res.ok && data?.success && data?.user) {
        const account: AccountRecord = {
          ...data.user,
          password: loginPassword,
        };
        saveLocalAccount(account);
        completeSignInSession(account);
        return;
      }

      if (res.status === 401 || res.status === 403) {
        setLoading(false);
        setLoginError(data?.error || 'Invalid Gmail / Email ID or password.');
        return;
      }

      // Fallback check against local organization & staff directory
      const localMatch = findLocalAccount(normalizedEmail, loginPassword);
      if (localMatch) {
        completeSignInSession(localMatch);
        return;
      }

      setLoading(false);
      setLoginError(
        'No account found for this Gmail / Email ID or password is incorrect. New buyers can Sign Up above, or staff can ask their Doctor / Admin to add their Gmail.'
      );
    } catch {
      const localMatch = findLocalAccount(normalizedEmail, loginPassword);
      if (localMatch) {
        completeSignInSession(localMatch);
        return;
      }
      setLoading(false);
      setLoginError('Unable to verify credentials right now. Please try again.');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');

    const trimmedOrg = orgName.trim();
    const trimmedName = fullName.trim();
    const normalizedEmail = signupEmail.trim().toLowerCase();

    if (!trimmedOrg || !trimmedName || !normalizedEmail || signupPassword.length < 6) {
      setSignupError('Please fill Organization Name, Full Name, Gmail ID, and a password (6+ characters).');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/trial-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgName: trimmedOrg,
          fullName: trimmedName,
          email: normalizedEmail,
          password: signupPassword,
          role: signupRole,
          selectedPlan: signupType === 'pharmacy' ? 'pharmacy' : 'clinic',
          billingCycle: 'annual',
          tenantType: signupType
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setLoading(false);
        setSignupError(data?.error || 'Could not create account.');
        return;
      }

      const account: AccountRecord = {
        user_id: data?.user?.user_id || `user-${Date.now()}`,
        email: normalizedEmail,
        password: signupPassword,
        full_name: trimmedName,
        role: signupRole,
        tenant_id: data?.tenant?.id || data?.user?.tenant_id || `tenant-${Date.now()}`,
        tenant_name: data?.tenant?.name || trimmedOrg,
        tenant_type: signupType,
        is_new_signup: true
      };

      saveLocalAccount(account);
      completeSignInSession(account);
    } catch {
      const fallbackTenantId = `tenant-${Date.now()}`;
      const account: AccountRecord = {
        user_id: `user-${Date.now()}`,
        email: normalizedEmail,
        password: signupPassword,
        full_name: trimmedName,
        role: signupRole,
        tenant_id: fallbackTenantId,
        tenant_name: trimmedOrg,
        tenant_type: signupType,
        is_new_signup: true
      };
      saveLocalAccount(account);
      completeSignInSession(account);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden relative max-h-[95vh] overflow-y-auto">

        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="p-6 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shadow-sm shrink-0">
              <img src="/superclinic-mark.png" alt="SuperClinic Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3 text-teal-600" />
                <span>GMAIL AUTO-DETECT SAAS LOGIN</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                SuperClinic • MediTrack Software Solutions LLP
              </p>
            </div>
          </div>

          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            {authMode === 'login' ? 'Sign In with Your Gmail / Email' : 'Create Hospital or Pharmacy Account'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {authMode === 'login'
              ? 'We automatically detect your Hospital / Pharmacy Store and your Role (Doctor, Receptionist, Admin, Pharmacist, or Owner).'
              : 'Buyers & Admins can sign up cleanly and later add staff members (Reception, Doctors, Pharmacists) using their Gmail IDs.'}
          </p>

          {/* Sign In vs New Buyer Sign Up Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setLoginError('');
              }}
              className={`py-2 px-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-teal-600" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setSignupError('');
              }}
              className={`py-2 px-3 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition ${
                authMode === 'signup'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
              <span>New Buyer Sign Up</span>
            </button>
          </div>
        </div>

        {authMode === 'login' ? (
          <form onSubmit={handleSignIn} autoComplete="off" className="p-6 space-y-4">
            <div className="p-3 rounded-2xl bg-teal-50/70 border border-teal-200/80 text-[11px] text-teal-900 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <span>
                <strong>No organization dropdown needed:</strong> enter the Gmail / Email ID &amp; Password created during Sign Up or added by your Doctor / Store Admin.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gmail / Email ID</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  autoComplete="off"
                  placeholder="Enter your Gmail / Email address"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-medium"
                />
              </div>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            {detectedBanner && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{detectedBanner}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold text-xs transition shadow-lg flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Detecting Role & Entering Workspace...' : 'Sign In with Gmail & Auto-Detect Role'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                <span>Row-Level Tenant Isolation Enabled</span>
              </span>
              {onSwitchToTrial && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToTrial();
                  }}
                  className="text-teal-700 font-bold hover:underline"
                >
                  Start 30-Day Free Trial →
                </button>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={handleSignup} autoComplete="off" className="p-6 space-y-4">
            {/* Business Type Selector */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSignupType('clinic');
                  setSignupRole('doctor');
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                  signupType === 'clinic'
                    ? 'bg-teal-50 border-teal-500 text-teal-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Stethoscope className="w-4 h-4 text-teal-600" />
                <span>Hospital / Clinic</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSignupType('pharmacy');
                  setSignupRole('pharmacy_owner');
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                  signupType === 'pharmacy'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Pill className="w-4 h-4 text-emerald-600" />
                <span>Pharmacy Store</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {signupType === 'clinic' ? 'Hospital / Clinic Name' : 'Pharmacy Store Name'}
                </label>
                <div className="relative">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder={signupType === 'clinic' ? 'Enter clinic/hospital name' : 'Enter pharmacy store name'}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Primary Role</label>
                <select
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:border-teal-600 bg-white"
                >
                  {signupType === 'clinic' ? (
                    <>
                      <option value="doctor">Doctor / Clinic Owner</option>
                      <option value="clinic_admin">Clinic Admin (Buyer)</option>
                    </>
                  ) : (
                    <>
                      <option value="pharmacy_owner">Pharmacy Store Owner</option>
                      <option value="pharmacist">Pharmacist / Cashier</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gmail / Email ID</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    placeholder="you@gmail.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-medium"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Create Password</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Min. 6 characters"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-medium"
                />
              </div>
            </div>

            {signupError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{signupError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-extrabold text-xs transition shadow-lg flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Creating Workspace...' : 'Create Account & Open Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
