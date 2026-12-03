import type { BotSummary, Portfolio } from '../types.ts';
import { buildInsights } from '../insights.ts';

const NOW = 1_700_000_000_000;

function bot(overrides: Partial<BotSummary> = {}): BotSummary {
  return {
    id: 'bot',
    name: 'Bot',
    health: {
      status: 'healthy',
      reachable: true,
      running: true,
      lastProcessTs: NOW / 1000,
      heartbeatAgeMs: 1_000,
      consecutiveFailures: 0,
      reason: 'Processing just now',
    },
    botName: 'Bot',
    stakeCurrency: 'USDT',
    openTrades: 1,
    profitAllAbs: 10,
    profitAllPct: 1,
    dailyProfitAbs: 1,
    balanceTotal: 100,
    dryRun: true,
    fetchedAt: new Date(NOW).toISOString(),
    errors: [],
    ...overrides,
  };
}

function portfolio(overrides: Partial<Portfolio> = {}): Portfolio {
  return {
    financialStatus: 'PROFITABLE',
    totalProfitAbs: 10,
    totalProfitPct: 1,
    dailyProfitAbs: 1,
    balanceTotal: 100,
    currency: 'USDT',
    botCount: 1,
    healthyCount: 1,
    degradedCount: 0,
    criticalCount: 0,
    startingCount: 0,
    fetchedAt: new Date(NOW).toISOString(),
    ...overrides,
  };
}

describe('buildInsights', () => {
  it('raises a critical insight for a critical bot', () => {
    const insights = buildInsights({
      bots: [bot({ health: { ...bot().health, status: 'critical', reason: 'API unreachable' } })],
      portfolio: portfolio({ criticalCount: 1, healthyCount: 0, financialStatus: 'UNKNOWN', totalProfitAbs: null }),
    });

    expect(insights.some((insight) => insight.severity === 'critical')).toBe(true);
    expect(insights[0].severity).toBe('critical');
  });

  it('does not warn about a healthy bot with zero open trades (ADR-0003)', () => {
    const insights = buildInsights({
      bots: [bot({ openTrades: 0 })],
      portfolio: portfolio(),
    });

    expect(insights.some((insight) => insight.severity === 'critical')).toBe(false);
    expect(insights.some((insight) => insight.severity === 'warning')).toBe(false);
    expect(insights.some((insight) => insight.id === 'no-open-trades')).toBe(true);
  });

  it('warns when the portfolio is losing money', () => {
    const insights = buildInsights({
      bots: [bot()],
      portfolio: portfolio({ financialStatus: 'LOSING', totalProfitAbs: -25, totalProfitPct: -2 }),
    });

    expect(insights.some((insight) => insight.id === 'portfolio-losing')).toBe(true);
  });

  it('warns when no bots are configured', () => {
    const insights = buildInsights({
      bots: [],
      portfolio: portfolio({ botCount: 0, healthyCount: 0, financialStatus: 'UNKNOWN', totalProfitAbs: null }),
    });

    expect(insights.some((insight) => insight.id === 'no-bots')).toBe(true);
  });

  it('points at API credentials when authentication failed', () => {
    const insights = buildInsights({
      bots: [
        bot({
          health: {
            ...bot().health,
            status: 'critical',
            reachable: true,
            running: false,
            reason: 'Authentication failed — check the Freqtrade API credentials',
          },
        }),
      ],
      portfolio: portfolio({ criticalCount: 1, healthyCount: 0 }),
    });

    const critical = insights.find((insight) => insight.severity === 'critical');
    expect(critical?.action).toMatch(/api_server\.username/i);
  });
});