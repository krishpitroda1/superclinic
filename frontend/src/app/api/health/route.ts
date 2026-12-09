import { NextResponse } from 'next/server';
import { callBackendService } from '@/lib/backendClient';

export const dynamic = 'force-dynamic';

export async function GET() {
  let backendStatus: { reachable: boolean; status?: unknown } = { reachable: false };

  try {
    const res = await callBackendService('/api/v1/health', { cache: 'no-store' });
    if (res && res.ok) {
      backendStatus = {
        reachable: true,
        status: await res.json()
      };
    }
  } catch (err) {
    console.warn('Backend binding health check failed:', err);
  }

  return NextResponse.json({
    frontend: 'ok',
    backendBindingConfigured: Boolean(process.env.BACKEND_URL),
    backend: backendStatus,
    timestamp: new Date().toISOString()
  });
}
