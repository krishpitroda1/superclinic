import fs from 'fs';
import os from 'os';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STORE_FILE = path.join(os.tmpdir(), 'superclinic-workspace-store.json');

const globalForWorkspace = globalThis as unknown as {
  __superclinicWorkspaceStore?: WorkspaceStoreData;
};

function getNoStoreAdminSupabase(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !serviceRoleKey) return null;

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' })
    }
  });
}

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

function buildClinicSnapshot(
  key: string,
  patch: Partial<ClinicWorkspaceSnapshot>,
  existing: ClinicWorkspaceSnapshot | undefined,
  nextUpdatedAt: number
): ClinicWorkspaceSnapshot {
  return {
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
}

function buildPharmacySnapshot(
  key: string,
  patch: Partial<PharmacyWorkspaceSnapshot>,
  existing: PharmacyWorkspaceSnapshot | undefined,
  nextUpdatedAt: number
): PharmacyWorkspaceSnapshot {
  return {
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
  const next = buildClinicSnapshot(key, patch, existing, nextUpdatedAt);
  store.clinics[key] = next;
  persistStore(store);
  return next;
}

export async function getClinicWorkspacePersistent(
  tenantId: string
): Promise<ClinicWorkspaceSnapshot | null> {
  const key = tenantId.trim();
  if (!key) return null;

  const localSnap = getClinicWorkspace(key);
  const supabase = UUID_REGEX.test(key) ? getNoStoreAdminSupabase() : null;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id, name, settings')
        .eq('id', key)
        .maybeSingle();

      if (!error && data && data.settings && typeof data.settings === 'object') {
        const settings = data.settings as Record<string, unknown>;
        const remote = settings.workspace_sync as ClinicWorkspaceSnapshot | undefined;
        if (remote && typeof remote === 'object' && typeof remote.updatedAt === 'number') {
          if (!localSnap || remote.updatedAt >= localSnap.updatedAt) {
            const store = getStore();
            store.clinics[key] = remote;
            persistStore(store);
            return remote;
          }
        }
      }
    } catch {
      // Fallback to local temp store
    }
  }

  return localSnap;
}

export async function saveClinicWorkspacePersistent(
  tenantId: string,
  patch: Partial<ClinicWorkspaceSnapshot>
): Promise<{ snapshot: ClinicWorkspaceSnapshot; supabaseSynced: boolean }> {
  const key = tenantId.trim();
  const store = getStore();
  const localExisting = store.clinics[key];
  const supabase = UUID_REGEX.test(key) ? getNoStoreAdminSupabase() : null;

  let dbSettings: Record<string, unknown> = {};
  let dbExisting: ClinicWorkspaceSnapshot | undefined;
  let supabaseSynced = false;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id, name, settings')
        .eq('id', key)
        .maybeSingle();

      if (!error && data) {
        dbSettings =
          data.settings && typeof data.settings === 'object'
            ? (data.settings as Record<string, unknown>)
            : {};
        const maybeSync = dbSettings.workspace_sync as ClinicWorkspaceSnapshot | undefined;
        if (maybeSync && typeof maybeSync === 'object') {
          dbExisting = maybeSync;
        }
      }
    } catch {
      // Continue with local cache if read fails
    }
  }

  const baseExisting =
    dbExisting && (!localExisting || (dbExisting.updatedAt ?? 0) >= (localExisting.updatedAt ?? 0))
      ? dbExisting
      : localExisting;

  const nextUpdatedAt = Math.max(
    Date.now(),
    (dbExisting?.updatedAt ?? 0) + 1,
    (localExisting?.updatedAt ?? 0) + 1
  );

  const next = buildClinicSnapshot(key, patch, baseExisting, nextUpdatedAt);

  store.clinics[key] = next;
  persistStore(store);

  if (supabase) {
    try {
      const { error } = await supabase
        .from('tenants')
        .update({
          settings: {
            ...dbSettings,
            workspace_sync: next
          }
        })
        .eq('id', key);

      if (!error) {
        supabaseSynced = true;
      }
    } catch {
      // Temp disk/in-memory cache remains up to date
    }
  }

  return { snapshot: next, supabaseSynced };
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
  const next = buildPharmacySnapshot(key, patch, existing, nextUpdatedAt);
  store.pharmacies[key] = next;
  persistStore(store);
  return next;
}

