export type HealthStatus = 'starting' | 'healthy' | 'degraded' | 'critical';

export type FinancialStatus = 'PROFITABLE' | 'LOSING' | 'UNKNOWN';

export interface BotConfig {
  id: string;
  name: string;
  /** Freqtrade REST base URL, e.g. http://freqtrade:8080 */
  url: string;
  username?: string;
  password?: string;
  /** Absolute path to the bot's SQLite trade database (read-only). */
  dbPath?: string;
}

export interface BotHealth {
  status: HealthStatus;
  reachable: boolean;
  running: boolean;
  /** Unix seconds as reported by Freqtrade. */
  lastProcessTs: number | null;
  /** Clamped, non-negative heartbeat age in ms. */
  heartbeatAgeMs: number | null;
  consecutiveFailures: number;
  reason: string;
}

export interface BotSummary {
  id: string;
  name: string;
  health: BotHealth;
  botName: string | null;
  stakeCurrency: string;
  openTrades: number;
  /** null when the profit endpoint could not be read — never silently zero. */
  profitAllAbs: number | null;
  profitAllPct: number | null;
  dailyProfitAbs: number | null;
  balanceTotal: number | null;
  dryRun: boolean | null;
  fetchedAt: string;
  errors: string[];
}

export interface Portfolio {
  financialStatus: FinancialStatus;
  /** null when no bot reported financial data. */
  totalProfitAbs: number | null;
  totalProfitPct: number | null;
  dailyProfitAbs: number | null;
  balanceTotal: number | null;
  currency: string;
  botCount: number;
  healthyCount: number;
  degradedCount: number;
  criticalCount: number;
  startingCount: number;
  fetchedAt: string;
}

export type InsightSeverity = 'info' | 'warning' | 'critical';

export interface Insight {
  id: string;
  severity: InsightSeverity;
  title: string;
  detail: string;
  botId?: string;
  action?: string;
}

export interface DashboardData {
  portfolio: Portfolio;
  bots: BotSummary[];
  insights: Insight[];
  fetchedAt: string;
}