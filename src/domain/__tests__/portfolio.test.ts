import type { BotSummary } from '../types.ts';
import { buildPortfolio } from '../portfolio.ts';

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
    openTrades: 0,
    profitAllAbs: 0,
    profitAllPct: 0,
    dailyProfitAbs: null,
    balanceTotal: null,
    dryRun: true,
    fetchedAt: new Date(NOW).toISOString(),
    errors: [],
    ...overrides,
  };
}

describe('buildPortfolio', () => {
  it('is PROFITABLE when total profit is positive', () => {
    const portfolio = buildPortfolio({
      bots: [bot({ profitAllAbs: 120, profitAllPct: 4.5 })],
      currency: 'USDT',
      now: NOW,
    });

    expect(portfolio.financialStatus).toBe('PROFITABLE');
    expect(portfolio.totalProfitAbs).toBe(120);
  });

  it('is LOSING when total profit is negative', () => {
    const portfolio = buildPortfolio({
      bots: [bot({ profitAllAbs: -75.5, profitAllPct: -2.1 })],
      currency: 'USDT',
      now: NOW,
    });

    expect(portfolio.financialStatus).toBe('LOSING');
    expect(portfolio.totalProfitAbs).toBe(-75.5);
  });

  it('is UNKNOWN when no bot is reachable', () => {
    const portfolio = buildPortfolio({
      bots: [
        bot({
          health: { ...bot().health, reachable: false, status: 'critical' },
          errors: ['API unreachable'],
        }),
      ],
      currency: 'USDT',
      now: NOW,
    });

    expect(portfolio.financialStatus).toBe('UNKNOWN');
    expect(portfolio.totalProfitAbs).toBeNull();
  });

  it('aggregates bots and daily P&L while ignoring unknown daily values', () => {
    const portfolio = buildPortfolio({
      bots: [
        bot({ id: 'a', profitAllAbs: 10, dailyProfitAbs: 3, balanceTotal: 100 }),
        bot({ id: 'b', profitAllAbs: -4, dailyProfitAbs: null, balanceTotal: 50 }),
      ],
      currency: 'USDT',
      now: NOW,
    });

    expect(portfolio.totalProfitAbs).toBe(6);
    expect(portfolio.dailyProfitAbs).toBe(3);
    expect(portfolio.balanceTotal).toBe(150);
    expect(portfolio.botCount).toBe(2);
  });

  it('is UNKNOWN when profit could not be read, never zero', () => {
    const portfolio = buildPortfolio({
      bots: [bot({ profitAllAbs: null, profitAllPct: null })],
      currency: 'USDT',
      now: NOW,
    });

    expect(portfolio.totalProfitAbs).toBeNull();
    expect(portfolio.totalProfitPct).toBeNull();
    expect(portfolio.financialStatus).toBe('UNKNOWN');
  });

  it('counts operational states independently of financial status', () => {
    const portfolio = buildPortfolio({
      bots: [
        bot({ id: 'a', profitAllAbs: -100, health: { ...bot().health, status: 'degraded' } }),
        bot({ id: 'b', profitAllAbs: -10, health: { ...bot().health, status: 'critical' } }),
      ],
      currency: 'USDT',
      now: NOW,
    });

    expect(portfolio.financialStatus).toBe('LOSING');
    expect(portfolio.degradedCount).toBe(1);
    expect(portfolio.criticalCount).toBe(1);
    expect(portfolio.healthyCount).toBe(0);
  });
});