export type UserRole =
  | 'doctor'
  | 'receptionist'
  | 'clinic_admin'
  | 'pharmacist'
  | 'pharmacy_owner';

export interface AccountRecord {
  user_id: string;
  email: string;
  password?: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  tenant_id: string;
  tenant_name: string;
  tenant_type: 'clinic' | 'pharmacy';
  is_new_signup?: boolean;
  created_at?: string;
}

const DIRECTORY_KEY = 'superclinic_users_directory';

export function detectWorkspaceRoute(role: string, tenantType: string): '/clinic' | '/pharmacy' {
  if (role === 'pharmacist' || role === 'pharmacy_owner' || tenantType === 'pharmacy') {
    return '/pharmacy';
  }
  return '/clinic';
}

export function getRoleDisplayLabel(role: string): string {
  switch (role) {
    case 'doctor':
      return 'Doctor (OPD Cabin & Rx)';
    case 'receptionist':
      return 'Receptionist (Front Desk & Billing)';
    case 'clinic_admin':
      return 'Clinic Admin (Owner / Manager)';
    case 'pharmacy_owner':
      return 'Pharmacy Store Owner';
    case 'pharmacist':
      return 'Pharmacist / POS Cashier';
    default:
      return role;
  }
}

export function readLocalDirectory(): AccountRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DIRECTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalAccount(record: AccountRecord): AccountRecord[] {
  if (typeof window === 'undefined') return [];
  const normalizedEmail = record.email.trim().toLowerCase();
  const nextRecord: AccountRecord = {
    ...record,
    email: normalizedEmail,
    created_at: record.created_at || new Date().toISOString(),
  };
  const current = readLocalDirectory().filter(
    (item) => item.email.trim().toLowerCase() !== normalizedEmail
  );
  const updated = [nextRecord, ...current];
  try {
    window.localStorage.setItem(DIRECTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function findLocalAccount(email: string, password: string): AccountRecord | null {
  const normalizedEmail = email.trim().toLowerCase();
  const match = readLocalDirectory().find(
    (item) => item.email.trim().toLowerCase() === normalizedEmail
  );
  if (!match) return null;
  if (match.password && match.password !== password) return null;
  return match;
}

export function listLocalStaff(tenantId: string): AccountRecord[] {
  return readLocalDirectory().filter((item) => item.tenant_id === tenantId);
}

export function removeLocalAccount(email: string, tenantId: string): AccountRecord[] {
  if (typeof window === 'undefined') return [];
  const normalizedEmail = email.trim().toLowerCase();
  const updated = readLocalDirectory().filter(
    (item) => !(item.email.trim().toLowerCase() === normalizedEmail && item.tenant_id === tenantId)
  );
  try {
    window.localStorage.setItem(DIRECTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage error
  }
  return updated;
}
