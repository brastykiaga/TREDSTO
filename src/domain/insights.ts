import type { BotSummary, Insight, Portfolio } from './types';

interface InsightInput {
  bots: BotSummary[];
  portfolio: Portfolio;
  stale?: boolean;
}

function pct(value: number | null): string {
  if (value === null) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

function money(value: number | null, currency: string): string {
  if (value === null) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)} ${currency}`;
}

/**
 * Actionable insights answer "do I need to do anything?".
 *
 * ADR-0003: a bot with no open trades while its heartbeat is healthy produces
 * no warning — idle trading is not a fault.
 */
export function buildInsights({ bots, portfolio, stale = false }: InsightInput): Insight[] {
  const insights: Insight[] = [];

  for (const bot of bots) {
    switch (bot.health.status) {
      case 'critical':
        insights.push({
          id: `bot-critical-${bot.id}`,
          severity: 'critical',
          title: `${bot.name} is critical`,
          detail: bot.health.reason,
          botId: bot.id,
          action: bot.health.reason.startsWith('Authentication failed')
            ? 'Verify api_server.username and api_server.password in the Freqtrade config.'
            : bot.health.reachable
              ? 'Check the bot process and its logs.'
              : 'Verify the container is running and the API URL is reachable.',
        });
        break;
      case 'degraded':
        insights.push({
          id: `bot-degraded-${bot.id}`,
          severity: 'warning',
          title: `${bot.name} is degraded`,
          detail: bot.health.reason,
          botId: bot.id,
          action: 'Monitor; the processing loop is slower than expected.',
        });
        break;
      case 'starting':
        insights.push({
          id: `bot-starting-${bot.id}`,
          severity: 'info',
          title: `${bot.name} is starting`,
          detail: bot.health.reason,
          botId: bot.id,
        });
        break;
      default:
        break;
    }

    if (bot.errors.length > 0) {
      insights.push({
        id: `bot-data-${bot.id}`,
        severity: 'warning',
        title: `${bot.name} data is partial`,
        detail: bot.errors.join('; '),
        botId: bot.id,
      });
    }
  }

  if (portfolio.financialStatus === 'LOSING') {
    insights.push({
      id: 'portfolio-losing',
      severity: 'warning',
      title: 'Portfolio is losing money',
      detail: `Total P&L ${money(portfolio.totalProfitAbs, portfolio.currency)} (${pct(portfolio.totalProfitPct)}).`,
      action: 'Review strategy performance before increasing exposure.',
    });
  }

  if (portfolio.criticalCount === 0 && portfolio.degradedCount === 0 && bots.length > 0) {
    insights.push({
      id: 'ops-all-clear',
      severity: 'info',
      title: 'All bots healthy',
      detail: 'Every reachable bot is processing on schedule.',
    });
  }

  const openTrades = bots.reduce((sum, bot) => sum + bot.openTrades, 0);
  if (bots.length > 0 && openTrades === 0 && portfolio.healthyCount > 0) {
    insights.push({
      id: 'no-open-trades',
      severity: 'info',
      title: 'No open positions',
      detail: 'Bots are idle but processing normally — this is not a health issue.',
    });
  }

  if (stale) {
    insights.push({
      id: 'data-stale',
      severity: 'warning',
      title: 'Data may be stale',
      detail: 'The most recent fetch is older than the refresh window.',
      action: 'Pull to refresh or check network connectivity.',
    });
  }

  if (bots.length === 0) {
    insights.push({
      id: 'no-bots',
      severity: 'warning',
      title: 'No bots configured',
      detail: 'Set the FREQTRADE_BOTS environment variable to register bots.',
      action: 'Add at least one bot configuration and restart TREDSTO.',
    });
  }

  const order = { critical: 0, warning: 1, info: 2 } as const;
  return insights.sort((a, b) => order[a.severity] - order[b.severity]);
}