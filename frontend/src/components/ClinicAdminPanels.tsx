'use client';

import React, { useState } from 'react';
import {
  FlaskConical,
  Users,
  Wallet,
  MessageSquare,
  Send,
  CheckCircle,
  Download,
  Plus,
  BarChart3,
  Clock
} from 'lucide-react';
import {
  LabTestCatalogItem,
  LabOrder,
  DoctorReferral,
  StaffAttendanceRow,
  SalaryCashbookEntry,
  BroadcastLogItem,
  CompletedConsultation,
  QueueItem
} from '@/lib/clinicDefaults';
import { formatDayDateTime, formatDayDate } from '@/lib/dateTime';
import { Patient } from '@/types';

async function postWorkspaceEvent(action: string, tenantId: string, payload: Record<string, unknown>) {
  try {
    await fetch('/api/clinic/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, tenantId, payload })
    });
  } catch (err) {
    console.warn('Workspace sync fallback:', err);
  }
}

/* ============================================================================
   1. LAB TESTS CATALOG & INVESTIGATION REPORTS PANEL
   ============================================================================ */
interface LabPanelProps {
  tenantId: string;
  labTests: LabTestCatalogItem[];
  labOrders: LabOrder[];
  onAddLabOrder: (order: LabOrder) => void;
  onUpdateOrderStatus: (orderId: string, status: LabOrder['status'], resultSummary: string) => void;
  lobbyQueue: QueueItem[];
  patients: Patient[];
}

