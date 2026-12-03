import { apiAuthError } from '@/lib/session';
import { NextResponse } from 'next/server';
import { loadDashboard } from '@/lib/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const denied = apiAuthError();
  if (denied) return denied;
  try {
    const { bots, fetchedAt } = await loadDashboard();
    return NextResponse.json({ bots, fetchedAt }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[tredsto] bots failed', error);
    return NextResponse.json({ error: 'Failed to load bots' }, { status: 500 });
  }
}