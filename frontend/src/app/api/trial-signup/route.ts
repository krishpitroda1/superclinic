import { NextRequest, NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { findStoreAccountByEmail, sanitizeAccount, upsertStoreAccount } from '@/lib/serverAuthStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      orgName,
      fullName,
      email,
      phone,
      password,
      role,
      selectedPlan,
      billingCycle,
      tenantType
    } = body;

    const normalizedEmail = String(email || '').trim().toLowerCase();
    const trimmedOrg = String(orgName || '').trim();
    const trimmedName = String(fullName || '').trim();
    const rawPassword = String(password || '');

    if (!trimmedOrg || !normalizedEmail) {
      return NextResponse.json(
        { error: 'Organization name and Gmail / Email ID are required.' },
        { status: 400 }
      );
    }

    if (findStoreAccountByEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: 'This Gmail / Email ID is already registered. Please sign in instead.' },
        { status: 409 }
      );
    }

    const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const slug = `${trimmedOrg
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const mappedTier =
      selectedPlan === 'suite'
        ? 'enterprise'
        : selectedPlan === 'pharmacy'
        ? 'pro'
        : 'starter';

    const resolvedTenantType: 'clinic' | 'pharmacy' = tenantType === 'pharmacy' ? 'pharmacy' : 'clinic';
    const resolvedRole =
      role || (resolvedTenantType === 'pharmacy' ? 'pharmacy_owner' : 'doctor');

    // Persist tenant + owner auth account in Supabase when configured and reachable
    if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabaseAdmin = getAdminSupabase();
        const { data: tenant, error } = await supabaseAdmin
          .from('tenants')
          .insert({
            name: trimmedOrg,
            slug,
            type: resolvedTenantType,
            phone: phone || '+91-7016120398',
            email: normalizedEmail,
            address: 'Ahmedabad, Gujarat, India',
            subscription_tier: mappedTier,
            subscription_status: 'trialing_30d',
            settings: {
              currency: 'INR',
              billing_cycle: billingCycle || 'annual',
              trial_ends_at: trialEndsAt,
              owner_name: trimmedName,
              owner_role: resolvedRole
            }
          })
          .select('id, name, slug, type, subscription_tier, subscription_status')
          .single();

        if (!error && tenant) {
          let userId = `user-${Date.now()}`;
          if (rawPassword.length >= 6) {
            const { data: authCreated, error: authErr } = await supabaseAdmin.auth.admin.createUser({
              email: normalizedEmail,
              password: rawPassword,
              email_confirm: true,
              user_metadata: {
                full_name: trimmedName || trimmedOrg,
                role: resolvedRole,
                phone: phone || '',
                tenant_id: tenant.id,
                tenant_name: tenant.name,
                tenant_type: tenant.type,
              },
            });

            if (!authErr && authCreated.user) {
              userId = authCreated.user.id;
              await supabaseAdmin.from('users').insert({
                id: authCreated.user.id,
                tenant_id: tenant.id,
                email: normalizedEmail,
                full_name: trimmedName || trimmedOrg,
                role: resolvedRole,
                phone: phone || null,
                is_active: true,
                metadata: { is_buyer_owner: true },
              });
            } else if (authErr && authErr.message?.toLowerCase().includes('already')) {
              await supabaseAdmin.from('tenants').delete().eq('id', tenant.id);
              return NextResponse.json(
                { error: 'This Gmail / Email ID is already registered. Please sign in instead.' },
                { status: 409 }
              );
            }
          }

          if (rawPassword.length >= 6) {
            upsertStoreAccount({
              user_id: userId,
              email: normalizedEmail,
              password: rawPassword,
              full_name: trimmedName || trimmedOrg,
              role: resolvedRole,
              phone: phone || '',
              tenant_id: tenant.id,
              tenant_name: tenant.name,
              tenant_type: tenant.type,
            });
          }

          return NextResponse.json({
            success: true,
            persisted: 'supabase',
            tenant,
            user: {
              user_id: userId,
              email: normalizedEmail,
              full_name: trimmedName || trimmedOrg,
              role: resolvedRole,
              phone: phone || '',
              tenant_id: tenant.id,
              tenant_name: tenant.name,
              tenant_type: tenant.type,
              is_new_signup: true,
            },
            trial_ends_at: trialEnd(trialEndsAt)
          });
        }
      } catch {
        // Fallback seamlessly to serverAuthStore below
      }
    }

    const localTenantId = `trial-${Date.now()}`;
    const localUserId = `user-${Date.now()}`;
    const stored = rawPassword.length >= 6
      ? upsertStoreAccount({
          user_id: localUserId,
          email: normalizedEmail,
          password: rawPassword,
          full_name: trimmedName || trimmedOrg,
          role: resolvedRole,
          phone: phone || '',
          tenant_id: localTenantId,
          tenant_name: trimmedOrg,
          tenant_type: resolvedTenantType,
        })
      : {
          account: {
            user_id: localUserId,
            email: normalizedEmail,
            password_hash: '',
            full_name: trimmedName || trimmedOrg,
            role: resolvedRole,
            phone: phone || '',
            tenant_id: localTenantId,
            tenant_name: trimmedOrg,
            tenant_type: resolvedTenantType,
            is_active: true,
            created_at: new Date().toISOString(),
          }
        };

    return NextResponse.json({
      success: true,
      persisted: 'server_store',
      tenant: {
        id: localTenantId,
        name: trimmedOrg,
        slug,
        type: resolvedTenantType,
        subscription_tier: mappedTier,
        subscription_status: 'trialing_30d'
      },
      user: stored.account ? sanitizeAccount(stored.account) : null,
      trial_ends_at: trialEndsAt
    });
  } catch (err) {
    console.error('Trial signup error:', err);
    return NextResponse.json(
      { error: 'Unable to process signup.' },
      { status: 500 }
    );
  }
}

function trialEnd(val: string) {
  return val;
}
