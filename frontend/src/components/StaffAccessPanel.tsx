'use client';

import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Users
} from 'lucide-react';
import {
  AccountRecord,
  UserRole,
  getRoleDisplayLabel,
  listLocalStaff,
  removeLocalAccount,
  saveLocalAccount
} from '@/lib/authDirectory';

interface StaffAccessPanelProps {
  tenantId: string;
  tenantName: string;
  tenantType: 'clinic' | 'pharmacy';
  onStaffAdded?: (staff: { name: string; roleTitle: string }) => void;
}

export default function StaffAccessPanel({
  tenantId,
  tenantName,
  tenantType,
  onStaffAdded
}: StaffAccessPanelProps) {
  const [staffAccounts, setStaffAccounts] = useState<AccountRecord[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>(
    tenantType === 'pharmacy' ? 'pharmacist' : 'receptionist'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setRole(tenantType === 'pharmacy' ? 'pharmacist' : 'receptionist');
    const loadStaff = async () => {
      const localList = listLocalStaff(tenantId);
      setStaffAccounts(localList);

      try {
        const res = await fetch(`/api/auth/staff?tenantId=${encodeURIComponent(tenantId)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.staff) && data.staff.length > 0) {
            const mergedMap = new Map<string, AccountRecord>();
            for (const item of localList) {
              mergedMap.set(item.email.toLowerCase(), item);
            }
            for (const remote of data.staff) {
              const key = String(remote.email || '').toLowerCase();
              const existing = mergedMap.get(key);
              mergedMap.set(key, {
                ...remote,
                tenant_name: tenantName,
                tenant_type:
                  remote.role === 'pharmacist' || remote.role === 'pharmacy_owner'
                    ? 'pharmacy'
                    : tenantType,
                password: existing?.password,
              });
            }
            setStaffAccounts(Array.from(mergedMap.values()));
          }
        }
      } catch {
        // Keep local directory cleanly
      }
    };
    if (tenantId) loadStaff();
  }, [tenantId, tenantName, tenantType]);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();

    if (!trimmedName || !normalizedEmail || password.length < 6) {
      setErrorMsg('Please enter staff full name, Gmail ID, and a password (at least 6 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: trimmedName,
          email: normalizedEmail,
          password,
          role,
          phone: phone.trim(),
          tenantId,
          tenantName,
          tenantType
        })
      });
      const data = await res.json();

      if (!res.ok) {
        setSubmitting(false);
        setErrorMsg(data?.error || 'Unable to add staff member.');
        return;
      }

      const newRecord: AccountRecord = {
        user_id: data?.staff?.user_id || `staff-${Date.now()}`,
        email: normalizedEmail,
        password,
        full_name: trimmedName,
        role,
        phone: phone.trim(),
        tenant_id: tenantId,
        tenant_name: tenantName,
        tenant_type:
          role === 'pharmacist' || role === 'pharmacy_owner' ? 'pharmacy' : tenantType,
        is_new_signup: true,
        created_at: new Date().toISOString()
      };

      saveLocalAccount(newRecord);
      setStaffAccounts((prev) => [
        newRecord,
        ...prev.filter((s) => s.email.toLowerCase() !== normalizedEmail)
      ]);
      onStaffAdded?.({
        name: trimmedName,
        roleTitle: getRoleDisplayLabel(role)
      });

      setSuccessMsg(
        `Login created for ${trimmedName} (${normalizedEmail}) as ${getRoleDisplayLabel(role)}. They can now sign in on SuperClinic using this Gmail ID & Password.`
      );
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
    } catch {
      setErrorMsg('Network error creating staff login. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveStaff = async (member: AccountRecord) => {
    removeLocalAccount(member.email, tenantId);
    setStaffAccounts((prev) =>
      prev.filter((s) => s.email.toLowerCase() !== member.email.toLowerCase())
    );
    try {
      await fetch(
        `/api/auth/staff?userId=${encodeURIComponent(member.user_id)}&tenantId=${encodeURIComponent(tenantId)}`,
        { method: 'DELETE' }
      );
    } catch {
      // Local removal already completed
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold uppercase tracking-wider mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Buyer / Admin Staff Access Control</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Add Staff Logins (Gmail &amp; Password)
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Add Receptionists, Doctors, Clinic Managers, or Pharmacists for <strong>{tenantName}</strong>. When they enter their Gmail ID &amp; Password on the SuperClinic Sign In page, they will be routed directly into your workspace with their assigned role.
          </p>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-2">
          <Users className="w-4 h-4 text-teal-400" />
          <span>{staffAccounts.length} Accounts</span>
        </div>
      </div>

      {/* Add Staff Form */}
      <form
        onSubmit={handleAddStaff}
        autoComplete="off"
        className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
      >
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-teal-600" />
          <span>Provision New Staff Member Login</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Staff Full Name</label>
            <div className="relative">
              <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                autoComplete="off"
                placeholder="e.g. Priya Patel"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Staff Gmail / Email ID</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                autoComplete="off"
                placeholder="staff.member@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Assigned Role (Auto-Detected at Login)</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:border-teal-600"
            >
              {tenantType === 'clinic' ? (
                <>
                  <option value="receptionist">Receptionist (Front Desk &amp; Fees)</option>
                  <option value="doctor">Doctor (OPD Cabin &amp; Rx)</option>
                  <option value="clinic_admin">Clinic Admin (Manager)</option>
                  <option value="pharmacist">Pharmacist (In-House Pharmacy POS)</option>
                </>
              ) : (
                <>
                  <option value="pharmacist">Pharmacist / POS Cashier</option>
                  <option value="pharmacy_owner">Pharmacy Store Manager / Co-Owner</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Staff Login Password</label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-8 pr-9 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-teal-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Mobile (+91, Optional)</label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="tel"
                autoComplete="off"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-extrabold transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? 'Creating Staff Login...' : 'Add Staff Member'}</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}
      </form>

      {/* Staff Directory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-xs uppercase tracking-wider text-slate-600">
            Authorized Staff &amp; Owner Accounts ({staffAccounts.length})
          </span>
          <span className="text-xs text-slate-500">Auto-routed via Gmail ID at Sign In</span>
        </div>

        {staffAccounts.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No staff members added yet. Use the form above to add your Receptionists, Doctors, or Pharmacists with their Gmail ID &amp; Password.
          </div>
        ) : (
          <table className="w-full min-w-[600px] text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Staff Name</th>
                <th className="py-3 px-4">Gmail / Email Login</th>
                <th className="py-3 px-4">Assigned Role</th>
                <th className="py-3 px-4">Destination Portal</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffAccounts.map((member) => {
                const isPharm =
                  member.role === 'pharmacist' || member.role === 'pharmacy_owner';
                return (
                  <tr key={member.email} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{member.full_name}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{member.email}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isPharm
                            ? 'bg-emerald-100 text-emerald-800'
                            : member.role === 'doctor'
                            ? 'bg-teal-100 text-teal-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {getRoleDisplayLabel(member.role)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {isPharm ? 'Pharmacy Store POS' : 'Clinic / Hospital HIS'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveStaff(member)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
