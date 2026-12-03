import {
  DEGRADED_MAX_MS,
  HEALTHY_MAX_MS,
  HealthEngine,
  STARTUP_GRACE_MS,
  type HealthObservation,
} from '../health-engine.ts';

const NOW = 1_700_000_000_000;
const tsAgo = (ms: number) => (NOW - ms) / 1000;

function observation(overrides: Partial<HealthObservation> = {}): HealthObservation {
  return {
    reachable: true,
    running: true,
    lastProcessTs: tsAgo(10_000),
    now: NOW,
    ...overrides,
  };
}

describe('HealthEngine (ADR-0003 / ADR-0004 / ADR-0005)', () => {
  let engine: HealthEngine;

  beforeEach(() => {
    engine = new HealthEngine();
  });

  it('is healthy while the processing loop ran under 60s ago', () => {
    const health = engine.evaluate('bot', observation({ lastProcessTs: tsAgo(30_000) }));

    expect(health.status).toBe('healthy');
    expect(health.heartbeatAgeMs).toBe(30_000);
  });

  it('applies the exact ADR-0004 boundaries', () => {
    expect(engine.evaluate('a', observation({ lastProcessTs: tsAgo(HEALTHY_MAX_MS - 1) })).status).toBe(
      'healthy',
    );
    expect(engine.evaluate('b', observation({ lastProcessTs: tsAgo(HEALTHY_MAX_MS) })).status).toBe(
      'degraded',
    );
    expect(engine.evaluate('c', observation({ lastProcessTs: tsAgo(DEGRADED_MAX_MS) })).status).toBe(
      'degraded',
    );
    expect(engine.evaluate('d', observation({ lastProcessTs: tsAgo(DEGRADED_MAX_MS + 1) })).status).toBe(
      'critical',
    );
  });

  it('clamps negative clock skew (future timestamps) to a zero age', () => {
    const health = engine.evaluate('bot', observation({ lastProcessTs: (NOW + 60_000) / 1000 }));

    expect(health.heartbeatAgeMs).toBe(0);
    expect(health.status).toBe('healthy');
  });

  it('is critical when the API is unreachable and counts consecutive failures', () => {
    const first = engine.evaluate(
      'bot',
      observation({ reachable: false, running: false, lastProcessTs: null }),
    );
    expect(first.status).toBe('critical');
    expect(first.consecutiveFailures).toBe(1);

    const second = engine.evaluate(
      'bot',
      observation({ reachable: false, running: false, lastProcessTs: null, now: NOW + 5_000 }),
    );
    expect(second.consecutiveFailures).toBe(2);
  });

  it('is critical for a stopped bot even when its API responds', () => {
    const health = engine.evaluate('bot', observation({ running: false }));

    expect(health.status).toBe('critical');
    expect(health.reason).toMatch(/stopped/i);
  });

  it('grants a 30s startup grace period before a heartbeat exists (ADR-0005)', () => {
    expect(
      engine.evaluate('bot', observation({ lastProcessTs: null })).status,
    ).toBe('starting');

    expect(
      engine.evaluate('bot', observation({ lastProcessTs: null, now: NOW + STARTUP_GRACE_MS })).status,
    ).toBe('starting');

    expect(
      engine.evaluate('bot', observation({ lastProcessTs: null, now: NOW + STARTUP_GRACE_MS + 1 })).status,
    ).toBe('critical');
  });

  it('recovers to healthy once a heartbeat arrives', () => {
    engine.evaluate('bot', observation({ lastProcessTs: null }));
    const health = engine.evaluate(
      'bot',
      observation({ lastProcessTs: (NOW + 1_000) / 1000, now: NOW + 1_000 }),
    );

    expect(health.status).toBe('healthy');
  });

  it('never derives health from trading activity (ADR-0003)', () => {
    // Zero trades are not an input: a silent market with a fresh heartbeat is healthy.
    const health = engine.evaluate('bot', observation({ lastProcessTs: tsAgo(1_000) }));

    expect(health.status).toBe('healthy');
    expect(health.reason).toMatch(/processing/i);
  });

  it('reports an authentication failure instead of a false startup grace', () => {
    const health = engine.evaluate(
      'bot',
      observation({
        lastProcessTs: null,
        authenticationFailed: true,
        running: false,
      }),
    );

    expect(health.status).toBe('critical');
    expect(health.reason).toMatch(/authentication failed/i);
    expect(health.consecutiveFailures).toBe(0);
  });
});