import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'tredsto_session';

/** Seven days, in milliseconds. */
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthConfig {
  username: string;
  password: string;
  secret: string;
}

/**
 * Single shared operator credential (no user accounts, no OAuth).
 * Authentication is disabled when no password is configured.
 */
export function getAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig | null {
  const password = env.TREDSTO_AUTH_PASSWORD?.trim();
  if (!password) return null;

  const username = (env.TREDSTO_AUTH_USER ?? 'tredsto').trim();
  const secret = env.TREDSTO_AUTH_SECRET?.trim() || `${username}:${password}:tredsto-session`;

  return { username, password, secret };
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex');
}

export function createSessionToken(config: AuthConfig, now = Date.now()): string {
  const expires = now + SESSION_TTL_MS;
  const payload = `${config.username}.${expires}`;
  return `${payload}.${sign(payload, config.secret)}`;
}

export function verifySessionToken(
  token: string | undefined,
  config: AuthConfig | null,
  now = Date.now(),
): boolean {
  if (!config || !token) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [username, expiresRaw, signature] = parts;
  if (username !== config.username) return false;

  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < now) return false;

  const expected = sign(`${username}.${expiresRaw}`, config.secret);
  return safeEqual(signature, expected);
}

export function isValidCredentials(
  username: string,
  password: string,
  config: AuthConfig | null,
): boolean {
  if (!config) return true;
  // Evaluate both comparisons so a wrong username does not short-circuit.
  const userOk = safeEqual(username, config.username);
  const passOk = safeEqual(password, config.password);
  return userOk && passOk;
}