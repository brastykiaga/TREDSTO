import type { BotSummary, FinancialStatus, Portfolio } from './types';

export interface PortfolioInput {
  bots: BotSummary[];
  currency: string;
  now?: number;
}

/**
 * Portfolio is purely financial (ADR-0003 separation): profitability is never
 * derived from bot health, and health is never derived from P&L.
 */
export function buildPortfolio({ bots, currency, now = Date.now() }: PortfolioInput): Portfolio {
  const reachable = bots.filter((bot) => bot.health.reachable);

  const profits = reachable
    .map((bot) => bot.profitAllAbs)
    .filter((value): value is number => value !== null);
  const totalProfitAbs = profits.length ? profits.reduce((a, b) => a + b, 0) : null;

  const balances = bots
    .map((bot) => bot.balanceTotal)
    .filter((value): value is number => value !== null);
  const balanceTotal = balances.length ? balances.reduce((a, b) => a + b, 0) : null;

  const percentages = reachable
    .map((bot) => bot.profitAllPct)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  const totalProfitPct = percentages.length
    ? percentages.reduce((a, b) => a + b, 0) / percentages.length
    : totalProfitAbs !== null && balanceTotal !== null && balanceTotal > 0
      ? (totalProfitAbs / balanceTotal) * 100
      : null;

  const dailyValues = bots
    .map((bot) => bot.dailyProfitAbs)
    .filter((value): value is number => value !== null);
  const dailyProfitAbs = dailyValues.length ? dailyValues.reduce((a, b) => a + b, 0) : null;

  let financialStatus: FinancialStatus = 'UNKNOWN';
  if (totalProfitAbs !== null) {
    financialStatus = totalProfitAbs >= 0 ? 'PROFITABLE' : 'LOSING';
  }

  return {
    financialStatus,
    totalProfitAbs,
    totalProfitPct,
    dailyProfitAbs,
    balanceTotal,
    currency,
    botCount: bots.length,
    healthyCount: bots.filter((b) => b.health.status === 'healthy').length,
    degradedCount: bots.filter((b) => b.health.status === 'degraded').length,
    criticalCount: bots.filter((b) => b.health.status === 'critical').length,
    startingCount: bots.filter((b) => b.health.status === 'starting').length,
    fetchedAt: new Date(now).toISOString(),
  };
}