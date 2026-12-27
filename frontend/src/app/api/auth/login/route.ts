import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getAdminSupabase } from '@/lib/supabase';
import { authenticateStoreAccount, sanitizeAccount } from '@/lib/serverAuthStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Gmail / Email ID and password are required.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

    // 1. Try Supabase Auth + Postgres when reachable
    if (supabaseUrl && supabaseAnonKey && serviceRoleKey) {
      try {
        const authClient = createClient(supabaseUrl, supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });

        const { data: authData, error: authErr } = await authClient.auth.signInWithPassword({
          email,
          password,
        });

        if (!authErr && authData.user) {
          const supabaseAdmin = getAdminSupabase();
          const { data: userProfile, error: profileErr } = await supabaseAdmin
            .from('users')
            .select(
              'id, email, full_name, role, phone, tenant_id, is_active, metadata, tenants(id, name, type, subscription_tier, subscription_status)'
            )
            .eq('id', authData.user.id)
            .maybeSingle();

          const meta = (authData.user.user_metadata || {}) as Record<string, string>;
          const joinedTenant = Array.isArray(userProfile?.tenants)
            ? userProfile?.tenants[0]
            : (userProfile?.tenants as
                | { id?: string; name?: string; type?: 'clinic' | 'pharmacy' }
                | null
                | undefined);

          if (!profileErr && userProfile) {
            if (userProfile.is_active === false) {
              return NextResponse.json(
                { error: 'Your staff account has been deactivated by your administrator.' },
                { status: 403 }
              );
            }

            return NextResponse.json({
              success: true,
              source: 'supabase',
              user: {
                user_id: userProfile.id,
                email: userProfile.email,
                full_name: userProfile.full_name,
                role: userProfile.role,
                phone: userProfile.phone || '',
                tenant_id: userProfile.tenant_id || joinedTenant?.id || meta.tenant_id,
                tenant_name: joinedTenant?.name || meta.tenant_name || 'SuperClinic Workspace',
                tenant_type:
                  joinedTenant?.type || (meta.tenant_type === 'pharmacy' ? 'pharmacy' : 'clinic'),
                is_new_signup: true,
              },
            });
          }

          if (meta.tenant_id && meta.role) {
            return NextResponse.json({
              success: true,
              source: 'supabase_metadata',
              user: {
                user_id: authData.user.id,
                email,
                full_name: meta.full_name || email.split('@')[0],
                role: meta.role,
                phone: meta.phone || '',
                tenant_id: meta.tenant_id,
                tenant_name: meta.tenant_name || 'SuperClinic Workspace',
                tenant_type: meta.tenant_type === 'pharmacy' ? 'pharmacy' : 'clinic',
                is_new_signup: true,
              },
            });
          }
        } else if (authErr && !authErr.message?.toLowerCase().includes('fetch')) {
          const supabaseAdmin = getAdminSupabase();
          const { data: existingUser } = await supabaseAdmin
            .from('users')
            .select('id, email')
            .eq('email', email)
            .maybeSingle();

          if (existingUser) {
            return NextResponse.json(
              { error: 'Incorrect password for this Gmail / Email ID.' },
              { status: 401 }
            );
          }
        }
      } catch {
        // Network / paused-project fallback continues to serverAuthStore below
      }
    }

    // 2. Check persistent server-side store
    const localResult = authenticateStoreAccount(email, password);
    if (localResult.status === 'ok') {
      return NextResponse.json({
        success: true,
        source: 'server_store',
        user: sanitizeAccount(localResult.account),
      });
    }
    if (localResult.status === 'wrong_password') {
      return NextResponse.json(
        { error: 'Incorrect password for this Gmail / Email ID.' },
        { status: 401 }
      );
    }
    if (localResult.status === 'inactive') {
      return NextResponse.json(
        { error: 'Your staff account has been deactivated by your administrator.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      foundOnServer: false,
      message: 'Account not found on server directory.',
    });
  } catch (err) {
    console.error('Auth login error:', err);
    return NextResponse.json(
      { error: 'Unable to sign in right now. Please try again.' },
      { status: 500 }
    );
  }
}
