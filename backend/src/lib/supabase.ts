import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

/**
 * Lazily initializes and caches the admin Supabase client using runtime env vars.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!url || !key) {
    throw new Error('Supabase configuration missing (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
  }

  cachedClient = createClient(url, key);
  return cachedClient;
}
