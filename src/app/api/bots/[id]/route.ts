import { apiAuthError } from '@/lib/session';
import { NextResponse } from 'next/server';
import { loadBotById } from '@/lib/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const denied = apiAuthError();
  if (denied) return denied;
  try {
    const bot = await loadBotById(params.id);
    if (!bot) {
      return NextResponse.json({ error: 'Bot not found' }, { status: 404 });
    }
    return NextResponse.json(bot, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[tredsto] bot detail failed', error);
    return NextResponse.json({ error: 'Failed to load bot' }, { status: 500 });
  }
}