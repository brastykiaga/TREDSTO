import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getAuthConfig, SESSION_COOKIE, verifySessionToken } from './auth';

/** True when auth is disabled or the request carries a valid session cookie. */
export function isAuthenticated(): boolean {
  const config = getAuthConfig();
  if (!config) return true;
  return verifySessionToken(cookies().get(SESSION_COOKIE)?.value, config);
}

/** Returns a 401 response when unauthenticated, otherwise null. */
export function apiAuthError(): NextResponse | null {
  if (isAuthenticated()) return null;
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}