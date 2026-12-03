import type { BotConfig } from '@/domain/types';

export class FreqtradeError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'FreqtradeError';
  }
}

/** The API is reachable but rejected the configured credentials. */
export class FreqtradeAuthError extends FreqtradeError {
  constructor(
    message: string,
    status: number,
  ) {
    super(message, status);
    this.name = 'FreqtradeAuthError';
  }
}

const DEFAULT_TIMEOUT_MS = 6000;

async function get<T>(bot: BotConfig, path: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const base = bot.url.replace(/\/+$/, '');
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (bot.username && bot.password) {
    headers.Authorization = `Basic ${Buffer.from(`${bot.username}:${bot.password}`).toString('base64')}`;
  }

  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'network error';
    throw new FreqtradeError(`Request to ${path} failed: ${message}`);
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new FreqtradeAuthError(
        `Request to ${path} was rejected (HTTP ${response.status}) — check the API username/password`,
        response.status,
      );
    }
    throw new FreqtradeError(`Request to ${path} returned HTTP ${response.status}`, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new FreqtradeError(`Request to ${path} returned invalid JSON`, response.status);
  }
}

export interface FreqtradePing {
  status: string;
}

export interface FreqtradeConfig {
  state?: string;
  bot_name?: string;
  stake_currency?: string;
  dry_run?: boolean;
  max_open_trades?: number;
  version?: string;
}

export interface FreqtradeTrade {
  trade_id: number;
  pair: string;
  is_open?: boolean;
  open_date?: string;
  close_date?: string | null;
  profit_abs?: number;
  profit_pct?: number;
  stake_amount?: number;
  amount?: number;
}

export interface FreqtradeBalance {
  total: number;
  symbol?: string;
  stake?: string;
  currencies?: Array<{ currency: string; free: number; balance: number; used: number }>;
}

export interface FreqtradeProfit {
  profit_closed_coin?: number;
  profit_closed_percent?: number;
  profit_all_coin?: number;
  profit_all_percent?: number;
  trade_count?: number;
  closed_trade_count?: number;
  winning_trades?: number;
  losing_trades?: number;
}

/** Optional endpoint; unavailable on older Freqtrade builds. */
export interface FreqtradeHealth {
  last_process_ts?: number;
  last_process?: number;
}

export const freqtrade = {
  ping: (bot: BotConfig) => get<FreqtradePing>(bot, '/api/v1/ping'),
  showConfig: (bot: BotConfig) => get<FreqtradeConfig>(bot, '/api/v1/show_config'),
  status: (bot: BotConfig) => get<FreqtradeTrade[]>(bot, '/api/v1/status'),
  balance: (bot: BotConfig) => get<FreqtradeBalance>(bot, '/api/v1/balance'),
  profit: (bot: BotConfig) => get<FreqtradeProfit>(bot, '/api/v1/profit'),
  health: (bot: BotConfig) => get<FreqtradeHealth>(bot, '/api/v1/health'),
};