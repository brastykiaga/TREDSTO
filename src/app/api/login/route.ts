import { NextResponse } from 'next/server';
import { createSessionToken, getAuthConfig, isValidCredentials, SESSION_COOKIE } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

function throttled(key: string, now: number): boolean {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

export async function POST(request: Request) {
  const config = getAuthConfig();
  const form = await request.formData();
  const username = String(form.get('username') ?? '');
  const password = String(form.get('password') ?? '');

  if (!config) {
    return new NextResponse(null, { status: 303, headers: { Location: '/' } });
  }

  const key =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local';

  if (throttled(key, Date.now())) {
    return new NextResponse(null, { status: 303, headers: { Location: '/login?error=throttled' } });
  }

  if (!isValidCredentials(username, password, config)) {
    return new NextResponse(null, { status: 303, headers: { Location: '/login?error=1' } });
  }

  attempts.delete(key);
  const response = new NextResponse(null, { status: 303, headers: { Location: '/' } });
  response.cookies.set(SESSION_COOKIE, createSessionToken(config), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(7 * 24 * 60 * 60),
  });
  return response;
}