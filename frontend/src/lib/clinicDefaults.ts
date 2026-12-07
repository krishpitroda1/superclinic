export interface VitalsSnapshot {
  bp: string;
  pulse: string;
  tempF: string;
  spo2: string;
  weightKg: string;
}

export interface QueueItem {
  id: string;
  token: number;
  name: string;
  age: number;
  gender: string;
  mrn: string;
  phone: string;
  reason: string;
  is_emergency: boolean;
  status: 'waiting' | 'in_consultation' | 'completed';
  timeSlot?: string;
  appointmentDate?: string;
  checkedInAt?: string;
  branch?: string;
  whatsappConfirmed?: boolean;
}

export interface CompletedConsultation {
  id: string;
  token: number;
  name: string;
  mrn: string;
  age: number;
  gender: string;
  phone: string;
  diagnosis: string;
  icd10: string;
  medications: Array<{ name: string; dosage: string; frequency: string; duration: string; instructions?: string }>;
  advice: string;
  feeAmount: number;
  feeStatus: 'paid_in_cabin' | 'pending_at_desk' | 'paid_at_desk';
  paymentMethod?: string;
  completedAt: string;
  completedAtIso?: string;
  dispenseTokenId: string;
  vitals?: VitalsSnapshot;
  consultDurationSec?: number;
  orderedLabs?: string[];
  branch?: string;
}

export interface LabTestCatalogItem {
  id: string;
  code: string;
  name: string;
  category: string;
  sampleType: string;
  priceInr: number;
  turnaroundHours: number;
}

export interface LabOrder {
  id: string;
  patientName: string;
  patientMrn: string;
  testName: string;
  priceInr: number;
  status: 'ordered' | 'sample_collected' | 'report_ready';
  resultSummary: string;
  orderedAt: string;
}

export interface DoctorReferral {
  id: string;
  referringDoctor: string;
  clinicName: string;
  patientName: string;
  serviceType: string;
  billedAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  payoutStatus: 'pending' | 'paid';
  date: string;
}

export interface StaffAttendanceRow {
  id: string;
  name: string;
  roleTitle: string;
  shift: 'Morning (9 AM - 5 PM)' | 'Evening (2 PM - 10 PM)' | 'Full Day';
  status: 'present' | 'half_day' | 'leave';
  monthlySalary: number;
}

export interface SalaryCashbookEntry {
  id: string;
  staffName: string;
  entryType: 'monthly_salary' | 'advance' | 'bonus';
  amountInr: number;
  paymentMode: 'UPI' | 'Bank Transfer' | 'Cash';
  notes: string;
  date: string;
}

export interface BroadcastLogItem {
  id: string;
  campaignType: string;
  message: string;
  recipientCount: number;
  recipientNames: string[];
  sentAt: string;
  status: string;
}

export const CLINIC_BRANCHES = [
  'Ahmedabad Main (Navrangpura)',
  'SG Highway Branch',
  'Satellite Polyclinic'
];

export const APPOINTMENT_TIME_SLOTS = [
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM'
];

export const INDIAN_LAB_TESTS: LabTestCatalogItem[] = [
  { id: 'lab-1', code: 'CBC-01', name: 'Complete Blood Count (CBC)', category: 'Hematology', sampleType: 'EDTA Blood', priceInr: 350, turnaroundHours: 4 },
  { id: 'lab-2', code: 'HBA1C', name: 'HbA1c (Glycated Hemoglobin)', category: 'Diabetology', sampleType: 'Blood', priceInr: 450, turnaroundHours: 6 },
  { id: 'lab-3', code: 'LIPID', name: 'Lipid Profile (Complete)', category: 'Biochemistry', sampleType: 'Fasting Serum', priceInr: 600, turnaroundHours: 8 },
  { id: 'lab-4', code: 'THY-3', name: 'Thyroid Profile (T3, T4, TSH)', category: 'Endocrinology', sampleType: 'Serum', priceInr: 550, turnaroundHours: 12 },
  { id: 'lab-5', code: 'LFT-01', name: 'Liver Function Test (LFT)', category: 'Biochemistry', sampleType: 'Serum', priceInr: 700, turnaroundHours: 8 },
  { id: 'lab-6', code: 'KFT-01', name: 'Kidney Function Test (KFT)', category: 'Biochemistry', sampleType: 'Serum', priceInr: 650, turnaroundHours: 8 },
  { id: 'lab-7', code: 'URINE', name: 'Urine Routine & Microscopy', category: 'Pathology', sampleType: 'Urine', priceInr: 200, turnaroundHours: 3 },
  { id: 'lab-8', code: 'ECG-12', name: '12-Lead Digital ECG', category: 'Cardiology', sampleType: 'In-Clinic', priceInr: 300, turnaroundHours: 1 }
];

