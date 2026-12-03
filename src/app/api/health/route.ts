import { apiAuthError } from '@/lib/session';
import { NextResponse } from 'next/server';
import { getBotConfigs } from '@/lib/bots';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Liveness of TREDSTO itself — bot health lives at /api/dashboard. */
export async function GET() {
  const denied = apiAuthError();
  if (denied) return denied;
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      botsConfigured: getBotConfigs().length,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}