export async function getPharmacyWorkspacePersistent(
  tenantId: string
): Promise<PharmacyWorkspaceSnapshot | null> {
  const key = tenantId.trim();
  if (!key) return null;

  const localSnap = getPharmacyWorkspace(key);
  const supabase = UUID_REGEX.test(key) ? getNoStoreAdminSupabase() : null;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id, name, settings')
        .eq('id', key)
        .maybeSingle();

      if (!error && data && data.settings && typeof data.settings === 'object') {
        const settings = data.settings as Record<string, unknown>;
        const remote = settings.pharmacy_sync as PharmacyWorkspaceSnapshot | undefined;
        if (remote && typeof remote === 'object' && typeof remote.updatedAt === 'number') {
          if (!localSnap || remote.updatedAt >= localSnap.updatedAt) {
            const store = getStore();
            store.pharmacies[key] = remote;
            persistStore(store);
            return remote;
          }
        }
      }
    } catch {
      // Fallback to local temp store
    }
  }

  return localSnap;
}

export async function savePharmacyWorkspacePersistent(
  tenantId: string,
  patch: Partial<PharmacyWorkspaceSnapshot>
): Promise<{ snapshot: PharmacyWorkspaceSnapshot; supabaseSynced: boolean }> {
  const key = tenantId.trim();
  const store = getStore();
  const localExisting = store.pharmacies[key];
  const supabase = UUID_REGEX.test(key) ? getNoStoreAdminSupabase() : null;

  let dbSettings: Record<string, unknown> = {};
  let dbExisting: PharmacyWorkspaceSnapshot | undefined;
  let supabaseSynced = false;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id, name, settings')
        .eq('id', key)
        .maybeSingle();

      if (!error && data) {
        dbSettings =
          data.settings && typeof data.settings === 'object'
            ? (data.settings as Record<string, unknown>)
            : {};
        const maybeSync = dbSettings.pharmacy_sync as PharmacyWorkspaceSnapshot | undefined;
        if (maybeSync && typeof maybeSync === 'object') {
          dbExisting = maybeSync;
        }
      }
    } catch {
      // Continue with local cache if read fails
    }
  }

  const baseExisting =
    dbExisting && (!localExisting || (dbExisting.updatedAt ?? 0) >= (localExisting.updatedAt ?? 0))
      ? dbExisting
      : localExisting;

  const nextUpdatedAt = Math.max(
    Date.now(),
    (dbExisting?.updatedAt ?? 0) + 1,
    (localExisting?.updatedAt ?? 0) + 1
  );

  const next = buildPharmacySnapshot(key, patch, baseExisting, nextUpdatedAt);

  store.pharmacies[key] = next;
  persistStore(store);

  if (supabase) {
    try {
      const { error } = await supabase
        .from('tenants')
        .update({
          settings: {
            ...dbSettings,
            pharmacy_sync: next
          }
        })
        .eq('id', key);

      if (!error) {
        supabaseSynced = true;
      }
    } catch {
      // Keep local cache updated
    }
  }

  return { snapshot: next, supabaseSynced };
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

export async function findConsultationByTokenPersistent(tokenId: string): Promise<{
  clinicName: string;
  doctorName: string;
  record: Record<string, unknown>;
} | null> {
  const needle = tokenId.trim().toUpperCase();
  if (!needle) return null;

  const supabase = getNoStoreAdminSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('id, name, settings')
        .eq('type', 'clinic');

      if (!error && Array.isArray(data)) {
        for (const row of data) {
          const settings =
            row.settings && typeof row.settings === 'object'
              ? (row.settings as Record<string, unknown>)
              : null;
          const ws = settings?.workspace_sync as ClinicWorkspaceSnapshot | undefined;
          if (!ws || !Array.isArray(ws.history)) continue;
          for (const item of ws.history) {
            if (!item || typeof item !== 'object') continue;
            const rec = item as Record<string, unknown>;
            const dispenseToken =
              typeof rec.dispenseTokenId === 'string' ? rec.dispenseTokenId.trim().toUpperCase() : '';
            const queueToken = typeof rec.token === 'string' ? rec.token.trim().toUpperCase() : '';
            if (dispenseToken === needle || queueToken === needle) {
              return {
                clinicName: ws.tenantName || String(row.name || 'Partner Hospital / Clinic'),
                doctorName: ws.doctorName || 'Attending Doctor',
                record: rec
              };
            }
          }
        }
      }
    } catch {
      // Fallback to local store
    }
  }

  return findConsultationByToken(tokenId);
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
