import type { BotHealth, HealthStatus } from './types';

/** ADR-0005: a reachable, running bot may have no heartbeat for 30s after first sight. */
export const STARTUP_GRACE_MS = 30_000;
/** ADR-0004: heartbeat age thresholds. */
export const HEALTHY_MAX_MS = 60_000;
export const DEGRADED_MAX_MS = 180_000;

export interface HealthObservation {
  reachable: boolean;
  running: boolean;
  /** Freqtrade `last_process_ts` in Unix seconds, or null before the first loop. */
  lastProcessTs: number | null;
  /**
   * The API answered but rejected our credentials (HTTP 401/403). Operational
   * state is unknowable, so this is reported as a configuration error rather
   * than being mistaken for a stalled processing loop.
   */
  authenticationFailed?: boolean;
  /** Injectable clock for deterministic tests. */
  now?: number;
}

function describeAge(ageMs: number): string {
  if (ageMs < 1000) return 'just now';
  const seconds = Math.round(ageMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes}m ago` : `${minutes}m ${rest}s ago`;
}

/**
 * Owns all runtime-only health state (ADR-0005).
 *
 * ADR-0003: health is derived exclusively from API reachability, the bot's
 * running state and processing loop cadence. Trading activity is never an
 * input, so a quiet market cannot degrade a bot.
 */
export class HealthEngine {
  private readonly firstSeenAt = new Map<string, number>();
  private readonly consecutiveFailures = new Map<string, number>();

  evaluate(botId: string, observation: HealthObservation): BotHealth {
    const now = observation.now ?? Date.now();
    if (!this.firstSeenAt.has(botId)) {
      this.firstSeenAt.set(botId, now);
    }

    if (!observation.reachable) {
      const failures = (this.consecutiveFailures.get(botId) ?? 0) + 1;
      this.consecutiveFailures.set(botId, failures);
      return this.build('critical', observation, null, 'API unreachable', failures);
    }

    this.consecutiveFailures.set(botId, 0);

    if (observation.authenticationFailed) {
      return this.build(
        'critical',
        observation,
        null,
        'Authentication failed — check the Freqtrade API credentials',
        0,
      );
    }

    if (!observation.running) {
      return this.build('critical', observation, null, 'Bot is stopped', 0);
    }

    if (observation.lastProcessTs === null) {
      const seenFor = Math.max(0, now - (this.firstSeenAt.get(botId) ?? now));
      if (seenFor <= STARTUP_GRACE_MS) {
        return this.build('starting', observation, null, 'Starting up (30s grace period)', 0);
      }
      return this.build(
        'critical',
        observation,
        null,
        'Running but no processing heartbeat received',
        0,
      );
    }

    // ADR-0004: clamp negative skew (future timestamps) to zero.
    const ageMs = Math.max(0, now - observation.lastProcessTs * 1000);

    let status: HealthStatus;
    let reason: string;
    if (ageMs < HEALTHY_MAX_MS) {
      status = 'healthy';
      reason = `Processing ${describeAge(ageMs)}`;
    } else if (ageMs <= DEGRADED_MAX_MS) {
      status = 'degraded';
      reason = `Processing delayed: last loop ${describeAge(ageMs)}`;
    } else {
      status = 'critical';
      reason = `Processing stalled: last loop ${describeAge(ageMs)}`;
    }

    return this.build(status, observation, ageMs, reason, 0);
  }

  reset(): void {
    this.firstSeenAt.clear();
    this.consecutiveFailures.clear();
  }

  private build(
    status: HealthStatus,
    observation: HealthObservation,
    heartbeatAgeMs: number | null,
    reason: string,
    failures: number,
  ): BotHealth {
    return {
      status,
      reachable: observation.reachable,
      running: observation.running,
      lastProcessTs: observation.lastProcessTs,
      heartbeatAgeMs,
      consecutiveFailures: failures,
      reason,
    };
  }
}