import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface StoredAccount {
  user_id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: string;
  phone?: string;
  tenant_id: string;
  tenant_name: string;
  tenant_type: 'clinic' | 'pharmacy';
  is_active: boolean;
  created_at: string;
}

interface StoreData {
  accounts: StoredAccount[];
}

const STORE_FILE = path.join(os.tmpdir(), 'superclinic-auth-store.json');

const globalCache = globalThis as typeof globalThis & {
  __superclinicAuthStore?: StoreData;
};

function hashPassword(password: string, salt?: string): string {
  const actualSalt = salt || crypto.randomBytes(8).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 32).toString('hex');
  return `${actualSalt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expected] = storedHash.split(':');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

function readStore(): StoreData {
  if (globalCache.__superclinicAuthStore) {
    return globalCache.__superclinicAuthStore;
  }
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      if (Array.isArray(parsed?.accounts)) {
        globalCache.__superclinicAuthStore = { accounts: parsed.accounts };
        return globalCache.__superclinicAuthStore;
      }
    }
  } catch {
    // Fallback to fresh empty in-memory store
  }
  globalCache.__superclinicAuthStore = { accounts: [] };
  return globalCache.__superclinicAuthStore;
}

function writeStore(data: StoreData): void {
  globalCache.__superclinicAuthStore = data;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Read-only filesystem safe (in-memory globalCache remains updated)
  }
}

export function sanitizeAccount(acc: StoredAccount) {
  return {
    user_id: acc.user_id,
    email: acc.email,
    full_name: acc.full_name,
    role: acc.role,
    phone: acc.phone || '',
    tenant_id: acc.tenant_id,
    tenant_name: acc.tenant_name,
    tenant_type: acc.tenant_type,
    is_active: acc.is_active,
    is_new_signup: true,
    created_at: acc.created_at,
  };
}

export function findStoreAccountByEmail(email: string): StoredAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return readStore().accounts.find((a) => a.email === normalized);
}

export function upsertStoreAccount(params: {
  user_id: string;
  email: string;
  password: string;
  full_name: string;
  role: string;
  phone?: string;
  tenant_id: string;
  tenant_name: string;
  tenant_type: 'clinic' | 'pharmacy';
}): { account?: StoredAccount; conflict?: boolean } {
  const normalized = params.email.trim().toLowerCase();
  const store = readStore();
  const existing = store.accounts.find((a) => a.email === normalized);
  if (existing) {
    return { conflict: true };
  }

  const created: StoredAccount = {
    user_id: params.user_id,
    email: normalized,
    password_hash: hashPassword(params.password),
    full_name: params.full_name,
    role: params.role,
    phone: params.phone || '',
    tenant_id: params.tenant_id,
    tenant_name: params.tenant_name,
    tenant_type: params.tenant_type,
    is_active: true,
    created_at: new Date().toISOString(),
  };

  writeStore({ accounts: [created, ...store.accounts] });
  return { account: created };
}

export function authenticateStoreAccount(
  email: string,
  password: string
):
  | { status: 'ok'; account: StoredAccount }
  | { status: 'wrong_password' }
  | { status: 'inactive' }
  | { status: 'not_found' } {
  const found = findStoreAccountByEmail(email);
  if (!found) return { status: 'not_found' };
  if (!found.is_active) return { status: 'inactive' };
  if (!verifyPassword(password, found.password_hash)) return { status: 'wrong_password' };
  return { status: 'ok', account: found };
}

export function listStoreStaff(tenantId: string) {
  return readStore()
    .accounts.filter((a) => a.tenant_id === tenantId)
    .map(sanitizeAccount);
}

export function deleteStoreAccount(userId: string, tenantId: string): boolean {
  const store = readStore();
  const next = store.accounts.filter(
    (a) => !(a.user_id === userId && a.tenant_id === tenantId)
  );
  if (next.length === store.accounts.length) return false;
  writeStore({ accounts: next });
  return true;
}
