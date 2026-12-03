import { apiAuthError } from '@/lib/session';
import { NextResponse } from 'next/server';
import { loadDashboard } from '@/lib/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const denied = apiAuthError();
  if (denied) return denied;
  try {
    const { insights, fetchedAt } = await loadDashboard();
    return NextResponse.json({ insights, fetchedAt }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[tredsto] insights failed', error);
    return NextResponse.json({ error: 'Failed to load insights' }, { status: 500 });
  }
}