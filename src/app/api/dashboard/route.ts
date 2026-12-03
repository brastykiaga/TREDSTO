import { apiAuthError } from '@/lib/session';
import { NextResponse } from 'next/server';
import { loadDashboard } from '@/lib/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const denied = apiAuthError();
  if (denied) return denied;
  try {
    const data = await loadDashboard();
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[tredsto] dashboard failed', error);
    return NextResponse.json({ error: 'Failed to build dashboard' }, { status: 500 });
  }
}