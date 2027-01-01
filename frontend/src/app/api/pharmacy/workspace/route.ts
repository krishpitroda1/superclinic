import { NextRequest, NextResponse } from 'next/server';
import {
  deletePharmacyWorkspaceForTest,
  findConsultationByTokenPersistent,
  getPharmacyWorkspacePersistent,
  savePharmacyWorkspacePersistent
} from '@/lib/serverWorkspaceStore';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

function maskPatientName(rawName: unknown): string {
  if (typeof rawName !== 'string' || !rawName.trim()) return 'P***';
  return rawName
    .trim()
    .split(/\s+/)
    .map((part) => (part.length <= 1 ? `${part}*` : `${part[0]}***`))
    .join(' ');
}

export async function GET(req: NextRequest) {
  try {
    const lookupToken = req.nextUrl.searchParams.get('lookupToken')?.trim() || '';
    if (lookupToken) {
      const hit = await findConsultationByTokenPersistent(lookupToken);
      if (!hit) {
        return NextResponse.json(
          { success: true, found: false, prescription: null },
          { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
        );
      }

      const rec = hit.record;
      const meds = Array.isArray(rec.medications) ? rec.medications : [];
      return NextResponse.json(
        {
          success: true,
          found: true,
          prescription: {
            id: typeof rec.dispenseTokenId === 'string' ? rec.dispenseTokenId : lookupToken,
            clinic_name: hit.clinicName,
            doctor_name: hit.doctorName,
            patient_masked_name: maskPatientName(rec.name),
            patient_phone: typeof rec.phone === 'string' ? rec.phone : '',
            medications: meds,
            status: 'active',
            expires_at: 'Valid for 30 Days'
          }
        },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const tenantId = req.nextUrl.searchParams.get('tenantId')?.trim() || '';
    if (!tenantId) {
      return NextResponse.json({ error: 'Missing tenantId or lookupToken parameter' }, { status: 400 });
    }

    const workspace = await getPharmacyWorkspacePersistent(tenantId);
    return NextResponse.json(
      {
        success: true,
        workspace,
        updatedAt: workspace?.updatedAt ?? 0
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (err) {
    console.error('Pharmacy workspace GET error:', err);
    return NextResponse.json({ error: 'Failed to load pharmacy workspace' }, { status: 500 });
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
      deletePharmacyWorkspaceForTest(tenantId);
      return NextResponse.json({ success: true });
    }

    if (action === 'sync_state') {
      if (typeof tenantId !== 'string' || !tenantId.trim() || !payload) {
        return NextResponse.json({ error: 'Missing tenantId or payload' }, { status: 400 });
      }
      const { snapshot, supabaseSynced } = await savePharmacyWorkspacePersistent(tenantId, payload);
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

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err) {
    console.error('Pharmacy workspace POST error:', err);
    return NextResponse.json({ error: 'Pharmacy sync action failed' }, { status: 500 });
  }
}
