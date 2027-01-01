import { NextRequest, NextResponse } from 'next/server';
import { getAdminSupabase } from '@/lib/supabase';
import { callBackendService } from '@/lib/backendClient';
import {
  deleteClinicWorkspaceForTest,
  getClinicWorkspacePersistent,
  saveClinicWorkspacePersistent
} from '@/lib/serverWorkspaceStore';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  try {
    const tenantId = req.nextUrl.searchParams.get('tenantId')?.trim() || '';
    if (!tenantId) {
      return NextResponse.json({ error: 'Missing tenantId parameter' }, { status: 400 });
    }

    const workspace = await getClinicWorkspacePersistent(tenantId);
    return NextResponse.json(
      {
        success: true,
        workspace,
        updatedAt: workspace?.updatedAt ?? 0
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (err) {
    console.error('Clinic workspace GET error:', err);
    return NextResponse.json({ error: 'Failed to load workspace state' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, tenantId, payload } = body;

    if (!action) {
      return NextResponse.json({ error: 'Missing action parameter' }, { status: 400 });
    }

    if (action === 'clear_test_workspace') {
      if (typeof tenantId !== 'string' || !tenantId.startsWith('sync-test-')) {
        return NextResponse.json({ error: 'Allowed only for sync-test-* tenants' }, { status: 403 });
      }
      deleteClinicWorkspaceForTest(tenantId);
      return NextResponse.json({ success: true });
    }

    if (action === 'sync_state') {
      if (typeof tenantId !== 'string' || !tenantId.trim() || !payload) {
        return NextResponse.json({ error: 'Missing tenantId or payload' }, { status: 400 });
      }
      const { snapshot, supabaseSynced } = await saveClinicWorkspacePersistent(tenantId, payload);
      return NextResponse.json(
        {
          success: true,
          action,
          supabaseSynced,
          workspace: snapshot,
          updatedAt: snapshot.updatedAt,
          timestamp: new Date().toISOString()
        },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const canWriteSupabase =
      Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) &&
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      typeof tenantId === 'string' &&
      UUID_REGEX.test(tenantId);

    const supabaseAdmin = canWriteSupabase ? getAdminSupabase() : null;
    let supabaseSynced = false;

    if (supabaseAdmin) {
      try {
        if (action === 'add_lab_order' && payload) {
          const { error } = await supabaseAdmin.from('lab_orders').insert({
            tenant_id: tenantId,
            patient_name: payload.patientName,
            patient_mrn: payload.patientMrn,
            test_name: payload.testName,
            price_inr: payload.priceInr || 0,
            status: payload.status || 'sample_collected',
            ordered_by: payload.orderedBy || 'Doctor'
          });
          if (!error) supabaseSynced = true;
        } else if (action === 'add_referral' && payload) {
          const { error } = await supabaseAdmin.from('doctor_referrals').insert({
            tenant_id: tenantId,
            referring_doctor_name: payload.referringDoctor,
            referring_clinic: payload.clinicName || '',
            patient_name: payload.patientName,
            service_type: payload.serviceType || 'OPD Consultation',
            billed_amount_inr: payload.billedAmount || 0,
            commission_percent: payload.commissionPercent || 15,
            commission_amount_inr: payload.commissionAmount || 0,
            payout_status: payload.payoutStatus || 'pending'
          });
          if (!error) supabaseSynced = true;
        } else if (action === 'record_salary_entry' && payload) {
          const { error } = await supabaseAdmin.from('salary_cashbook').insert({
            tenant_id: tenantId,
            staff_name: payload.staffName,
            entry_type: payload.entryType || 'monthly_salary',
            amount_inr: payload.amountInr || 0,
            payment_mode: payload.paymentMode || 'UPI',
            notes: payload.notes || ''
          });
          if (!error) supabaseSynced = true;
        } else if (action === 'send_whatsapp_broadcast' && payload) {
          const recipients: Array<{ phone: string; name: string }> = payload.recipients || [];
          if (recipients.length > 0) {
            const rows = recipients.map((r) => ({
              tenant_id: tenantId,
              campaign_type: payload.campaignType || 'doctor_delay',
              recipient_phone: r.phone || '+91-7016120398',
              template_name: payload.templateName || 'clinic_broadcast',
              template_params: { patient_name: r.name, message: payload.message },
              provider: 'meta',
              status: 'sent',
              sent_at: new Date().toISOString()
            }));
            const { error } = await supabaseAdmin.from('whatsapp_broadcast_logs').insert(rows);
            if (!error) supabaseSynced = true;
          }
        }
      } catch (dbErr) {
        console.warn('Supabase optional sync skipped:', dbErr);
      }
    }

    // Check private Express backend binding availability when configured
    let backendSynced = false;
    if (process.env.BACKEND_URL) {
      try {
        const backendHealth = await callBackendService('/api/v1/health', { cache: 'no-store' });
        backendSynced = Boolean(backendHealth && backendHealth.ok);
      } catch (err) {
        console.warn('Backend binding call skipped:', err);
      }
    }

    return NextResponse.json({
      success: true,
      action,
      supabaseSynced,
      backendSynced,
      timestamp: new Date().toISOString(),
      receiptRef: `SC-${Date.now().toString().slice(-6)}`
    });
  } catch (err) {
    console.error('Clinic workspace API error:', err);
    return NextResponse.json({ error: 'Workspace action failed' }, { status: 500 });
  }
}
