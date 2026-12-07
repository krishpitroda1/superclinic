import { NextRequest, NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      orgName,
      fullName,
      email,
      phone,
      role,
      selectedPlan,
      billingCycle,
      tenantType
    } = body;

    if (!orgName || !email) {
      return NextResponse.json(
        { error: 'Organization name and email are required.' },
        { status: 400 }
      );
    }

    const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const slug = `${String(orgName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const mappedTier =
      selectedPlan === 'suite'
        ? 'enterprise'
        : selectedPlan === 'pharmacy'
        ? 'pro'
        : 'starter';

    const supabaseAdmin = getAdminSupabase();

    // Persist tenant record in Supabase if credentials are configured
    if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const { data: tenant, error } = await supabaseAdmin
        .from('tenants')
        .insert({
          name: orgName,
          slug,
          type: tenantType === 'pharmacy' ? 'pharmacy' : 'clinic',
          phone: phone || '+91-7016120398',
          email,
          address: 'Ahmedabad, Gujarat, India',
          subscription_tier: mappedTier,
          subscription_status: 'trialing_30d',
          settings: {
            currency: 'INR',
            billing_cycle: billingCycle || 'annual',
            trial_ends_at: trialEndsAt,
            owner_name: fullName,
            owner_role: role
          }
        })
        .select('id, name, slug, type, subscription_tier, subscription_status')
        .single();

      if (!error && tenant) {
        return NextResponse.json({
          success: true,
          persisted: 'supabase',
          tenant,
          trial_ends_at: trialEndsAt
        });
      }
    }

    return NextResponse.json({
      success: true,
      persisted: 'local',
      tenant: {
        id: `trial-${Date.now()}`,
        name: orgName,
        slug,
        type: tenantType === 'pharmacy' ? 'pharmacy' : 'clinic',
        subscription_tier: mappedTier,
        subscription_status: 'trialing_30d'
      },
      trial_ends_at: trialEndsAt
    });
  } catch (err) {
    console.error('Trial signup error:', err);
    return NextResponse.json(
      { error: 'Unable to process trial signup.' },
      { status: 500 }
    );
  }
}
