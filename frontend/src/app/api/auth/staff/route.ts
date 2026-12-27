import { NextRequest, NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import {
  deleteStoreAccount,
  listStoreStaff,
  sanitizeAccount,
  upsertStoreAccount,
} from '@/lib/serverAuthStore';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  try {
    const tenantId = req.nextUrl.searchParams.get('tenantId') || '';
    if (!tenantId) {
      return NextResponse.json({ staff: [] });
    }

    const serverStaff = listStoreStaff(tenantId);

    if (
      UUID_REGEX.test(tenantId) &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL
    ) {
      try {
        const supabaseAdmin = getAdminSupabase();
        const { data, error } = await supabaseAdmin
          .from('users')
          .select('id, email, full_name, role, phone, tenant_id, is_active, created_at')
          .eq('tenant_id', tenantId)
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          return NextResponse.json({
            staff: data.map((u) => ({
              user_id: u.id,
              email: u.email,
              full_name: u.full_name,
              role: u.role,
              phone: u.phone || '',
              tenant_id: u.tenant_id,
              is_active: u.is_active,
              created_at: u.created_at,
            })),
            source: 'supabase',
          });
        }
      } catch {
        // Fallback cleanly to serverStaff
      }
    }

    return NextResponse.json({ staff: serverStaff, source: 'server_store' });
  } catch (err) {
    console.error('Staff GET error:', err);
    return NextResponse.json({ staff: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const role = String(body.role || '').trim();
    const phone = String(body.phone || '').trim();
    const tenantId = String(body.tenantId || '').trim();
    const tenantName = String(body.tenantName || '').trim();
    const tenantType = body.tenantType === 'pharmacy' ? 'pharmacy' : 'clinic';

    if (!fullName || !email || !password || !role || !tenantId) {
      return NextResponse.json(
        { error: 'Full name, Gmail / Email ID, password, role, and organization are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Staff password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    let createdUserId = `staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let persisted = 'server_store';

    if (
      UUID_REGEX.test(tenantId) &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL
    ) {
      try {
        const supabaseAdmin = getAdminSupabase();
        const { data: authCreated, error: authErr } = await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            role,
            phone,
            tenant_id: tenantId,
            tenant_name: tenantName,
            tenant_type: tenantType,
          },
        });

        if (authErr) {
          const msg = authErr.message || '';
          if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered')) {
            return NextResponse.json(
              { error: 'This Gmail / Email ID is already registered. Use a different email for this staff member.' },
              { status: 409 }
            );
          }
        } else if (authCreated.user) {
          createdUserId = authCreated.user.id;
          const { error: userRowErr } = await supabaseAdmin.from('users').insert({
            id: authCreated.user.id,
            tenant_id: tenantId,
            email,
            full_name: fullName,
            role,
            phone: phone || null,
            is_active: true,
            metadata: { created_by_buyer_admin: true },
          });

          if (!userRowErr) {
            persisted = 'supabase';
          }
        }
      } catch {
        // Fallback to serverAuthStore below
      }
    }

    const effectiveType: 'clinic' | 'pharmacy' =
      role === 'pharmacist' || role === 'pharmacy_owner' ? 'pharmacy' : tenantType;

    const stored = upsertStoreAccount({
      user_id: createdUserId,
      email,
      password,
      full_name: fullName,
      role,
      phone,
      tenant_id: tenantId,
      tenant_name: tenantName,
      tenant_type: effectiveType,
    });

    if (stored.conflict) {
      return NextResponse.json(
        { error: 'This Gmail / Email ID is already registered. Use a different email for this staff member.' },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      persisted,
      staff: stored.account ? sanitizeAccount(stored.account) : null,
    });
  } catch (err) {
    console.error('Staff POST error:', err);
    return NextResponse.json(
      { error: 'Unable to create staff login right now.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get('userId') || '';
    const tenantId = req.nextUrl.searchParams.get('tenantId') || '';
    if (!userId || !tenantId) {
      return NextResponse.json({ error: 'userId and tenantId are required.' }, { status: 400 });
    }

    deleteStoreAccount(userId, tenantId);

    if (
      UUID_REGEX.test(userId) &&
      UUID_REGEX.test(tenantId) &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL
    ) {
      try {
        const supabaseAdmin = getAdminSupabase();
        await supabaseAdmin.from('users').delete().eq('id', userId).eq('tenant_id', tenantId);
        await supabaseAdmin.auth.admin.deleteUser(userId);
      } catch {
        // Ignore if Supabase offline
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Staff DELETE error:', err);
    return NextResponse.json({ error: 'Unable to remove staff login.' }, { status: 500 });
  }
}