export const DEFAULT_LOBBY_QUEUE: QueueItem[] = [
  {
    id: 'q-1',
    token: 1,
    name: 'Priya Sharma',
    age: 34,
    gender: 'F',
    mrn: 'MRN-2026-01',
    phone: '+91-7016120398',
    reason: 'Severe Chest Discomfort & Palpitations',
    is_emergency: true,
    status: 'waiting',
    timeSlot: '09:30 AM',
    branch: 'Ahmedabad Main (Navrangpura)',
    whatsappConfirmed: true
  },
  {
    id: 'q-2',
    token: 2,
    name: 'Rajesh Kumar',
    age: 52,
    gender: 'M',
    mrn: 'MRN-2026-02',
    phone: '+91 98111 22334',
    reason: 'Type 2 Diabetes Routine Follow-up',
    is_emergency: false,
    status: 'waiting',
    timeSlot: '10:00 AM',
    branch: 'Ahmedabad Main (Navrangpura)',
    whatsappConfirmed: true
  },
  {
    id: 'q-3',
    token: 3,
    name: 'Amit Verma',
    age: 29,
    gender: 'M',
    mrn: 'MRN-2026-03',
    phone: '+91 99222 33445',
    reason: 'Seasonal Viral Fever & Bodyache',
    is_emergency: false,
    status: 'waiting',
    timeSlot: '10:30 AM',
    branch: 'Ahmedabad Main (Navrangpura)',
    whatsappConfirmed: false
  }
];

export const DEFAULT_CONSULT_HISTORY: CompletedConsultation[] = [
  {
    id: 'hist-1',
    token: 101,
    name: 'Sunita Patel',
    mrn: 'MRN-2026-00',
    age: 45,
    gender: 'F',
    phone: '+91 97654 32100',
    diagnosis: 'Essential Hypertension',
    icd10: 'I10',
    medications: [
      { name: 'Telma 40 (Telmisartan)', dosage: '40mg', frequency: '1-0-0', duration: '30 days', instructions: 'Morning after breakfast' }
    ],
    advice: 'Low sodium diet, brisk walk 30 mins daily.',
    feeAmount: 500,
    feeStatus: 'paid_in_cabin',
    paymentMethod: 'UPI',
    completedAt: 'Today at 09:45 AM',
    dispenseTokenId: 'tok-ap-9912401',
    vitals: { bp: '138/88', pulse: '78', tempF: '98.4', spo2: '99', weightKg: '64' },
    consultDurationSec: 420,
    orderedLabs: ['Lipid Profile (Complete)'],
    branch: 'Ahmedabad Main (Navrangpura)'
  }
];

export const DEFAULT_LAB_ORDERS: LabOrder[] = [
  {
    id: 'ord-1',
    patientName: 'Sunita Patel',
    patientMrn: 'MRN-2026-00',
    testName: 'Lipid Profile (Complete)',
    priceInr: 600,
    status: 'report_ready',
    resultSummary: 'Total Cholesterol: 192 mg/dL, LDL: 112 mg/dL, HDL: 48 mg/dL (Borderline)',
    orderedAt: 'Today, 09:50 AM'
  },
  {
    id: 'ord-2',
    patientName: 'Rajesh Kumar',
    patientMrn: 'MRN-2026-02',
    testName: 'HbA1c (Glycated Hemoglobin)',
    priceInr: 450,
    status: 'sample_collected',
    resultSummary: 'Sample in biochemistry analyzer',
    orderedAt: 'Today, 10:05 AM'
  }
];

export const DEFAULT_REFERRALS: DoctorReferral[] = [
  {
    id: 'ref-1',
    referringDoctor: 'Dr. Kiran Mehta (Ortho)',
    clinicName: 'Mehta Bone & Joint Clinic, CG Road',
    patientName: 'Rajesh Kumar',
    serviceType: 'Diabetic & Cardiac Clearance',
    billedAmount: 1500,
    commissionPercent: 15,
    commissionAmount: 225,
    payoutStatus: 'pending',
    date: '2026-12-07'
  },
  {
    id: 'ref-2',
    referringDoctor: 'Dr. Anjali Desai (ENT)',
    clinicName: 'Navrangpura ENT Center',
    patientName: 'Sunita Patel',
    serviceType: 'Hypertension Workup + ECG',
    billedAmount: 800,
    commissionPercent: 15,
    commissionAmount: 120,
    payoutStatus: 'paid',
    date: '2026-12-06'
  }
];

export const DEFAULT_STAFF_ATTENDANCE: StaffAttendanceRow[] = [
  { id: 'st-1', name: 'Dr. Rajesh Sharma, MD', roleTitle: 'Chief Physician', shift: 'Full Day', status: 'present', monthlySalary: 125000 },
  { id: 'st-2', name: 'Priya Patel', roleTitle: 'Front Desk Receptionist', shift: 'Morning (9 AM - 5 PM)', status: 'present', monthlySalary: 22000 },
  { id: 'st-3', name: 'Neha Joshi', roleTitle: 'Staff Nurse & Phlebotomist', shift: 'Morning (9 AM - 5 PM)', status: 'present', monthlySalary: 26000 },
  { id: 'st-4', name: 'Karan Solanki', roleTitle: 'Evening Desk & Lab Runner', shift: 'Evening (2 PM - 10 PM)', status: 'half_day', monthlySalary: 18000 }
];

export const DEFAULT_SALARY_CASHBOOK: SalaryCashbookEntry[] = [
  {
    id: 'sal-1',
    staffName: 'Priya Patel',
    entryType: 'monthly_salary',
    amountInr: 22000,
    paymentMode: 'Bank Transfer',
    notes: 'November Salary Credited',
    date: '2026-12-01'
  },
  {
    id: 'sal-2',
    staffName: 'Karan Solanki',
    entryType: 'advance',
    amountInr: 3000,
    paymentMode: 'UPI',
    notes: 'Festival Cash Advance',
    date: '2026-12-05'
  }
];
