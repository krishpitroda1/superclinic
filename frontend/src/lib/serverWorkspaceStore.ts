import fs from 'fs';
import os from 'os';
import path from 'path';

export interface ClinicWorkspaceSnapshot {
  tenantId: string;
  tenantName?: string;
  doctorName?: string;
  patients: unknown[];
  queue: unknown[];
  history: unknown[];
  labOrders: unknown[];
  referrals: unknown[];
  staffList: unknown[];
  cashbook: unknown[];
  broadcastLogs: unknown[];
  branches: string[];
  activeBranch: string;
  updatedAt: number;
}

export interface PharmacyWorkspaceSnapshot {
  tenantId: string;
  storeName?: string;
  inventory: unknown[];
  totalSalesRevenue: number;
  todaySalesRevenue: number;
  totalBillsIssued: number;
  totalCOGS: number;
  salesHistory: unknown[];
  updatedAt: number;
}

interface WorkspaceStoreData {
  clinics: Record<string, ClinicWorkspaceSnapshot>;
  pharmacies: Record<string, PharmacyWorkspaceSnapshot>;
}

const STORE_FILE = path.join(os.tmpdir(), 'superclinic-workspace-store.json');

const globalForWorkspace = globalThis as unknown as {
  __superclinicWorkspaceStore?: WorkspaceStoreData;
};

function createEmptyStore(): WorkspaceStoreData {
  return {
    clinics: {},
    pharmacies: {}
  };
}

function getStore(): WorkspaceStoreData {
  if (!globalForWorkspace.__superclinicWorkspaceStore) {
    let loaded: WorkspaceStoreData | null = null;
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<WorkspaceStoreData>;
        loaded = {
          clinics: parsed?.clinics && typeof parsed.clinics === 'object' ? parsed.clinics : {},
          pharmacies: parsed?.pharmacies && typeof parsed.pharmacies === 'object' ? parsed.pharmacies : {}
        };
      }
    } catch {
      loaded = null;
    }
    globalForWorkspace.__superclinicWorkspaceStore = loaded ?? createEmptyStore();
  }
  return globalForWorkspace.__superclinicWorkspaceStore;
}

function persistStore(store: WorkspaceStoreData): void {
  globalForWorkspace.__superclinicWorkspaceStore = store;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store), 'utf8');
  } catch {
    // Keep operating cleanly from in-memory globalThis store if temp disk write is unavailable
  }
}

export function getClinicWorkspace(tenantId: string): ClinicWorkspaceSnapshot | null {
  const key = tenantId.trim();
  if (!key) return null;
  const store = getStore();
  return store.clinics[key] ?? null;
}

export function saveClinicWorkspace(
  tenantId: string,
  patch: Partial<ClinicWorkspaceSnapshot>
): ClinicWorkspaceSnapshot {
  const key = tenantId.trim();
  const store = getStore();
  const existing = store.clinics[key];
  const nextUpdatedAt = Math.max(Date.now(), (existing?.updatedAt ?? 0) + 1);

  const next: ClinicWorkspaceSnapshot = {
    tenantId: key,
    tenantName: typeof patch.tenantName === 'string' ? patch.tenantName : existing?.tenantName,
    doctorName: typeof patch.doctorName === 'string' ? patch.doctorName : existing?.doctorName,
    patients: Array.isArray(patch.patients) ? patch.patients : existing?.patients ?? [],
    queue: Array.isArray(patch.queue) ? patch.queue : existing?.queue ?? [],
    history: Array.isArray(patch.history) ? patch.history : existing?.history ?? [],
    labOrders: Array.isArray(patch.labOrders) ? patch.labOrders : existing?.labOrders ?? [],
    referrals: Array.isArray(patch.referrals) ? patch.referrals : existing?.referrals ?? [],
    staffList: Array.isArray(patch.staffList) ? patch.staffList : existing?.staffList ?? [],
    cashbook: Array.isArray(patch.cashbook) ? patch.cashbook : existing?.cashbook ?? [],
    broadcastLogs: Array.isArray(patch.broadcastLogs) ? patch.broadcastLogs : existing?.broadcastLogs ?? [],
    branches: Array.isArray(patch.branches) ? patch.branches : existing?.branches ?? [],
    activeBranch:
      typeof patch.activeBranch === 'string' ? patch.activeBranch : existing?.activeBranch ?? '',
    updatedAt: nextUpdatedAt
  };

  store.clinics[key] = next;
  persistStore(store);
  return next;
}

export function getPharmacyWorkspace(tenantId: string): PharmacyWorkspaceSnapshot | null {
  const key = tenantId.trim();
  if (!key) return null;
  const store = getStore();
  return store.pharmacies[key] ?? null;
}

export function savePharmacyWorkspace(
  tenantId: string,
  patch: Partial<PharmacyWorkspaceSnapshot>
): PharmacyWorkspaceSnapshot {
  const key = tenantId.trim();
  const store = getStore();
  const existing = store.pharmacies[key];
  const nextUpdatedAt = Math.max(Date.now(), (existing?.updatedAt ?? 0) + 1);

  const next: PharmacyWorkspaceSnapshot = {
    tenantId: key,
    storeName: typeof patch.storeName === 'string' ? patch.storeName : existing?.storeName,
    inventory: Array.isArray(patch.inventory) ? patch.inventory : existing?.inventory ?? [],
    totalSalesRevenue:
      typeof patch.totalSalesRevenue === 'number'
        ? patch.totalSalesRevenue
        : existing?.totalSalesRevenue ?? 0,
    todaySalesRevenue:
      typeof patch.todaySalesRevenue === 'number'
        ? patch.todaySalesRevenue
        : existing?.todaySalesRevenue ?? 0,
    totalBillsIssued:
      typeof patch.totalBillsIssued === 'number'
        ? patch.totalBillsIssued
        : existing?.totalBillsIssued ?? 0,
    totalCOGS: typeof patch.totalCOGS === 'number' ? patch.totalCOGS : existing?.totalCOGS ?? 0,
    salesHistory: Array.isArray(patch.salesHistory) ? patch.salesHistory : existing?.salesHistory ?? [],
    updatedAt: nextUpdatedAt
  };

  store.pharmacies[key] = next;
  persistStore(store);
  return next;
}

export function findConsultationByToken(tokenId: string): {
  clinicName: string;
  doctorName: string;
  record: Record<string, unknown>;
} | null {
  const needle = tokenId.trim().toUpperCase();
  if (!needle) return null;

  const store = getStore();
  for (const clinic of Object.values(store.clinics)) {
    if (!Array.isArray(clinic.history)) continue;
    for (const item of clinic.history) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const dispenseToken = typeof rec.dispenseTokenId === 'string' ? rec.dispenseTokenId.trim().toUpperCase() : '';
      const queueToken = typeof rec.token === 'string' ? rec.token.trim().toUpperCase() : '';
      if (dispenseToken === needle || queueToken === needle) {
        return {
          clinicName: clinic.tenantName || 'Partner Hospital / Clinic',
          doctorName: clinic.doctorName || 'Attending Doctor',
          record: rec
        };
      }
    }
  }
  return null;
}

export function deleteClinicWorkspaceForTest(tenantId: string): void {
  const store = getStore();
  if (store.clinics[tenantId]) {
    delete store.clinics[tenantId];
    persistStore(store);
  }
}

export function deletePharmacyWorkspaceForTest(tenantId: string): void {
  const store = getStore();
  if (store.pharmacies[tenantId]) {
    delete store.pharmacies[tenantId];
    persistStore(store);
  }
}
