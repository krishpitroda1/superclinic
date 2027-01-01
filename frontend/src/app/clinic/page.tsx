'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  Clock, 
  FileText, 
  Receipt, 
  MessageSquare, 
  BarChart3, 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Search, 
  Printer, 
  ArrowLeft, 
  LogOut, 
  QrCode, 
  History,
  Building2,
  ArrowRight,
  FlaskConical,
  Wallet,
  Calendar,
  Activity,
  Share2,
  Timer,
  UserPlus
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatDayDateTime, formatLiveClock } from '@/lib/dateTime';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { Patient } from '@/types';
import {
  QueueItem,
  CompletedConsultation,
  VitalsSnapshot,
  LabOrder,
  DoctorReferral,
  StaffAttendanceRow,
  SalaryCashbookEntry,
  BroadcastLogItem,
  APPOINTMENT_TIME_SLOTS,
  INDIAN_LAB_TESTS,
  DEFAULT_LOBBY_QUEUE,
  DEFAULT_CONSULT_HISTORY,
  DEFAULT_LAB_ORDERS,
  DEFAULT_REFERRALS,
  DEFAULT_STAFF_ATTENDANCE,
  DEFAULT_SALARY_CASHBOOK
} from '@/lib/clinicDefaults';
import {
  LabManagementPanel,
  ReferralsLedgerPanel,
  HRAttendanceCashbookPanel,
  WhatsAppBroadcastPanel,
  FinancialReportsTallyPanel
} from '@/components/ClinicAdminPanels';
import StaffAccessPanel from '@/components/StaffAccessPanel';

