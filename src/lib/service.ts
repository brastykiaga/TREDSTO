import { HealthEngine } from '@/domain/health-engine';
import { buildInsights } from '@/domain/insights';
import { buildPortfolio } from '@/domain/portfolio';
import type { BotConfig, BotSummary, DashboardData } from '@/domain/types';
import { defaultCurrency, getBotConfigs } from './bots';
import { freqtrade, FreqtradeAuthError, FreqtradeError } from './freqtrade';
import { getDailyProfitAbs } from './sqlite';

/**
 * HealthEngine holds runtime state (firstSeenAt, failure counters) and must
 * survive across requests, so it is cached on globalThis (ADR-0005).
 */
const globalForHealth = globalThis as unknown as { __tredstoHealthEngine?: HealthEngine };
const healthEngine = globalForHealth.__tredstoHealthEngine ?? new HealthEngine();
globalForHealth.__tredstoHealthEngine = healthEngine;

export function getHealthEngine(): HealthEngine {
  return healthEngine;
}

function errorMessage(error: unknown): string {
  if (error instanceof FreqtradeError) return error.message;
  if (error instanceof Error) return error.message;
  return 'unknown error';
}

async function loadBot(bot: BotConfig, now: number): Promise<BotSummary> {
  const fetchedAt = new Date(now).toISOString();

  try {
    await freqtrade.ping(bot);
  } catch (error) {
    return {
      id: bot.id,
      name: bot.name,
      health: healthEngine.evaluate(bot.id, {
        reachable: false,
        running: false,
        lastProcessTs: null,
        now,
      }),
      botName: null,
      stakeCurrency: defaultCurrency(),
      openTrades: 0,
      profitAllAbs: null,
      profitAllPct: null,
      dailyProfitAbs: null,
      balanceTotal: null,
      dryRun: null,
      fetchedAt,
      errors: [errorMessage(error)],
    };
  }

  const [configResult, statusResult, balanceResult, profitResult, healthResult] =
    await Promise.allSettled([
      freqtrade.showConfig(bot),
      freqtrade.status(bot),
      freqtrade.balance(bot),
      freqtrade.profit(bot),
      freqtrade.health(bot),
    ]);

  const errors: string[] = [];
  if (configResult.status === 'rejected') errors.push(`config: ${errorMessage(configResult.reason)}`);
  if (statusResult.status === 'rejected') errors.push(`status: ${errorMessage(statusResult.reason)}`);
  if (balanceResult.status === 'rejected') errors.push(`balance: ${errorMessage(balanceResult.reason)}`);
  if (profitResult.status === 'rejected') errors.push(`profit: ${errorMessage(profitResult.reason)}`);

  const config = configResult.status === 'fulfilled' ? configResult.value : null;
  const trades = statusResult.status === 'fulfilled' ? statusResult.value : [];
  const balance = balanceResult.status === 'fulfilled' ? balanceResult.value : null;
  const profit = profitResult.status === 'fulfilled' ? profitResult.value : null;

  let lastProcessTs: number | null = null;
  if (healthResult.status === 'fulfilled') {
    const value = healthResult.value.last_process_ts ?? healthResult.value.last_process;
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) lastProcessTs = value;
  }

  const running = config?.state ? config.state === 'running' : true;

  const authenticationFailed = [
    configResult,
    statusResult,
    balanceResult,
    profitResult,
  ].some((result) => result.status === 'rejected' && result.reason instanceof FreqtradeAuthError);

  const health = healthEngine.evaluate(bot.id, {
    reachable: true,
    running: authenticationFailed ? false : running,
    lastProcessTs,
    authenticationFailed,
    now,
  });

  return {
    id: bot.id,
    name: bot.name,
    health,
    botName: config?.bot_name ?? null,
    stakeCurrency: config?.stake_currency ?? defaultCurrency(),
    openTrades: Array.isArray(trades) ? trades.length : 0,
    profitAllAbs: profit?.profit_all_coin ?? null,
    profitAllPct: profit?.profit_all_percent ?? null,
    dailyProfitAbs: getDailyProfitAbs(bot.dbPath, now),
    balanceTotal: typeof balance?.total === 'number' ? balance.total : null,
    dryRun: config?.dry_run ?? null,
    fetchedAt,
    errors,
  };
}

export async function loadDashboard(now = Date.now()): Promise<DashboardData> {
  const configs = getBotConfigs();
  const bots = await Promise.all(configs.map((bot) => loadBot(bot, now)));

  const currency = bots.find((bot) => bot.stakeCurrency)?.stakeCurrency ?? defaultCurrency();
  const portfolio = buildPortfolio({ bots, currency, now });
  const insights = buildInsights({ bots, portfolio });

  return { portfolio, bots, insights, fetchedAt: new Date(now).toISOString() };
}

export async function loadBotById(id: string, now = Date.now()): Promise<BotSummary | null> {
  const config = getBotConfigs().find((bot) => bot.id === id);
  if (!config) return null;
  return loadBot(config, now);
}