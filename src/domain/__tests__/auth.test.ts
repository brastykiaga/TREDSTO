import {
  createSessionToken,
  getAuthConfig,
  isValidCredentials,
  SESSION_TTL_MS,
  verifySessionToken,
  type AuthConfig,
} from '../../lib/auth';

const config: AuthConfig = { username: 'operator', password: 'secret', secret: 'test-secret' };
const NOW = 1_700_000_000_000;

describe('auth', () => {
  it('disables authentication when no password is configured', () => {
    expect(getAuthConfig({} as NodeJS.ProcessEnv)).toBeNull();
    expect(isValidCredentials('anything', 'anything', null)).toBe(true);
  });

  it('derives config from the environment with a default username', () => {
    const fromEnv = getAuthConfig({ TREDSTO_AUTH_PASSWORD: 'pw' } as unknown as NodeJS.ProcessEnv);
    expect(fromEnv?.username).toBe('tredsto');
    expect(fromEnv?.password).toBe('pw');
  });

  it('accepts only the configured credentials', () => {
    expect(isValidCredentials('operator', 'secret', config)).toBe(true);
    expect(isValidCredentials('operator', 'wrong', config)).toBe(false);
    expect(isValidCredentials('wrong', 'secret', config)).toBe(false);
  });

  it('verifies a freshly issued session token', () => {
    const token = createSessionToken(config, NOW);
    expect(verifySessionToken(token, config, NOW)).toBe(true);
  });

  it('rejects an expired token', () => {
    const token = createSessionToken(config, NOW);
    expect(verifySessionToken(token, config, NOW + SESSION_TTL_MS + 1)).toBe(false);
  });

  it('rejects a tampered token', () => {
    const token = createSessionToken(config, NOW);
    const tampered = token.replace(/\.[0-9a-f]{8}/, '.deadbeef');
    expect(verifySessionToken(tampered, config, NOW)).toBe(false);
    expect(verifySessionToken(`${token}x`, config, NOW)).toBe(false);
  });

  it('rejects a token signed for another user', () => {
    const token = createSessionToken({ ...config, username: 'someone-else' }, NOW);
    expect(verifySessionToken(token, config, NOW)).toBe(false);
  });
});