export default function ClinicDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'queue' | 'emr' | 'prescribe' | 'history' | 'billing' | 'lab' | 'referrals' | 'hr' | 'broadcast' | 'reports' | 'staff'>('queue');
  const [accountRole, setAccountRole] = useState<string>('doctor');
  
  // Organization Context from Session
  const [tenantInfo, setTenantInfo] = useState({
    tenantId: '11111111-1111-1111-1111-111111111111',
    name: 'Apollo Multi-Speciality Hospital',
    doctorName: 'Dr. Rajesh Sharma, MD',
    role: 'doctor'
  });
  const [branches, setBranches] = useState<string[]>([]);
  const [activeBranch, setActiveBranch] = useState<string>('');
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');

  // State
  const [patients, setPatients] = useState<Patient[]>([]);
  const [activeConsultPatient, setActiveConsultPatient] = useState<QueueItem | null>(null);
  const [emrSearch, setEmrSearch] = useState('');

  // Active Reception Lobby Queue (Patients waiting for Doctor)
  const [lobbyQueue, setLobbyQueue] = useState<QueueItem[]>(DEFAULT_LOBBY_QUEUE);
  const [queueViewMode, setQueueViewMode] = useState<'queue' | 'schedule'>('queue');
  const [showBookModal, setShowBookModal] = useState(false);
  const [apptPatientName, setApptPatientName] = useState('');
  const [apptPhone, setApptPhone] = useState('+91-7016120398');
  const [apptTimeSlot, setApptTimeSlot] = useState(APPOINTMENT_TIME_SLOTS[3]);
  const [apptReason, setApptReason] = useState('General OPD Consultation');
  const [apptSendWhatsapp, setApptSendWhatsapp] = useState(true);
  const [bookingSuccessBanner, setBookingSuccessBanner] = useState<string | null>(null);

  // Consultation History (Completed Consultations)
  const [consultHistory, setConsultHistory] = useState<CompletedConsultation[]>(DEFAULT_CONSULT_HISTORY);

  // Doctor Cabin: 1-Click Timer, Vitals, Lab Orders & Rx
  const [timerRunning, setTimerRunning] = useState(false);
  const [consultElapsedSec, setConsultElapsedSec] = useState(0);
  const [patientVitals, setPatientVitals] = useState<VitalsSnapshot>({
    bp: '122/80',
    pulse: '76',
    tempF: '98.6',
    spo2: '99',
    weightKg: '68'
  });
  const [selectedCabinLabIds, setSelectedCabinLabIds] = useState<string[]>([]);

  // Enterprise Modules State
  const [labOrders, setLabOrders] = useState<LabOrder[]>(DEFAULT_LAB_ORDERS);
  const [referrals, setReferrals] = useState<DoctorReferral[]>(DEFAULT_REFERRALS);
  const [staffList, setStaffList] = useState<StaffAttendanceRow[]>(DEFAULT_STAFF_ATTENDANCE);
  const [cashbook, setCashbook] = useState<SalaryCashbookEntry[]>(DEFAULT_SALARY_CASHBOOK);
  const [broadcastLogs, setBroadcastLogs] = useState<BroadcastLogItem[]>([]);

  // Doctor Prescription Form State
  const [rxDiagnosis, setRxDiagnosis] = useState('Acute Upper Respiratory Tract Infection (Viral Pharyngitis)');
  const [rxIcd10, setRxIcd10] = useState('J06.9');
  const [rxAdvice, setRxAdvice] = useState('Steam inhalation twice daily, warm saline gargles, adequate hydration.');
  const [rxMeds, setRxMeds] = useState([
    { name: 'Dolo 650 (Paracetamol)', dosage: '650mg', frequency: '1-1-1', duration: '3 days', instructions: 'After meals' },
    { name: 'Augmentin 625 Duo', dosage: '625mg', frequency: '1-0-1', duration: '5 days', instructions: 'After meals' },
    { name: 'Pan 40 (Pantoprazole)', dosage: '40mg', frequency: '1-0-0', duration: '5 days', instructions: 'Empty stomach in morning' }
  ]);

  // Fee Collection Dialog State (In Cabin vs Send to Reception Desk)
  const [showFeeRoutingModal, setShowFeeRoutingModal] = useState(false);
  const [cabinFeeAmount, setCabinFeeAmount] = useState<number>(500);
  const [cabinPaymentMethod, setCabinPaymentMethod] = useState<'UPI' | 'Cash' | 'Card'>('UPI');

  // Printable Prescription Modal State
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [activePrintRecord, setActivePrintRecord] = useState<CompletedConsultation | null>(null);

  // Live Clock (Day, Date & Time)
  const [liveNow, setLiveNow] = useState<Date>(new Date());

  // Register New Patient Modal State
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [regName, setRegName] = useState('');
  const [regAge, setRegAge] = useState(32);
  const [regGender, setRegGender] = useState('Male');
  const [regPhone, setRegPhone] = useState('+91-7016120398');
  const [regBloodGroup, setRegBloodGroup] = useState('B+');
  const [regHeight, setRegHeight] = useState(170);
  const [regWeight, setRegWeight] = useState(68);
  const [regReason, setRegReason] = useState('General Consultation');
  const [regAddToQueue, setRegAddToQueue] = useState(true);

  // Live 1-second clock tick
  useEffect(() => {
    const t = setInterval(() => setLiveNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Consultation Timer Effect
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setConsultElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const tenantIdRef = useRef(tenantInfo.tenantId);
  const tenantNameRef = useRef(tenantInfo.name);
  const doctorNameRef = useRef(tenantInfo.doctorName);
  const lastServerUpdatedAtRef = useRef(0);
  const mutationSeqRef = useRef(0);

  const applySyncedPayload = (p: Record<string, unknown> | null | undefined) => {
    if (!p || typeof p !== 'object') return;
    if (Array.isArray(p.patients)) setPatients(p.patients as Patient[]);
    if (Array.isArray(p.queue)) setLobbyQueue(p.queue as QueueItem[]);
    if (Array.isArray(p.history)) setConsultHistory(p.history as CompletedConsultation[]);
    if (Array.isArray(p.labOrders)) setLabOrders(p.labOrders as LabOrder[]);
    if (Array.isArray(p.referrals)) setReferrals(p.referrals as DoctorReferral[]);
    if (Array.isArray(p.staffList)) setStaffList(p.staffList as StaffAttendanceRow[]);
    if (Array.isArray(p.cashbook)) setCashbook(p.cashbook as SalaryCashbookEntry[]);
    if (Array.isArray(p.broadcastLogs)) setBroadcastLogs(p.broadcastLogs as BroadcastLogItem[]);
    if (Array.isArray(p.branches)) setBranches(p.branches as string[]);
    if (typeof p.activeBranch === 'string') setActiveBranch(p.activeBranch);
  };

  const pushClinicWorkspaceToServer = async (
    tid: string,
    payload: Record<string, unknown>,
    seq?: number
  ) => {
    try {
      const res = await fetch('/api/clinic/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        keepalive: true,
        body: JSON.stringify({
          action: 'sync_state',
          tenantId: tid,
          payload
        })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.updatedAt === 'number') {
        lastServerUpdatedAtRef.current = Math.max(lastServerUpdatedAtRef.current, data.updatedAt);
      }
      if (seq !== undefined && seq !== mutationSeqRef.current) {
        return;
      }
    } catch (err) {
      console.warn('Server clinic sync skipped:', err);
    }
  };

  // Synchronize full state across tabs, local storage, and server (cross-device) per tenant
  const syncClinicState = (overrides: Partial<{
    patients: Patient[];
    queue: QueueItem[];
    history: CompletedConsultation[];
    labOrders: LabOrder[];
    referrals: DoctorReferral[];
    staffList: StaffAttendanceRow[];
    cashbook: SalaryCashbookEntry[];
    broadcastLogs: BroadcastLogItem[];
    branches: string[];
    activeBranch: string;
  }>) => {
    if (typeof window === 'undefined') return;
    try {
      const activeTid = tenantIdRef.current || tenantInfo.tenantId;
      const storageKey = `superclinic_clinic_v2_${activeTid}`;
      const seq = ++mutationSeqRef.current;
      const payload = {
        tenantName: tenantNameRef.current || tenantInfo.name,
        doctorName: doctorNameRef.current || tenantInfo.doctorName,
        patients: overrides.patients ?? patients,
        queue: overrides.queue ?? lobbyQueue,
        history: overrides.history ?? consultHistory,
        labOrders: overrides.labOrders ?? labOrders,
        referrals: overrides.referrals ?? referrals,
        staffList: overrides.staffList ?? staffList,
        cashbook: overrides.cashbook ?? cashbook,
        broadcastLogs: overrides.broadcastLogs ?? broadcastLogs,
        branches: overrides.branches ?? branches,
        activeBranch: overrides.activeBranch ?? activeBranch,
        timestamp: Date.now()
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));

      if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel('superclinic_clinic_channel');
        channel.postMessage({ type: 'SYNC_CLINIC', tenantKey: activeTid, payload });
        channel.close();
      }

      void pushClinicWorkspaceToServer(activeTid, payload, seq);
    } catch (e) {
      console.error('Error during clinic sync broadcast:', e);
    }
  };

  // Backwards-compatible wrapper
  const broadcastSync = (queue: QueueItem[], history: CompletedConsultation[]) => {
    syncClinicState({ queue, history });
  };

  // Switch role between Doctor, Receptionist, and Clinic Admin
  const handleSwitchRole = (newRole: 'doctor' | 'receptionist' | 'clinic_admin') => {
    const updatedTenant = {
      ...tenantInfo,
      role: newRole
    };
    setTenantInfo(updatedTenant);
    if (newRole === 'receptionist' && ['prescribe', 'lab', 'referrals', 'hr', 'broadcast', 'reports', 'staff'].includes(activeTab)) {
      setActiveTab('queue');
    } else if (newRole !== 'doctor' && activeTab === 'prescribe') {
      setActiveTab('queue');
    }
    const rawSession = localStorage.getItem('superclinic_session');
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession);
        parsed.role = newRole;
        parsed.full_name = updatedTenant.doctorName;
        localStorage.setItem('superclinic_session', JSON.stringify(parsed));
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Initialize session and real-time synchronization
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let currentTenantId = '11111111-1111-1111-1111-111111111111';
    let currentTenant = 'Apollo Multi-Speciality Hospital';
    let currentRole = 'doctor';
    let currentDoctorName = 'Dr. Rajesh Sharma, MD';
    let isNewSignupTenant = false;

    const rawSession = localStorage.getItem('superclinic_session');
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession);
        currentRole = parsed.role || 'doctor';
        currentTenantId = parsed.tenant_id || '11111111-1111-1111-1111-111111111111';
        currentTenant = parsed.tenant_name || 'Apollo Multi-Speciality Hospital';
        currentDoctorName =
          parsed.full_name || (currentRole === 'doctor' ? 'Dr. Rajesh Sharma, MD' : 'Priya (Reception Desk)');
        isNewSignupTenant =
          Boolean(parsed.is_new_signup) ||
          currentTenantId.startsWith('trial-') ||
          currentTenantId.startsWith('tenant-') ||
          currentTenantId !== '11111111-1111-1111-1111-111111111111';

        setTenantInfo({
          tenantId: currentTenantId,
          name: currentTenant,
          doctorName: currentDoctorName,
          role: currentRole
        });
        setAccountRole(parsed.account_role || currentRole);
        if (currentRole !== 'doctor' && activeTab === 'prescribe') {
          setActiveTab('queue');
        }
        if (currentRole === 'receptionist' && ['prescribe', 'lab', 'referrals', 'hr', 'broadcast', 'reports', 'staff'].includes(activeTab)) {
          setActiveTab('queue');
        }
      } catch (e) {
        console.error('Session parse error:', e);
      }
    }

    const storageKey = `superclinic_clinic_v2_${currentTenantId}`;
    tenantIdRef.current = currentTenantId;
    tenantNameRef.current = currentTenant;
    doctorNameRef.current = currentDoctorName;
    const saved = localStorage.getItem(storageKey);
    let initialPayload: Record<string, unknown> | null = null;

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        initialPayload = {
          tenantName: currentTenant,
          doctorName: currentDoctorName,
          ...parsed
        };
        applySyncedPayload(parsed);
      } catch (err) {
        console.error('Data load error:', err);
      }
    } else if (isNewSignupTenant) {
      // Fresh empty workspace for new signup or newly added hospital (Requirement 1 & 2!)
      const ownerStaff: StaffAttendanceRow[] = [
        {
          id: 'st-owner',
          name: currentDoctorName,
          roleTitle: currentRole === 'doctor' ? 'Doctor / Owner' : currentRole === 'clinic_admin' ? 'Clinic Admin' : 'Reception Desk',
          shift: 'Full Day',
          status: 'present',
          monthlySalary: 0
        }
      ];
      initialPayload = {
        tenantName: currentTenant,
        doctorName: currentDoctorName,
        patients: [],
        queue: [],
        history: [],
        labOrders: [],
        referrals: [],
        staffList: ownerStaff,
        cashbook: [],
        broadcastLogs: [],
        branches: [],
        activeBranch: '',
        timestamp: Date.now()
      };
      applySyncedPayload(initialPayload);
      localStorage.setItem(storageKey, JSON.stringify(initialPayload));
    } else {
      // Default pre-seeded demo hospital
      initialPayload = {
        tenantName: currentTenant,
        doctorName: currentDoctorName,
        patients: [],
        queue: DEFAULT_LOBBY_QUEUE,
        history: DEFAULT_CONSULT_HISTORY,
        labOrders: DEFAULT_LAB_ORDERS,
        referrals: DEFAULT_REFERRALS,
        staffList: DEFAULT_STAFF_ATTENDANCE,
        cashbook: DEFAULT_SALARY_CASHBOOK,
        broadcastLogs: [],
        branches: [],
        activeBranch: '',
        timestamp: Date.now()
      };
      localStorage.setItem(storageKey, JSON.stringify(initialPayload));
    }

    let disposed = false;

    const hasMeaningfulClinicData = (p: Record<string, unknown> | null): boolean => {
      if (!p) return false;
      const keys = ['patients', 'queue', 'history', 'labOrders', 'referrals', 'cashbook', 'broadcastLogs', 'branches'];
      return keys.some((k) => Array.isArray(p[k]) && (p[k] as unknown[]).length > 0);
    };

    const pullClinicWorkspaceFromServer = async (seedIfEmpty = false) => {
      const pollSeq = mutationSeqRef.current;
      try {
        const res = await fetch(
          `/api/clinic/workspace?tenantId=${encodeURIComponent(currentTenantId)}&_ts=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (!res.ok || disposed) return;
        const data = await res.json();
        if (disposed || pollSeq !== mutationSeqRef.current) return;

        const serverWorkspace = data?.workspace;
        if (serverWorkspace && typeof serverWorkspace.updatedAt === 'number') {
          if (serverWorkspace.updatedAt > lastServerUpdatedAtRef.current) {
            lastServerUpdatedAtRef.current = serverWorkspace.updatedAt;
            applySyncedPayload(serverWorkspace);
            localStorage.setItem(
              storageKey,
              JSON.stringify({ ...serverWorkspace, timestamp: serverWorkspace.updatedAt })
            );
          }
        } else if (seedIfEmpty && hasMeaningfulClinicData(initialPayload)) {
          await pushClinicWorkspaceToServer(currentTenantId, initialPayload!);
        }
      } catch (err) {
        console.warn('Cross-device clinic poll error:', err);
      }
    };

    void pullClinicWorkspaceFromServer(true);

    const pollInterval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void pullClinicWorkspaceFromServer(false);
      }
    }, 1500);

    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void pullClinicWorkspaceFromServer(false);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    // BroadcastChannel listener for real-time same-browser cross-tab sync
    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('superclinic_clinic_channel');
      channel.onmessage = (event) => {
        if (event.data?.type === 'SYNC_CLINIC' && event.data?.tenantKey === currentTenantId && event.data?.payload) {
          applySyncedPayload(event.data.payload);
        }
      };
    }

    // Storage event listener for cross-window sync
    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          applySyncedPayload(JSON.parse(e.newValue));
        } catch (err) {
          console.error(err);
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    // Only load Supabase patients matching THIS specific tenant_id (never leak demo patients into new hospitals!)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    async function loadPatients() {
      if (!uuidRegex.test(currentTenantId) || isNewSignupTenant) return;
      try {
        const { data, error } = await supabase
          .from('patients')
          .select('*')
          .eq('tenant_id', currentTenantId);

        if (!error && data && data.length > 0) {
          setPatients(data);
        }
      } catch (err) {
        console.error('Error fetching patients:', err);
      }
    }
    loadPatients();

    return () => {
      disposed = true;
      clearInterval(pollInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Emergency Queue Bump handler
  const handleEmergencyBump = (idx: number) => {
    const updated = [...lobbyQueue];
    const target = updated.splice(idx, 1)[0];
    target.is_emergency = true;
    target.token = 1;
    // shift other tokens
    updated.forEach((item, i) => item.token = i + 2);
    const updatedQueue = [target, ...updated];
    setLobbyQueue(updatedQueue);
    broadcastSync(updatedQueue, consultHistory);
  };

  // Register New Patient (Walk-in / EMR Directory)
  const handleRegisterPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim()) return;

    const now = new Date();
    const stampedDateTime = formatDayDateTime(now);
    const nextToken = lobbyQueue.length + consultHistory.length + 1;
    const mrn = `MRN-${now.getFullYear()}-${String(patients.length + nextToken).padStart(2, '0')}`;
    const dobYear = now.getFullYear() - (regAge || 30);

    const newPatient: Patient = {
      id: `pat-${Date.now()}`,
      tenant_id: tenantInfo.tenantId,
      mrn,
      name: regName.trim(),
      dob: `${dobYear}-01-15`,
      gender: regGender,
      phone: regPhone.trim() || '+91-7016120398',
      height_cm: regHeight,
      weight_kg: regWeight,
      blood_group: regBloodGroup,
      created_at: now.toISOString()
    };

    const updatedPatients = [newPatient, ...patients];
    let updatedQueue = lobbyQueue;

    if (regAddToQueue) {
      const queueEntry: QueueItem = {
        id: `q-${Date.now()}`,
        token: nextToken,
        name: newPatient.name,
        age: regAge,
        gender: regGender.slice(0, 1).toUpperCase(),
        mrn,
        phone: newPatient.phone,
        reason: regReason.trim() || 'OPD Consultation',
        is_emergency: false,
        status: 'waiting',
        timeSlot: APPOINTMENT_TIME_SLOTS[nextToken % APPOINTMENT_TIME_SLOTS.length],
        checkedInAt: stampedDateTime,
        branch: activeBranch,
        whatsappConfirmed: true
      };
      updatedQueue = [...lobbyQueue, queueEntry];
    }

    setPatients(updatedPatients);
    setLobbyQueue(updatedQueue);
    syncClinicState({ patients: updatedPatients, queue: updatedQueue });

    setRegName('');
    setRegReason('General Consultation');
    setShowRegisterModal(false);
    setBookingSuccessBanner(
      `Registered ${newPatient.name} (${mrn})${regAddToQueue ? ` & added to Lobby Token #${nextToken}` : ''} • ${stampedDateTime}`
    );
  };

  // Add Walk-in -> opens clean patient registration modal
  const handleAddWalkIn = () => {
    setRegAddToQueue(true);
    setShowRegisterModal(true);
  };

  // Book Scheduled Appointment with Time Slot + WhatsApp Confirmation
  const handleBookAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptPatientName.trim()) return;

    const now = new Date();
    const stampedDateTime = formatDayDateTime(now);
    const nextToken = lobbyQueue.length + consultHistory.length + 1;
    const mrn = `MRN-${now.getFullYear()}-${String(patients.length + nextToken).padStart(2, '0')}`;

    const newEntry: QueueItem = {
      id: `appt-${Date.now()}`,
      token: nextToken,
      name: apptPatientName.trim(),
      age: 34,
      gender: 'M',
      mrn,
      phone: apptPhone.trim() || '+91-7016120398',
      reason: apptReason.trim() || 'OPD Consultation',
      is_emergency: false,
      status: 'waiting',
      timeSlot: apptTimeSlot,
      appointmentDate: now.toISOString().slice(0, 10),
      checkedInAt: stampedDateTime,
      branch: activeBranch,
      whatsappConfirmed: apptSendWhatsapp
    };

    // Also store in Patient EMR directory if not already present
    const alreadyExists = patients.some(
      (p) => p.name.toLowerCase() === newEntry.name.toLowerCase()
    );
    const updatedPatients = alreadyExists
      ? patients
      : [
          {
            id: `pat-${Date.now()}`,
            tenant_id: tenantInfo.tenantId,
            mrn,
            name: newEntry.name,
            dob: `${now.getFullYear() - 34}-01-15`,
            gender: 'Male',
            phone: newEntry.phone,
            height_cm: 170,
            weight_kg: 68,
            blood_group: 'O+',
            created_at: now.toISOString()
          },
          ...patients
        ];

    const updatedQueue = [...lobbyQueue, newEntry];
    setPatients(updatedPatients);
    setLobbyQueue(updatedQueue);
    syncClinicState({ patients: updatedPatients, queue: updatedQueue });

    setBookingSuccessBanner(
      `Booked Token #${nextToken} for ${newEntry.name} (${apptTimeSlot}, ${stampedDateTime})${apptSendWhatsapp ? ' • WhatsApp Confirmation Sent!' : ''}`
    );
    setApptPatientName('');
    setShowBookModal(false);
  };

  // Doctor starts consulting patient
  const handleStartConsult = (item: QueueItem) => {
    setActiveConsultPatient(item);
    setConsultElapsedSec(0);
    setTimerRunning(true);
    setSelectedCabinLabIds([]);
    setActiveTab('prescribe');
  };

  // Share Prescription Summary over WhatsApp
  const handleShareWhatsAppRx = (rec: CompletedConsultation) => {
    const medsText = rec.medications.map((m) => `• ${m.name} (${m.frequency}, ${m.duration})`).join('\n');
    const msg = encodeURIComponent(
      `*${tenantInfo.name}*${activeBranch ? ` (${activeBranch})` : ''}\nDigital Prescription for *${rec.name}* (${rec.mrn})\nDiagnosis: ${rec.diagnosis} [${rec.icd10}]\n\n*Medicines:*\n${medsText}\n\nAdvice: ${rec.advice}\nPharmacy QR Token: ${rec.dispenseTokenId}`
    );
    const digits = (rec.phone || '+917016120398').replace(/\D/g, '');
    window.open(`https://wa.me/${digits}?text=${msg}`, '_blank');
  };

  // Doctor finishes consultation and opens Fee Routing Modal
  const handleInitiateCompletion = () => {
    if (!activeConsultPatient) {
      if (lobbyQueue.length > 0) {
        setActiveConsultPatient(lobbyQueue[0]);
      } else {
        alert('Please select a patient from the queue first.');
        return;
      }
    }
    setShowFeeRoutingModal(true);
  };

  // Confirm Completion with Fee Routing Choice
  const handleConfirmCompletion = (collectionType: 'cabin' | 'reception_desk') => {
    const targetPatient = activeConsultPatient || lobbyQueue[0];
    if (!targetPatient) return;

    const now = new Date();
    const stampedDateTime = formatDayDateTime(now);
    const orderedTestNames = INDIAN_LAB_TESTS.filter((t) => selectedCabinLabIds.includes(t.id)).map((t) => t.name);

    // Create lab orders if doctor selected any investigations inside cabin
    let updatedLabOrders = labOrders;
    if (selectedCabinLabIds.length > 0) {
      const newOrders: LabOrder[] = INDIAN_LAB_TESTS.filter((t) => selectedCabinLabIds.includes(t.id)).map((t) => ({
        id: `ord-${Date.now()}-${t.id}`,
        patientName: targetPatient.name,
        patientMrn: targetPatient.mrn,
        testName: t.name,
        priceInr: t.priceInr,
        status: 'ordered',
        resultSummary: 'Ordered from Doctor Cabin • Pending sample collection',
        orderedAt: stampedDateTime
      }));
      updatedLabOrders = [...newOrders, ...labOrders];
      setLabOrders(updatedLabOrders);
    }

    const fakeTokenId = 'IND-RX-' + Math.floor(10000000 + Math.random() * 90000000);
    const newRecord: CompletedConsultation = {
      id: `consult-${Date.now()}`,
      token: targetPatient.token,
      name: targetPatient.name,
      mrn: targetPatient.mrn,
      age: targetPatient.age,
      gender: targetPatient.gender,
      phone: targetPatient.phone,
      diagnosis: rxDiagnosis,
      icd10: rxIcd10,
      medications: rxMeds,
      advice: rxAdvice,
      feeAmount: cabinFeeAmount,
      feeStatus: collectionType === 'cabin' ? 'paid_in_cabin' : 'pending_at_desk',
      paymentMethod: collectionType === 'cabin' ? cabinPaymentMethod : undefined,
      completedAt: stampedDateTime,
      completedAtIso: now.toISOString(),
      dispenseTokenId: fakeTokenId,
      vitals: { ...patientVitals },
      consultDurationSec: consultElapsedSec || 180,
      orderedLabs: orderedTestNames,
      branch: activeBranch
    };

    // 1. ADD to Consultation History
    const updatedHistory = [newRecord, ...consultHistory];

    // 2. REMOVE from Active Reception Lobby Queue (Requirement 5!)
    const updatedQueue = lobbyQueue.filter(q => q.id !== targetPatient.id);

    setConsultHistory(updatedHistory);
    setLobbyQueue(updatedQueue);
    syncClinicState({ queue: updatedQueue, history: updatedHistory, labOrders: updatedLabOrders });

    // Reset active patient and close modal
    setActiveConsultPatient(null);
    setConsultElapsedSec(0);
    setSelectedCabinLabIds([]);
    setShowFeeRoutingModal(false);

    // Show Printable Rx Modal
    setActivePrintRecord(newRecord);
    setShowPrintModal(true);
  };

  // Receptionist collects pending fee at front desk
  const handleCollectAtDesk = (recordId: string, method: string) => {
    const updatedHistory = consultHistory.map(rec => {
      if (rec.id === recordId) {
        return {
          ...rec,
          feeStatus: 'paid_at_desk' as const,
          paymentMethod: method
        };
      }
      return rec;
    });
    setConsultHistory(updatedHistory);
    broadcastSync(lobbyQueue, updatedHistory);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900">
      {/* Top Application Bar */}
      <header className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-6 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm shrink-0">
              <img src="/superclinic-mark.png" alt="SuperClinic Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-bold text-sm sm:text-base tracking-tight text-white break-words">{tenantInfo.name}</h1>
                <span className="text-[10px] px-2 py-0.5 rounded bg-teal-900 text-teal-300 border border-teal-700 font-mono">
                  HOSPITAL HIS (₹ INR)
                </span>
              </div>
              <p className="text-xs text-slate-400 break-words">
                {tenantInfo.role === 'doctor' 
                  ? `👨‍⚕️ ${tenantInfo.doctorName} • Doctor Cabin (OPD)` 
                  : tenantInfo.role === 'clinic_admin'
                  ? `⚙️ ${tenantInfo.doctorName} • Clinic Admin Portal`
                  : `📋 ${tenantInfo.doctorName} • Front Desk Reception`}
              </p>
            </div>
          </div>
        </div>

        {/* Right Status & Hospital Switcher */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0 xl:justify-end">
          {/* Live Day, Date & Time Badge (time ticks exempted from auto-retranslation to prevent flicker) */}
          <div className="hidden lg:flex items-center gap-2 bg-slate-800/90 px-3 py-1.5 rounded-xl border border-slate-700 text-[11px] font-mono">
            <Clock className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span className="text-slate-200">{formatLiveClock(liveNow).dayDate}</span>
            <span className="text-teal-300 font-bold notranslate" translate="no">{formatLiveClock(liveNow).timeStr}</span>
          </div>
          {/* Multi-Location Branch Switcher — Only renders branches explicitly added by the clinic */}
          {branches.length > 0 && !showAddBranch && (
            <div className="flex items-center gap-1">
              <select
                value={activeBranch}
                onChange={(e) => {
                  const val = e.target.value;
                  setActiveBranch(val);
                  syncClinicState({ activeBranch: val });
                }}
                aria-label="Select Clinic Branch"
                className="bg-slate-800 text-teal-300 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-none max-w-[200px] notranslate"
                translate="no"
              >
                {branches.map((branch) => (
                  <option key={branch} value={branch}>{branch}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowAddBranch(true)}
                title="Add another clinic branch"
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 transition"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {branches.length === 0 && !showAddBranch && tenantInfo.role !== 'receptionist' && (
            <button
              type="button"
              onClick={() => setShowAddBranch(true)}
              className="flex items-center gap-1 text-xs text-teal-300 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl border border-slate-700 transition"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add Branch</span>
            </button>
          )}

          {showAddBranch && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = newBranchName.trim();
                if (!trimmed) return;
                const nextBranches = branches.includes(trimmed) ? branches : [...branches, trimmed];
                setBranches(nextBranches);
                setActiveBranch(trimmed);
                setNewBranchName('');
                setShowAddBranch(false);
                syncClinicState({ branches: nextBranches, activeBranch: trimmed });
              }}
              className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-teal-600/60"
            >
              <input
                type="text"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                placeholder="Enter branch name..."
                autoFocus
                className="bg-slate-900 text-white text-xs px-2.5 py-1 rounded-lg border border-slate-700 focus:outline-none w-36 sm:w-44"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-teal-500 text-slate-950 text-xs font-bold hover:bg-teal-400 transition"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddBranch(false);
                  setNewBranchName('');
                }}
                className="px-2 py-1 rounded-lg text-slate-400 hover:text-white text-xs"
              >
                Cancel
              </button>
            </form>
          )}

          {/* Quick Role Switcher Toggle (hidden when signed in as a staff receptionist) */}
          {accountRole !== 'receptionist' && (
            <div className="flex flex-wrap items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs gap-1">
              <button
                type="button"
                onClick={() => handleSwitchRole('doctor')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1 ${
                  tenantInfo.role === 'doctor'
                    ? 'bg-teal-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>👨‍⚕️ Doctor</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchRole('receptionist')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1 ${
                  tenantInfo.role === 'receptionist'
                    ? 'bg-teal-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>📋 Reception</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchRole('clinic_admin')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1 ${
                  tenantInfo.role === 'clinic_admin'
                    ? 'bg-teal-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>⚙️ Admin</span>
              </button>
            </div>
          )}

          <div className="hidden xl:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">Lobby: <strong className="text-white">{lobbyQueue.length} Waiting</strong></span>
          </div>

          <LanguageSwitcher variant="dark" compact menuAlign="left-on-mobile" />

          {accountRole !== 'receptionist' && (
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-1.5 text-xs text-teal-300 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-xl border border-slate-700 transition"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Switch Hospital</span>
            </button>
          )}

          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col md:flex-row min-w-0">
        {/* Left Navigation Sidebar */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-3 md:p-4 grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-col gap-1.5 shrink-0">
          <div className="pb-2.5 mb-1 col-span-2 sm:col-span-3 md:col-span-1 border-b border-slate-100 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {tenantInfo.role === 'doctor' ? '👨‍⚕️ Doctor Portal' : '📋 Reception Portal'}
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
              tenantInfo.role === 'doctor' ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'
            }`}>
              {tenantInfo.role}
            </span>
          </div>

          <button
            onClick={() => setActiveTab('queue')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'queue' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4 text-teal-600" />
            <span>Reception Lobby Queue</span>
            <span className="ml-auto text-[10px] bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-mono font-bold">
              {lobbyQueue.length}
            </span>
          </button>

          {/* DOCTOR CABIN & PRESCRIPTIONS - ONLY VISIBLE TO DOCTORS */}
          {tenantInfo.role === 'doctor' && (
            <button
              onClick={() => setActiveTab('prescribe')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'prescribe' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 text-teal-600" />
              <span>Doctor Cabin & Prescriptions</span>
              {lobbyQueue.length > 0 && (
                <span className="ml-auto text-[10px] bg-amber-500 text-white px-2 py-0.5 rounded-full font-bold">
                  Next: #{lobbyQueue[0].token}
                </span>
              )}
            </button>
          )}

          <button
            onClick={() => setActiveTab('history')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'history' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <History className="w-4 h-4 text-teal-600" />
            <span>Consultation History</span>
            <span className="ml-auto text-[10px] bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full font-mono">
              {consultHistory.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'billing' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Receipt className="w-4 h-4 text-teal-600" />
            <span>Reception Fee Collection</span>
            {consultHistory.filter(c => c.feeStatus === 'pending_at_desk').length > 0 && (
              <span className="ml-auto text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded-full font-bold animate-pulse">
                {consultHistory.filter(c => c.feeStatus === 'pending_at_desk').length} Due
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('emr')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === 'emr' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4 text-teal-600" />
            <span>Patient EMR Records</span>
          </button>

          {/* DOCTOR & ADMIN ONLY MODULES (Hidden from Receptionist) */}
          {tenantInfo.role !== 'receptionist' && (
            <>
              <button
                onClick={() => setActiveTab('lab')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'lab' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FlaskConical className="w-4 h-4 text-blue-600" />
                <span>Lab Catalog &amp; Reports</span>
                <span className="ml-auto text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-mono">
                  {labOrders.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('referrals')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'referrals' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Users className="w-4 h-4 text-purple-600" />
                <span>Referrals &amp; Commission</span>
              </button>

              <button
                onClick={() => setActiveTab('hr')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'hr' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Wallet className="w-4 h-4 text-amber-600" />
                <span>HR Attendance &amp; Cashbook</span>
              </button>

              <button
                onClick={() => setActiveTab('broadcast')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'broadcast' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp Broadcasts</span>
              </button>

              <button
                onClick={() => setActiveTab('reports')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'reports' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-teal-600" />
                <span>Analytics &amp; Tally Export</span>
              </button>

              <button
                onClick={() => setActiveTab('staff')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === 'staff' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <UserPlus className="w-4 h-4 text-teal-600" />
                <span>Staff &amp; Logins (Gmail)</span>
              </button>
            </>
          )}
        </aside>

        {/* Center Content Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-y-auto">
          
          {/* TAB 1: RECEPTION LOBBY QUEUE & SMART APPOINTMENTS */}
          {activeTab === 'queue' && (
            <div className="space-y-6 max-w-5xl">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Reception Lobby &amp; Smart Appointments</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeBranch ? (
                      <>Branch: <strong>{activeBranch}</strong> • </>
                    ) : null}
                    Time-slot scheduling, vertical calendar view, &amp; instant doctor sync.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setQueueViewMode('queue')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition ${
                        queueViewMode === 'queue' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Queue Board
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueueViewMode('schedule')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition ${
                        queueViewMode === 'schedule' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      Vertical Schedule
                    </button>
                  </div>

                  <button
                    onClick={() => setShowBookModal(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition"
                  >
                    <Calendar className="w-4 h-4 text-teal-400" />
                    <span>Book Slot</span>
                  </button>

                  <button
                    onClick={handleAddWalkIn}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white font-semibold text-xs hover:bg-teal-700 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Register Patient</span>
                  </button>
                </div>
              </div>

              {bookingSuccessBanner && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>{bookingSuccessBanner}</span>
                  </span>
                  <button onClick={() => setBookingSuccessBanner(null)} className="text-emerald-700 font-bold hover:underline">
                    Dismiss
                  </button>
                </div>
              )}

              {queueViewMode === 'schedule' ? (
                /* Vertical Daily Time-Slot Schedule View */
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="font-bold text-xs uppercase tracking-wider text-slate-600">
                      Vertical OPD Time-Slot Schedule ({activeBranch || tenantInfo.name})
                    </span>
                    <span className="text-xs text-slate-500">15-min Slot Cadence</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {APPOINTMENT_TIME_SLOTS.map((slot) => {
                      const slotPatient = lobbyQueue.find((q) => q.timeSlot === slot);
                      return (
                        <div key={slot} className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-50">
                          <div className="flex items-center gap-4">
                            <span className="w-24 text-xs font-mono font-bold text-teal-800 bg-teal-50 px-2.5 py-1.5 rounded-lg border border-teal-200 text-center">
                              {slot}
                            </span>
                            {slotPatient ? (
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm text-slate-900">{slotPatient.name}</span>
                                  <span className="text-[10px] font-mono bg-slate-100 px-2 py-0.5 rounded">Token #{slotPatient.token}</span>
                                  {slotPatient.whatsappConfirmed && (
                                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                      WhatsApp Confirmed
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500">{slotPatient.reason} • {slotPatient.phone}</p>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Available Slot</span>
                            )}
                          </div>
                          {!slotPatient ? (
                            <button
                              type="button"
                              onClick={() => {
                                setApptTimeSlot(slot);
                                setShowBookModal(true);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
                            >
                              + Book {slot}
                            </button>
                          ) : tenantInfo.role === 'doctor' ? (
                            <button
                              type="button"
                              onClick={() => handleStartConsult(slotPatient)}
                              className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition"
                            >
                              Consult
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
              /* Queue List Table */
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-xs uppercase tracking-wider text-slate-600">Active Waiting Patients ({lobbyQueue.length})</span>
                  <span className="text-xs text-slate-500">Emergency Patients Prioritized</span>
                </div>

                <div className="divide-y divide-slate-100">
                  {lobbyQueue.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 text-xs">
                      No patients currently waiting in the lobby. All consultations completed!
                    </div>
                  ) : (
                    lobbyQueue.map((item, idx) => (
                      <div 
                        key={item.id} 
                        className={`p-4 flex flex-wrap items-center justify-between gap-4 transition ${
                          item.is_emergency ? 'bg-rose-50/80 border-l-4 border-rose-500' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold shrink-0 ${
                            item.is_emergency ? 'bg-rose-600 text-white shadow-md' : 'bg-slate-100 text-slate-800'
                          }`}>
                            <span className="text-[10px] uppercase font-mono">TOKEN</span>
                            <span className="text-base font-black">#{item.token}</span>
                          </div>

                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-bold text-sm text-slate-900">{item.name}</h4>
                              <span className="text-xs text-slate-500">({item.age}y / {item.gender})</span>
                              <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded">{item.mrn}</span>
                              {item.timeSlot && (
                                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                                  Slot: {item.timeSlot}
                                </span>
                              )}
                              {item.whatsappConfirmed && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                  WA Sent
                                </span>
                              )}
                              {item.is_emergency && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-200 text-rose-800 text-[10px] font-bold flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3 text-rose-700" />
                                  EMERGENCY
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              Complaints: <strong>{item.reason}</strong> • Phone: {item.phone}
                              {item.checkedInAt && <span className="text-slate-400"> • Registered: {item.checkedInAt}</span>}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {!item.is_emergency && (
                            <button
                              onClick={() => handleEmergencyBump(idx)}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition"
                            >
                              Emergency Bump
                            </button>
                          )}
                          {tenantInfo.role === 'doctor' ? (
                            <button
                              onClick={() => handleStartConsult(item)}
                              className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 transition flex items-center gap-1"
                            >
                              <span>Consult in Cabin</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                              <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                              <span>Waiting for Doctor</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              )}
            </div>
          )}

          {/* TAB 2: DOCTOR CABIN & PRESCRIPTION WRITER */}
          {activeTab === 'prescribe' && (
            tenantInfo.role !== 'doctor' ? (
              <div className="bg-white p-8 rounded-2xl border border-amber-200 shadow-sm text-center max-w-xl mx-auto space-y-4 my-8">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto font-bold text-2xl">
                  🔒
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">Restricted to Doctors Only</h3>
                <p className="text-xs text-slate-600">
                  Doctor Cabin & Prescriptions is restricted to the Doctor role. Receptionists manage the lobby queue, register walk-in patients, and collect pending OPD fees.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={() => setActiveTab('queue')}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition"
                  >
                    Back to Reception Lobby
                  </button>
                  <button
                    onClick={() => handleSwitchRole('doctor')}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition"
                  >
                    Switch to Doctor View
                  </button>
                </div>
              </div>
            ) : (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Doctor Cabin Workstation</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    1-Click Consult Timer + Vitals + ICD-10 Prescriptions + Lab Investigations + Dual Fee Routing.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {/* 1-Click Consultation Timer */}
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${
                      timerRunning
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-slate-900 border-slate-900 text-white'
                    }`}
                  >
                    <Timer className="w-4 h-4" />
                    <span className="font-mono">
                      {String(Math.floor(consultElapsedSec / 60)).padStart(2, '0')}:{String(consultElapsedSec % 60).padStart(2, '0')}
                    </span>
                    <span>{timerRunning ? 'Pause Timer' : 'Start Consult Timer'}</span>
                  </button>

                  <div className="bg-teal-50 px-4 py-2 rounded-xl border border-teal-200 text-right">
                    <span className="text-xs font-bold text-teal-800">
                      Patient: {activeConsultPatient ? activeConsultPatient.name : (lobbyQueue[0]?.name || 'No Active Patient')}
                    </span>
                    <p className="text-[11px] text-teal-600">
                      {activeConsultPatient ? `${activeConsultPatient.mrn} • Token #${activeConsultPatient.token}` : (lobbyQueue[0] ? `${lobbyQueue[0].mrn} • Token #${lobbyQueue[0].token}` : 'Register a patient in Lobby first')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Patient Vitals Check Bar */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-teal-600" />
                  <span>Live Patient Vitals Snapshot</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">BP (mmHg)</label>
                    <input
                      type="text"
                      value={patientVitals.bp}
                      onChange={(e) => setPatientVitals({ ...patientVitals, bp: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pulse (bpm)</label>
                    <input
                      type="text"
                      value={patientVitals.pulse}
                      onChange={(e) => setPatientVitals({ ...patientVitals, pulse: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Temp (°F)</label>
                    <input
                      type="text"
                      value={patientVitals.tempF}
                      onChange={(e) => setPatientVitals({ ...patientVitals, tempF: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">SpO2 (%)</label>
                    <input
                      type="text"
                      value={patientVitals.spo2}
                      onChange={(e) => setPatientVitals({ ...patientVitals, spo2: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Weight (kg)</label>
                    <input
                      type="text"
                      value={patientVitals.weightKg}
                      onChange={(e) => setPatientVitals({ ...patientVitals, weightKg: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Consultation Editor */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-5 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Diagnosis</label>
                    <input
                      type="text"
                      value={rxDiagnosis}
                      onChange={(e) => setRxDiagnosis(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ICD-10 Diagnostic Code</label>
                    <select
                      value={rxIcd10}
                      onChange={(e) => setRxIcd10(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 bg-white font-medium"
                    >
                      <option value="J06.9">J06.9 - Acute upper respiratory infection</option>
                      <option value="E11.9">E11.9 - Type 2 diabetes mellitus</option>
                      <option value="I10">I10 - Essential (primary) hypertension</option>
                      <option value="K29.7">K29.7 - Gastritis & Acidity</option>
                      <option value="M54.5">M54.5 - Low back pain</option>
                    </select>
                  </div>
                </div>

                {/* Prescribed Medications */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-700">Prescribed Indian Medicines</label>
                    <button
                      type="button"
                      onClick={() => setRxMeds([...rxMeds, { name: '', dosage: '', frequency: '1-0-1', duration: '5 days', instructions: 'After food' }])}
                      className="text-xs text-teal-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Medicine
                    </button>
                  </div>

                  <div className="space-y-2">
                    {rxMeds.map((med, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <input
                          type="text"
                          value={med.name}
                          onChange={(e) => {
                            const updated = [...rxMeds];
                            updated[idx].name = e.target.value;
                            setRxMeds(updated);
                          }}
                          placeholder="Medicine name (e.g. Dolo 650)"
                          className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                        />
                        <input
                          type="text"
                          value={med.frequency}
                          onChange={(e) => {
                            const updated = [...rxMeds];
                            updated[idx].frequency = e.target.value;
                            setRxMeds(updated);
                          }}
                          placeholder="Frequency (1-0-1)"
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="text"
                          value={med.duration}
                          onChange={(e) => {
                            const updated = [...rxMeds];
                            updated[idx].duration = e.target.value;
                            setRxMeds(updated);
                          }}
                          placeholder="Duration (5 days)"
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="text"
                          value={med.instructions}
                          onChange={(e) => {
                            const updated = [...rxMeds];
                            updated[idx].instructions = e.target.value;
                            setRxMeds(updated);
                          }}
                          placeholder="Instructions"
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Diagnostic Lab Investigations */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Order Diagnostic Lab Tests (Optional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {INDIAN_LAB_TESTS.slice(0, 6).map((test) => {
                      const active = selectedCabinLabIds.includes(test.id);
                      return (
                        <button
                          key={test.id}
                          type="button"
                          onClick={() =>
                            setSelectedCabinLabIds((prev) =>
                              prev.includes(test.id) ? prev.filter((id) => id !== test.id) : [...prev, test.id]
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {test.name} (₹{test.priceInr})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Advice */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Doctor Advice / Dietary Instructions</label>
                  <textarea
                    rows={2}
                    value={rxAdvice}
                    onChange={(e) => setRxAdvice(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600"
                  />
                </div>

                {/* Requirement 6: Doctor Finish Consult & Choose Fee Collection Action */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleInitiateCompletion}
                    className="flex-1 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs transition shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Complete Consultation & Select Fee Option</span>
                  </button>
                </div>
              </div>
            </div>
            )
          )}

          {/* TAB 3: CONSULTATION HISTORY (Requirement 5) */}
          {activeTab === 'history' && (
            <div className="space-y-6 max-w-5xl">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Consultation History & Past OPD Records</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Patients are automatically stored here once consultation is completed.
                  </p>
                </div>
                <span className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-xl border border-teal-200">
                  {consultHistory.length} Total Consultations
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="divide-y divide-slate-100">
                  {consultHistory.length === 0 ? (
                    <div className="p-10 text-center text-xs text-slate-400">
                      No consultations completed yet. Completed doctor consultations appear here with full Date, Day &amp; Time records.
                    </div>
                  ) : consultHistory.map((rec) => (
                    <div key={rec.id} className="p-5 hover:bg-slate-50 transition space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 font-black text-sm flex items-center justify-center">
                            #{rec.token}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-extrabold text-sm text-slate-900">{rec.name}</h4>
                              <span className="text-xs text-slate-500">({rec.age}y / {rec.gender})</span>
                              <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded font-bold">{rec.mrn}</span>
                            </div>
                            <p className="text-xs text-slate-500">Completed: {rec.completedAt} • Phone: {rec.phone}</p>
                          </div>
                        </div>

                        {/* Fee Status Badge */}
                        <div className="flex items-center gap-2">
                          {rec.feeStatus === 'paid_in_cabin' && (
                            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1 border border-emerald-200">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Paid in Cabin: ₹{rec.feeAmount} ({rec.paymentMethod})</span>
                            </span>
                          )}
                          {rec.feeStatus === 'paid_at_desk' && (
                            <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold flex items-center gap-1 border border-teal-200">
                              <CheckCircle className="w-3.5 h-3.5 text-teal-600" />
                              <span>Paid at Reception: ₹{rec.feeAmount} ({rec.paymentMethod})</span>
                            </span>
                          )}
                          {rec.feeStatus === 'pending_at_desk' && (
                            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold flex items-center gap-1 border border-amber-200">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Pending at Reception Desk: ₹{rec.feeAmount}</span>
                            </span>
                          )}

                          <button
                            onClick={() => handleShareWhatsAppRx(rec)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 hover:bg-emerald-700 transition"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>WhatsApp Rx</span>
                          </button>

                          <button
                            onClick={() => {
                              setActivePrintRecord(rec);
                              setShowPrintModal(true);
                            }}
                            className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1 hover:bg-slate-800 transition"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Print / PDF</span>
                          </button>
                        </div>
                      </div>

                      {/* Clinical Summary */}
                      <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
                        <p><strong className="text-slate-700">Diagnosis:</strong> {rec.diagnosis} (ICD-10: {rec.icd10})</p>
                        <p><strong className="text-slate-700">Medicines Prescribed:</strong> {rec.medications.map(m => `${m.name} (${m.frequency} x ${m.duration})`).join(', ')}</p>
                        <p><strong className="text-slate-700">Advice:</strong> {rec.advice}</p>
                        <p className="text-[10px] text-teal-700 font-mono mt-1">Dispense QR Token: <strong>{rec.dispenseTokenId}</strong></p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RECEPTION FEE COLLECTION QUEUE (Requirement 6) */}
          {activeTab === 'billing' && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Reception Desk Fee Collection</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Patients sent from doctor cabin for payment collection at the front desk.
                  </p>
                </div>
              </div>

              {/* Pending Bills from Doctor Cabin */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Awaiting Payment Collection ({consultHistory.filter(c => c.feeStatus === 'pending_at_desk').length})
                </h3>

                {consultHistory.filter(c => c.feeStatus === 'pending_at_desk').length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                    ✅ No pending bills at the reception desk! All fees have been collected.
                  </div>
                ) : (
                  consultHistory.filter(c => c.feeStatus === 'pending_at_desk').map((rec) => (
                    <div key={rec.id} className="bg-white p-5 rounded-2xl border-2 border-amber-300 shadow-sm flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">PAYMENT DUE</span>
                          <h4 className="font-extrabold text-base text-slate-900">{rec.name}</h4>
                          <span className="text-xs text-slate-500">({rec.mrn})</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          Referred from Doctor Cabin • Consultation Fee Due: <strong className="text-emerald-700 text-sm">₹{rec.feeAmount}</strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCollectAtDesk(rec.id, 'UPI')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center gap-1.5"
                        >
                          <span>Collect via UPI QR (₹{rec.feeAmount})</span>
                        </button>
                        <button
                          onClick={() => handleCollectAtDesk(rec.id, 'Cash')}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                        >
                          <span>Collect Cash (₹{rec.feeAmount})</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PATIENT EMR */}
          {activeTab === 'emr' && (
            <div className="space-y-6 max-w-5xl">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Patient EMR &amp; Diagnostic Lab Directory</h2>
                  <p className="text-xs text-slate-500 mt-1">Live from Supabase `patients` table (Row-Level Security isolated).</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={emrSearch}
                      onChange={(e) => setEmrSearch(e.target.value)}
                      placeholder="Search name, MRN, phone..."
                      className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-600 w-56 sm:w-64"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Register New Patient</span>
                  </button>
                </div>
              </div>

              {/* Patient Cards */}
              {patients.length === 0 ? (
                <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-700">No patients registered in {tenantInfo.name} yet.</p>
                  <p className="text-xs text-slate-500">
                    New hospital workspaces start clean with zero preloaded patients. Register a patient to add them to EMR &amp; Lobby Queue.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(true)}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Register First Patient</span>
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {patients
                  .filter(
                    (p) =>
                      !emrSearch ||
                      p.name.toLowerCase().includes(emrSearch.toLowerCase()) ||
                      p.mrn.toLowerCase().includes(emrSearch.toLowerCase()) ||
                      p.phone.includes(emrSearch)
                  )
                  .map((p) => {
                    const patientLabReports = labOrders.filter(
                      (l) => l.patientMrn === p.mrn || l.patientName === p.name
                    );
                    return (
                  <div key={p.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded font-bold">
                          {p.mrn}
                        </span>
                        <h3 className="font-extrabold text-base text-slate-900 mt-1">{p.name}</h3>
                        <p className="text-xs text-slate-500">DOB: {p.dob} • {p.gender} • Blood Group: <strong className="text-rose-600">{p.blood_group}</strong></p>
                      </div>
                      {tenantInfo.role === 'doctor' ? (
                        <button
                          onClick={() => {
                            setActiveConsultPatient({
                              id: p.id,
                              token: lobbyQueue.length + 1,
                              name: p.name,
                              age: 35,
                              gender: p.gender,
                              mrn: p.mrn,
                              phone: p.phone,
                              reason: 'EMR Scheduled Consult',
                              is_emergency: false,
                              status: 'waiting'
                            });
                            setActiveTab('prescribe');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 font-bold text-xs hover:bg-teal-100 transition"
                        >
                          Start Consult
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            const nextToken = lobbyQueue.length + consultHistory.length + 1;
                            const newEntry: QueueItem = {
                              id: `emr-q-${Date.now()}`,
                              token: nextToken,
                              name: p.name,
                              age: 35,
                              gender: p.gender,
                              mrn: p.mrn,
                              phone: p.phone,
                              reason: 'EMR Patient Visit',
                              is_emergency: false,
                              status: 'waiting',
                              branch: activeBranch
                            };
                            const updatedQueue = [...lobbyQueue, newEntry];
                            setLobbyQueue(updatedQueue);
                            broadcastSync(updatedQueue, consultHistory);
                            setActiveTab('queue');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 font-bold text-xs hover:bg-teal-100 transition flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Lobby Queue</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400">Height / Weight:</span>
                        <p className="font-semibold text-slate-800">{p.height_cm} cm / {p.weight_kg} kg</p>
                      </div>
                      <div>
                        <span className="text-slate-400">Phone:</span>
                        <p className="font-semibold text-slate-800">{p.phone}</p>
                      </div>
                    </div>

                    {patientLabReports.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] space-y-1">
                        <span className="font-bold text-blue-700 uppercase">Diagnostic Reports ({patientLabReports.length}):</span>
                        {patientLabReports.map((lr) => (
                          <p key={lr.id} className="text-slate-600">
                            • <strong>{lr.testName}</strong>: {lr.resultSummary}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                    );
                  })}
              </div>
              )}
            </div>
          )}

          {/* TAB 6: LAB CATALOG & DIAGNOSTIC REPORTS */}
          {activeTab === 'lab' && tenantInfo.role !== 'receptionist' && (
            <LabManagementPanel
              tenantId={tenantInfo.tenantId}
              labTests={INDIAN_LAB_TESTS}
              labOrders={labOrders}
              onAddLabOrder={(order) => {
                const updated = [order, ...labOrders];
                setLabOrders(updated);
                syncClinicState({ labOrders: updated });
              }}
              onUpdateOrderStatus={(id, status, resultSummary) => {
                const updated = labOrders.map((o) => (o.id === id ? { ...o, status, resultSummary } : o));
                setLabOrders(updated);
                syncClinicState({ labOrders: updated });
              }}
              lobbyQueue={lobbyQueue}
              patients={patients}
            />
          )}

          {/* TAB 7: DOCTOR REFERRALS & COMMISSION LEDGER */}
          {activeTab === 'referrals' && tenantInfo.role !== 'receptionist' && (
            <ReferralsLedgerPanel
              tenantId={tenantInfo.tenantId}
              referrals={referrals}
              onAddReferral={(r) => {
                const updated = [r, ...referrals];
                setReferrals(updated);
                syncClinicState({ referrals: updated });
              }}
              onSettleReferral={(id) => {
                const updated = referrals.map((r) => (r.id === id ? { ...r, payoutStatus: 'paid' as const } : r));
                setReferrals(updated);
                syncClinicState({ referrals: updated });
              }}
            />
          )}

          {/* TAB 8: HR ATTENDANCE, SHIFTS & SALARY CASHBOOK */}
          {activeTab === 'hr' && tenantInfo.role !== 'receptionist' && (
            <HRAttendanceCashbookPanel
              tenantId={tenantInfo.tenantId}
              staffList={staffList}
              onUpdateAttendance={(id, status) => {
                const updated = staffList.map((s) => (s.id === id ? { ...s, status } : s));
                setStaffList(updated);
                syncClinicState({ staffList: updated });
              }}
              cashbook={cashbook}
              onAddCashbookEntry={(entry) => {
                const updated = [entry, ...cashbook];
                setCashbook(updated);
                syncClinicState({ cashbook: updated });
              }}
            />
          )}

          {/* TAB 9: WHATSAPP BROADCAST */}
          {activeTab === 'broadcast' && tenantInfo.role !== 'receptionist' && (
            <WhatsAppBroadcastPanel
              tenantId={tenantInfo.tenantId}
              lobbyQueue={lobbyQueue}
              patients={patients}
              broadcastLogs={broadcastLogs}
              onAddLog={(log) => {
                const updated = [log, ...broadcastLogs];
                setBroadcastLogs(updated);
                syncClinicState({ broadcastLogs: updated });
              }}
            />
          )}

          {/* TAB 10: REPORTS & TALLY ERP EXPORT */}
          {activeTab === 'reports' && tenantInfo.role !== 'receptionist' && (
            <FinancialReportsTallyPanel
              tenantName={tenantInfo.name}
              activeBranch={activeBranch || tenantInfo.name}
              consultHistory={consultHistory}
              labOrders={labOrders}
              referrals={referrals}
              cashbook={cashbook}
            />
          )}

          {/* TAB 11: BUYER / DOCTOR STAFF ACCESS CONTROL */}
          {activeTab === 'staff' && (tenantInfo.role === 'doctor' || tenantInfo.role === 'clinic_admin') && (
            <StaffAccessPanel
              tenantId={tenantInfo.tenantId}
              tenantName={tenantInfo.name}
              tenantType="clinic"
              onStaffAdded={({ name, roleTitle }) => {
                const exists = staffList.some(
                  (s) => s.name.toLowerCase() === name.toLowerCase()
                );
                if (!exists) {
                  const newRow: StaffAttendanceRow = {
                    id: `st-${Date.now()}`,
                    name,
                    roleTitle,
                    shift: 'Full Day',
                    status: 'present',
                    monthlySalary: 0
                  };
                  const updated = [...staffList, newRow];
                  setStaffList(updated);
                  syncClinicState({ staffList: updated });
                }
              }}
            />
          )}

        </main>
      </div>

      {/* BOOK TIME-SLOT APPOINTMENT MODAL */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full uppercase">
                Smart Time-Slot Booking
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-1">Book OPD Appointment</h3>
              <p className="text-xs text-slate-500">{activeBranch ? `Branch: ${activeBranch}` : tenantInfo.name}</p>
            </div>

            <form onSubmit={handleBookAppointment} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Patient Full Name</label>
                <input
                  type="text"
                  required
                  value={apptPatientName}
                  onChange={(e) => setApptPatientName(e.target.value)}
                  placeholder="e.g. Rohan Mehta"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">WhatsApp / Phone</label>
                  <input
                    type="tel"
                    required
                    value={apptPhone}
                    onChange={(e) => setApptPhone(e.target.value)}
                    placeholder="+91-7016120398"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Time Slot</label>
                  <select
                    value={apptTimeSlot}
                    onChange={(e) => setApptTimeSlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {APPOINTMENT_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Chief Complaint / Reason</label>
                <input
                  type="text"
                  value={apptReason}
                  onChange={(e) => setApptReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={apptSendWhatsapp}
                  onChange={(e) => setApptSendWhatsapp(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Send Instant WhatsApp Booking Confirmation</span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REQUIREMENT 6: DOCTOR FEE COLLECTION ROUTING DIALOG */}
      {showFeeRoutingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full uppercase">
                Consultation Finished
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                Choose Fee Collection Option
              </h3>
              <p className="text-xs text-slate-500">
                Patient: <strong>{activeConsultPatient?.name || lobbyQueue[0]?.name}</strong>
              </p>
            </div>

            <div className="space-y-3">
              {/* Option A: Collect in Doctor Cabin */}
              <div className="p-4 rounded-2xl border-2 border-teal-200 bg-teal-50/50 hover:border-teal-500 transition space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-teal-900 flex items-center gap-1.5">
                    <span>Option A: Collect Fee in Doctor Cabin</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-teal-700">₹</span>
                    <input
                      type="number"
                      value={cabinFeeAmount}
                      onChange={(e) => setCabinFeeAmount(Number(e.target.value) || 0)}
                      className="w-20 px-2 py-0.5 text-xs font-black text-teal-900 border border-teal-300 rounded bg-white text-right"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCabinPaymentMethod('UPI')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition ${
                      cabinPaymentMethod === 'UPI' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    UPI QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setCabinPaymentMethod('Cash')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition ${
                      cabinPaymentMethod === 'Cash' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setCabinPaymentMethod('Card')}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition ${
                      cabinPaymentMethod === 'Card' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    Card
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleConfirmCompletion('cabin')}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs transition"
                >
                  Collect ₹{cabinFeeAmount} in Cabin & Finish
                </button>
              </div>

              {/* Option B: Send to Reception / Admin Desk */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:border-slate-300 transition space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">Option B: Send to Reception Desk</span>
                  <span className="text-xs font-black text-slate-700">₹{cabinFeeAmount} Due</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Routes patient to the Front Desk. Receptionist will collect ₹{cabinFeeAmount} and print invoice.
                </p>
                <button
                  type="button"
                  onClick={() => handleConfirmCompletion('reception_desk')}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs transition"
                >
                  Send to Reception Desk for Collection
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowFeeRoutingModal(false)}
              className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* PRINTABLE PRESCRIPTION MODAL */}
      {showPrintModal && activePrintRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            {/* Header with Hospital Branding */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl border border-slate-200 bg-white p-1 shrink-0 flex items-center justify-center">
                  <img src="/superclinic-mark.png" alt="SuperClinic Logo" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">{tenantInfo.name}</h3>
                  <p className="text-xs text-slate-500">
                    {activeBranch ? `${activeBranch} • ` : ''}Ahmedabad, Gujarat, India • Tel: +91-7016120398
                  </p>
                  <p className="text-xs text-teal-700 font-bold mt-0.5">{tenantInfo.doctorName} (MCI Reg # IND-2026-99)</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-3xl font-black text-teal-700">Rx</span>
                <p className="text-[10px] text-slate-400 font-mono">Date: {new Date().toLocaleDateString('en-IN')}</p>
              </div>
            </div>

            {/* Patient Info Bar */}
            <div className="my-4 py-2 px-3 bg-slate-100 rounded-xl text-xs flex justify-between font-medium">
              <span>Patient: <strong>{activePrintRecord.name}</strong></span>
              <span>Age/Sex: <strong>{activePrintRecord.age} / {activePrintRecord.gender}</strong></span>
              <span>MRN: <strong>{activePrintRecord.mrn}</strong></span>
              <span>Fee: <strong>₹{activePrintRecord.feeAmount} ({activePrintRecord.feeStatus})</strong></span>
            </div>

            {/* Prescribed Items */}
            <div className="my-6 overflow-x-auto">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Medication Schedule</h4>
              <table className="w-full min-w-[460px] text-xs text-left">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Medicine</th>
                    <th className="py-2">Frequency</th>
                    <th className="py-2">Duration</th>
                    <th className="py-2">Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activePrintRecord.medications.map((m, i) => (
                    <tr key={i}>
                      <td className="py-2 font-bold text-slate-900">{m.name}</td>
                      <td className="py-2">{m.frequency}</td>
                      <td className="py-2">{m.duration}</td>
                      <td className="py-2 text-slate-500">{m.instructions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Advice */}
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 text-xs text-teal-900 mb-6">
              <strong>Doctor Advice:</strong> {activePrintRecord.advice}
            </div>

            {/* The Standout QR Bridge Callout */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase font-mono text-teal-400 bg-teal-950 px-2 py-0.5 rounded border border-teal-800">
                  SECURE PHARMACY STORE QR TOKEN
                </span>
                <p className="text-xs text-slate-300 mt-1">
                  Present this QR or Token at any participating pharmacy store to dispense medicines.
                </p>
                <p className="text-[11px] font-mono text-slate-400 mt-1 break-all select-all">
                  Token: <strong>{activePrintRecord.dispenseTokenId}</strong>
                </p>
              </div>
              <div className="w-16 h-16 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center text-slate-950">
                <QrCode className="w-14 h-14" />
              </div>
            </div>

            <p className="mt-3 text-center text-[10px] text-slate-400">
              Powered by SuperClinic • Parent Company: MediTrack Software Solutions LLP
            </p>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => handleShareWhatsAppRx(activePrintRecord)}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>Share via WhatsApp</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REGISTER NEW PATIENT MODAL */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full uppercase">
                New Patient Registration
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-1">Register Patient in {tenantInfo.name}</h3>
              <p className="text-xs text-slate-500">Recorded Date &amp; Time: <strong>{formatDayDateTime(liveNow)}</strong></p>
            </div>

            <form onSubmit={handleRegisterPatient} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Patient Full Name</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Meera Shah"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    required
                    value={regAge}
                    onChange={(e) => setRegAge(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Gender</label>
                  <select
                    value={regGender}
                    onChange={(e) => setRegGender(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Blood Group</label>
                  <select
                    value={regBloodGroup}
                    onChange={(e) => setRegBloodGroup(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">Height (cm)</label>
                  <input
                    type="number"
                    value={regHeight}
                    onChange={(e) => setRegHeight(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    value={regWeight}
                    onChange={(e) => setRegWeight(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Chief Complaint / Reason</label>
                <input
                  type="text"
                  value={regReason}
                  onChange={(e) => setRegReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={regAddToQueue}
                  onChange={(e) => setRegAddToQueue(e.target.checked)}
                  className="rounded text-teal-600"
                />
                <span>Check in immediately to Reception Lobby Queue</span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                >
                  Save Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