export function LabManagementPanel({
  tenantId,
  labTests,
  labOrders,
  onAddLabOrder,
  onUpdateOrderStatus,
  lobbyQueue,
  patients
}: LabPanelProps) {
  const [selectedPatient, setSelectedPatient] = useState(
    lobbyQueue[0]?.name || patients[0]?.name || ''
  );
  const [selectedTestId, setSelectedTestId] = useState(labTests[0]?.id || 'lab-1');
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [resultInput, setResultInput] = useState('');

  const handleOrderTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const patientToUse = selectedPatient || lobbyQueue[0]?.name || patients[0]?.name;
    const testObj = labTests.find((t) => t.id === selectedTestId) || labTests[0];
    if (!testObj || !patientToUse) return;

    const matchedQueue = lobbyQueue.find((q) => q.name === patientToUse);
    const matchedPatient = patients.find((p) => p.name === patientToUse);
    const mrn = matchedQueue?.mrn || matchedPatient?.mrn || `MRN-2026-${Math.floor(10 + Math.random() * 89)}`;

    const newOrder: LabOrder = {
      id: `lab-ord-${Date.now()}`,
      patientName: patientToUse,
      patientMrn: mrn,
      testName: testObj.name,
      priceInr: testObj.priceInr,
      status: 'sample_collected',
      resultSummary: 'Sample collected • Processing in lab',
      orderedAt: formatDayDateTime()
    };

    onAddLabOrder(newOrder);
    await postWorkspaceEvent('add_lab_order', tenantId, {
      patientName: newOrder.patientName,
      patientMrn: newOrder.patientMrn,
      testName: newOrder.testName,
      priceInr: newOrder.priceInr,
      status: newOrder.status
    });
  };

  const patientChoices = Array.from(
    new Set([
      ...lobbyQueue.map((q) => q.name),
      ...patients.map((p) => p.name)
    ])
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-blue-600" />
            <span>Laboratory Catalog &amp; Investigation Tracking</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Order Indian diagnostic tests, record lab findings, and attach investigation reports to EMRs.
          </p>
        </div>
        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200">
          {labOrders.filter((o) => o.status === 'report_ready').length} Reports Ready / {labOrders.length} Total
        </span>
      </div>

      {/* Quick Order Form */}
      <form
        onSubmit={handleOrderTest}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Select Patient</label>
          {patientChoices.length === 0 ? (
            <input
              type="text"
              required
              placeholder="Enter patient name..."
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            />
          ) : (
            <select
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              {patientChoices.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          )}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-slate-700 mb-1">Diagnostic Investigation</label>
          <select
            value={selectedTestId}
            onChange={(e) => setSelectedTestId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
          >
            {labTests.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code}) — ₹{t.priceInr}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Order Investigation</span>
        </button>
      </form>

      {/* Active Orders List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="font-bold text-xs uppercase tracking-wider text-slate-600">Patient Investigation Orders</span>
          <span className="text-xs text-slate-500">All rates in ₹ INR</span>
        </div>
        <div className="divide-y divide-slate-100">
          {labOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No diagnostic lab orders placed yet. Use the form above to order an investigation.
            </div>
          ) : labOrders.map((ord) => (
            <div key={ord.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 w-full sm:flex-1 sm:min-w-[240px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-sm text-slate-900">{ord.patientName}</span>
                  <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{ord.patientMrn}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    ord.status === 'report_ready'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {ord.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs font-bold text-blue-700">{ord.testName} • ₹{ord.priceInr} • Ordered {ord.orderedAt}</p>
                {editingResultId === ord.id ? (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={resultInput}
                      onChange={(e) => setResultInput(e.target.value)}
                      placeholder="Enter lab test result values..."
                      className="flex-1 px-3 py-1.5 rounded-lg border border-blue-300 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateOrderStatus(ord.id, 'report_ready', resultInput || 'Normal range');
                        setEditingResultId(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Save Report
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">Result: <strong>{ord.resultSummary}</strong></p>
                )}
              </div>

              {ord.status !== 'report_ready' && editingResultId !== ord.id && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingResultId(ord.id);
                    setResultInput('Hb: 13.4 g/dL, WBC: 7,400 /uL — Within normal limits');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-bold transition"
                >
                  Enter Report Result
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Lab Test Catalog Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200">
          <span className="font-bold text-xs uppercase tracking-wider text-slate-600">Standard Indian Lab Test Catalog</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
          {labTests.map((t) => (
            <div key={t.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{t.code}</span>
                <span className="text-sm font-black text-slate-900">₹{t.priceInr}</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{t.name}</p>
              <p className="text-[11px] text-slate-500">{t.category} • {t.sampleType} • {t.turnaroundHours}h TAT</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. DOCTOR REFERRALS & COMMISSION LEDGER PANEL
   ============================================================================ */
interface ReferralsPanelProps {
  tenantId: string;
  referrals: DoctorReferral[];
  onAddReferral: (ref: DoctorReferral) => void;
  onSettleReferral: (id: string) => void;
}

export function ReferralsLedgerPanel({
  tenantId,
  referrals,
  onAddReferral,
  onSettleReferral
}: ReferralsPanelProps) {
  const [refDoctor, setRefDoctor] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [patientName, setPatientName] = useState('');
  const [billedAmount, setBilledAmount] = useState(1000);
  const [commissionPercent, setCommissionPercent] = useState(15);

  const totalPending = referrals
    .filter((r) => r.payoutStatus === 'pending')
    .reduce((acc, r) => acc + r.commissionAmount, 0);

  const totalPaid = referrals
    .filter((r) => r.payoutStatus === 'paid')
    .reduce((acc, r) => acc + r.commissionAmount, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const commissionAmount = Math.round((billedAmount * commissionPercent) / 100);
    const newRef: DoctorReferral = {
      id: `ref-${Date.now()}`,
      referringDoctor: refDoctor,
      clinicName,
      patientName,
      serviceType: 'Specialist OPD + Diagnostics',
      billedAmount,
      commissionPercent,
      commissionAmount,
      payoutStatus: 'pending',
      date: formatDayDateTime()
    };
    onAddReferral(newRef);
    setRefDoctor('');
    setClinicName('');
    setPatientName('');
    await postWorkspaceEvent('add_referral', tenantId, {
      referringDoctor: newRef.referringDoctor,
      clinicName: newRef.clinicName,
      patientName: newRef.patientName,
      serviceType: newRef.serviceType,
      billedAmount: newRef.billedAmount,
      commissionPercent: newRef.commissionPercent,
      commissionAmount: newRef.commissionAmount,
      payoutStatus: newRef.payoutStatus
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-600" />
            <span>Doctor Referrals &amp; Commission Ledger (₹ INR)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Track referring specialists, auto-calculate referral commission %, and settle payouts.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 font-bold text-amber-800">
            Pending Payout: ₹{totalPending}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
            Settled: ₹{totalPaid}
          </span>
        </div>
      </div>

      {/* Add Referral Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Referring Doctor</label>
          <input
            type="text"
            required
            placeholder="Dr. Kiran Mehta"
            value={refDoctor}
            onChange={(e) => setRefDoctor(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Clinic / Center</label>
          <input
            type="text"
            placeholder="Clinic Name, City"
            value={clinicName}
            onChange={(e) => setClinicName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Patient Name</label>
          <input
            type="text"
            required
            placeholder="Patient full name"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Bill ₹</label>
            <input
              type="number"
              value={billedAmount}
              onChange={(e) => setBilledAmount(Number(e.target.value) || 0)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Comm %</label>
            <input
              type="number"
              value={commissionPercent}
              onChange={(e) => setCommissionPercent(Number(e.target.value) || 0)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
        <button
          type="submit"
          className="py-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" />
          <span>Add Referral</span>
        </button>
      </form>

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="divide-y divide-slate-100">
          {referrals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No doctor referrals recorded yet. Add a referral entry above.
            </div>
          ) : referrals.map((r) => (
            <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900">{r.referringDoctor}</span>
                  <span className="text-[11px] text-slate-500">({r.clinicName})</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    r.payoutStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {r.payoutStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Patient: <strong>{r.patientName}</strong> • Service: {r.serviceType} • Billed: ₹{r.billedAmount} ({r.commissionPercent}% = <strong className="text-purple-700">₹{r.commissionAmount}</strong>)
                </p>
              </div>

              {r.payoutStatus === 'pending' ? (
                <button
                  type="button"
                  onClick={() => onSettleReferral(r.id)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                >
                  Settle ₹{r.commissionAmount} Payout
                </button>
              ) : (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> Settled on {r.date}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. HR STAFF ATTENDANCE, SHIFTS & SALARY CASHBOOK PANEL
   ============================================================================ */
interface HRPanelProps {
  tenantId: string;
  staffList: StaffAttendanceRow[];
  onUpdateAttendance: (id: string, status: StaffAttendanceRow['status']) => void;
  cashbook: SalaryCashbookEntry[];
  onAddCashbookEntry: (entry: SalaryCashbookEntry) => void;
}

export function HRAttendanceCashbookPanel({
  tenantId,
  staffList,
  onUpdateAttendance,
  cashbook,
  onAddCashbookEntry
}: HRPanelProps) {
  const [staffName, setStaffName] = useState(staffList[0]?.name || '');
  const [entryType, setEntryType] = useState<'monthly_salary' | 'advance' | 'bonus'>('monthly_salary');
  const [amountInr, setAmountInr] = useState(20000);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'Bank Transfer' | 'Cash'>('UPI');
  const [notes, setNotes] = useState('Monthly Staff Salary');

  const totalDisbursed = cashbook.reduce((acc, c) => acc + c.amountInr, 0);

  const handleRecordSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenStaff = staffName || staffList[0]?.name || 'Staff Member';
    const newEntry: SalaryCashbookEntry = {
      id: `sal-${Date.now()}`,
      staffName: chosenStaff,
      entryType,
      amountInr,
      paymentMode,
      notes,
      date: formatDayDateTime()
    };
    onAddCashbookEntry(newEntry);
    await postWorkspaceEvent('record_salary_entry', tenantId, {
      staffName: newEntry.staffName,
      entryType: newEntry.entryType,
      amountInr: newEntry.amountInr,
      paymentMode: newEntry.paymentMode,
      notes: newEntry.notes
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-600" />
            <span>HR Staff Attendance, Shifts &amp; Salary Cashbook</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Mark daily staff attendance, review shift schedules, and record salary/advance disbursements in ₹ INR.
          </p>
        </div>
        <span className="text-xs font-bold text-slate-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
          Total Cashbook Outflow: ₹{totalDisbursed.toLocaleString('en-IN')}
        </span>
      </div>

      {/* Staff Attendance Roster */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="font-bold text-xs uppercase tracking-wider text-slate-600">
            Today&apos;s Staff Attendance ({formatDayDate()})
          </span>
          <span className="text-xs text-slate-500">
            {staffList.filter((s) => s.status === 'present').length}/{staffList.length} Present Full Day
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {staffList.map((st) => (
            <div key={st.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm text-slate-900">{st.name}</h4>
                <p className="text-xs text-slate-500">
                  {st.roleTitle} • Shift: <strong>{st.shift}</strong> • Base Pay: ₹{st.monthlySalary.toLocaleString('en-IN')}/mo
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {(['present', 'half_day', 'leave'] as const).map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => onUpdateAttendance(st.id, statusOption)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition capitalize ${
                      st.status === statusOption
                        ? statusOption === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : statusOption === 'half_day'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {statusOption.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Record Salary / Advance Cashbook Entry */}
      <form
        onSubmit={handleRecordSalary}
        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3"
      >
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Record Salary / Cash Advance Entry
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Member</label>
            <select
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
            >
              {staffList.map((st) => (
                <option key={st.id} value={st.name}>{st.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Entry Type</label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as 'monthly_salary' | 'advance' | 'bonus')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="monthly_salary">Monthly Salary</option>
              <option value="advance">Cash Advance</option>
              <option value="bonus">Bonus / Incentive</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹ INR)</label>
            <input
              type="number"
              required
              value={amountInr}
              onChange={(e) => setAmountInr(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Mode</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as 'UPI' | 'Bank Transfer' | 'Cash')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
          >
            Post to Cashbook
          </button>
        </div>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (e.g. December Salary, Overtime, Advance)..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
      </form>

      {/* Cashbook Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200">
          <span className="font-bold text-xs uppercase tracking-wider text-slate-600">Salary Cashbook Ledger</span>
        </div>
        <div className="divide-y divide-slate-100">
          {cashbook.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No salary or advance cashbook entries recorded yet.
            </div>
          ) : cashbook.map((entry) => (
            <div key={entry.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-slate-900">{entry.staffName}</span>{' '}
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {entry.entryType.replace('_', ' ')}
                </span>
                <p className="text-slate-500 mt-0.5">{entry.date} • {entry.paymentMode} • {entry.notes}</p>
              </div>
              <span className="text-sm font-black text-rose-700">- ₹{entry.amountInr.toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. MULTI-SELECT WHATSAPP BROADCAST PANEL
   ============================================================================ */
interface WhatsAppPanelProps {
  tenantId: string;
  lobbyQueue: QueueItem[];
  patients: Patient[];
  broadcastLogs: BroadcastLogItem[];
  onAddLog: (log: BroadcastLogItem) => void;
}

export function WhatsAppBroadcastPanel({
  tenantId,
  lobbyQueue,
  patients,
  broadcastLogs,
  onAddLog
}: WhatsAppPanelProps) {
  const allRecipients = Array.from(
    new Map(
      [
        ...lobbyQueue.map((q) => ({ id: q.id, name: q.name, phone: q.phone, source: `Lobby Token #${q.token}` })),
        ...patients.map((p) => ({ id: p.id, name: p.name, phone: p.phone, source: `EMR (${p.mrn})` }))
      ].map((item) => [item.name, item])
    ).values()
  );

  const [selectedNames, setSelectedNames] = useState<string[]>(
    lobbyQueue.map((q) => q.name)
  );
  const [templateType, setTemplateType] = useState('doctor_delay');
  const [message, setMessage] = useState(
    'Dr. Sharma is attending to an emergency patient. Scheduled OPD appointments are running ~20 minutes delayed. Thank you for your patience.'
  );
  const [justSent, setJustSent] = useState(false);

  const toggleRecipient = (name: string) => {
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const applyTemplate = (type: string) => {
    setTemplateType(type);
    if (type === 'doctor_delay') {
      setMessage('Dr. Sharma is attending to an emergency patient. Scheduled OPD appointments are running ~20 minutes delayed.');
    } else if (type === 'lab_ready') {
      setMessage('Your diagnostic lab investigation reports are ready at SuperClinic Ahmedabad. Collect at desk or view via WhatsApp.');
    } else if (type === 'emergency_notice') {
      setMessage('Clinic Notice: OPD hours shifted by 30 minutes today due to emergency surgery. Call +91-7016120398 for rescheduling.');
    }
  };

  const handleDispatch = async () => {
    const picked = allRecipients.filter((r) => selectedNames.includes(r.name));
    if (picked.length === 0) return;

    const newLog: BroadcastLogItem = {
      id: `wa-${Date.now()}`,
      campaignType: templateType,
      message,
      recipientCount: picked.length,
      recipientNames: picked.map((p) => p.name),
      sentAt: formatDayDateTime(),
      status: 'delivered'
    };
    onAddLog(newLog);
    setJustSent(true);

    await postWorkspaceEvent('send_whatsapp_broadcast', tenantId, {
      campaignType: templateType,
      templateName: templateType,
      message,
      recipients: picked
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-emerald-600" />
          <span>Multi-Select WhatsApp Broadcast &amp; Delay Alerts</span>
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Multi-select patients from the waiting lobby or EMR directory to dispatch bulk WhatsApp notifications.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recipient Multi-Select Directory */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Select Recipients ({selectedNames.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedNames(
                  selectedNames.length === allRecipients.length ? [] : allRecipients.map((r) => r.name)
                )
              }
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              {selectedNames.length === allRecipients.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {allRecipients.map((r) => (
              <label
                key={r.id}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={selectedNames.includes(r.name)}
                    onChange={() => toggleRecipient(r.name)}
                    className="rounded border-slate-300 text-emerald-600"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{r.name}</p>
                    <p className="text-[11px] text-slate-500">{r.phone}</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  {r.source}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Message Composer */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyTemplate('doctor_delay')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                templateType === 'doctor_delay' ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              Doctor Delay Notice
            </button>
            <button
              type="button"
              onClick={() => applyTemplate('lab_ready')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                templateType === 'lab_ready' ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              Lab Report Ready
            </button>
            <button
              type="button"
              onClick={() => applyTemplate('emergency_notice')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                templateType === 'emergency_notice' ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              Emergency Schedule Shift
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Message Body</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-600 font-medium"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Dispatching to <strong>{selectedNames.length} selected patients</strong>
            </span>
            <button
              type="button"
              disabled={selectedNames.length === 0}
              onClick={handleDispatch}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 disabled:opacity-50 text-white font-bold text-xs hover:bg-emerald-700 transition"
            >
              <Send className="w-4 h-4" />
              <span>Send WhatsApp Broadcast</span>
            </button>
          </div>

          {justSent && (
            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Dispatched to {broadcastLogs[0]?.recipientCount} patients via Meta Cloud API &amp; logged!</span>
            </div>
          )}
        </div>
      </div>

      {/* Dispatch Campaign Log */}
      {broadcastLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 border-b border-slate-200">
            <span className="font-bold text-xs uppercase tracking-wider text-slate-600">Recent WhatsApp Campaigns</span>
          </div>
          <div className="divide-y divide-slate-100">
            {broadcastLogs.map((log) => (
              <div key={log.id} className="p-4 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{log.recipientCount} Recipients</span>{' '}
                  <span className="text-slate-500">({log.recipientNames.join(', ')})</span>
                  <p className="text-slate-600 mt-0.5">{log.message}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase">
                  {log.status} • {log.sentAt}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   5. FINANCIAL ANALYTICS, DOCTOR PERFORMANCE & TALLY ERP EXPORT
   ============================================================================ */
interface ReportsTallyProps {
  tenantName: string;
  activeBranch: string;
  consultHistory: CompletedConsultation[];
  labOrders: LabOrder[];
  referrals: DoctorReferral[];
  cashbook: SalaryCashbookEntry[];
}

export function FinancialReportsTallyPanel({
  tenantName,
  activeBranch,
  consultHistory,
  labOrders,
  referrals,
  cashbook
}: ReportsTallyProps) {
  const [exporting, setExporting] = useState<string | null>(null);

  const opdCollected = consultHistory
    .filter((c) => c.feeStatus !== 'pending_at_desk')
    .reduce((acc, c) => acc + c.feeAmount, 0);

  const opdPendingDues = consultHistory
    .filter((c) => c.feeStatus === 'pending_at_desk')
    .reduce((acc, c) => acc + c.feeAmount, 0);

  const labRevenue = labOrders.reduce((acc, l) => acc + l.priceInr, 0);
  const referralLiability = referrals.reduce((acc, r) => acc + r.commissionAmount, 0);
  const salaryOutflow = cashbook.reduce((acc, s) => acc + s.amountInr, 0);

  const durations = consultHistory
    .map((c) => c.consultDurationSec || 0)
    .filter((d) => d > 0);
  const avgConsultSec =
    durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 360;

  const handleTallyExport = async (format: 'csv' | 'xml') => {
    setExporting(format);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const records = [
        ...consultHistory.map((c) => ({
          date: today,
          voucherType: 'Sales',
          ledgerName: 'OPD Consultation Fees',
          partyName: c.name,
          amountInr: c.feeAmount,
          mode: c.paymentMethod || 'Pending',
          status: c.feeStatus,
          narration: `${c.diagnosis} (ICD-10: ${c.icd10})`
        })),
        ...labOrders.map((l) => ({
          date: today,
          voucherType: 'Sales',
          ledgerName: 'Diagnostic Lab Income',
          partyName: l.patientName,
          amountInr: l.priceInr,
          mode: 'UPI',
          status: l.status,
          narration: l.testName
        })),
        ...cashbook.map((s) => ({
          date: s.date,
          voucherType: 'Payment',
          ledgerName: 'Staff Salaries & Advances',
          partyName: s.staffName,
          amountInr: s.amountInr,
          mode: s.paymentMode,
          status: 'paid',
          narration: s.notes
        }))
      ];

      const res = await fetch('/api/clinic/tally-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          tenantName,
          branchName: activeBranch,
          records
        })
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `superclinic-tally-${format === 'xml' ? 'vouchers.xml' : 'ledger.csv'}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-teal-600" />
            <span>OPD Growth Analytics, Performance &amp; Tally ERP Export</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Branch: <strong>{activeBranch}</strong> • Financial ledger, dues reconciliation, and Tally-ready exports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleTallyExport('csv')}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting === 'csv' ? 'Exporting...' : 'Export Tally CSV'}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleTallyExport('xml')}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-teal-400" />
            <span>{exporting === 'xml' ? 'Exporting...' : 'Export Tally XML'}</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] text-slate-500 font-bold uppercase">OPD + Lab Collected</span>
          <h3 className="text-2xl font-black text-emerald-700 mt-1">
            ₹{(opdCollected + labRevenue).toLocaleString('en-IN')}
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">
            OPD: ₹{opdCollected} + Labs: ₹{labRevenue}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] text-slate-500 font-bold uppercase">Pending Dues at Desk</span>
          <h3 className="text-2xl font-black text-amber-600 mt-1">₹{opdPendingDues.toLocaleString('en-IN')}</h3>
          <p className="text-[11px] text-slate-500 mt-1">
            {consultHistory.filter((c) => c.feeStatus === 'pending_at_desk').length} invoices awaiting collection
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] text-slate-500 font-bold uppercase">Doctor Performance</span>
          <h3 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-1.5">
            <Clock className="w-5 h-5 text-teal-600" />
            <span>{Math.floor(avgConsultSec / 60)}m {avgConsultSec % 60}s</span>
          </h3>
          <p className="text-[11px] text-teal-600 font-bold mt-1">
            Avg consult time ({consultHistory.length} consults)
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[11px] text-slate-500 font-bold uppercase">Referrals &amp; HR Cashbook</span>
          <h3 className="text-2xl font-black text-rose-700 mt-1">
            ₹{(referralLiability + salaryOutflow).toLocaleString('en-IN')}
          </h3>
          <p className="text-[11px] text-slate-500 mt-1">
            Salaries: ₹{salaryOutflow.toLocaleString('en-IN')} • Ref: ₹{referralLiability}
          </p>
        </div>
      </div>
    </div>
  );
}
