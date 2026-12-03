import { z } from 'zod';
import type { BotConfig } from '@/domain/types';

const BotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  url: z.string().min(1),
  username: z.string().optional(),
  password: z.string().optional(),
  dbPath: z.string().optional(),
});

const BotsSchema = z.array(BotSchema);

/**
 * Bot registry. `FREQTRADE_BOTS` holds a JSON array; otherwise a single bot is
 * built from the FREQTRADE_* variables.
 */
export function getBotConfigs(env: NodeJS.ProcessEnv = process.env): BotConfig[] {
  const raw = env.FREQTRADE_BOTS;
  if (raw && raw.trim().length > 0) {
    try {
      const parsed = BotsSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
      console.warn('[tredsto] FREQTRADE_BOTS failed validation; falling back to single-bot config');
    } catch {
      console.warn('[tredsto] FREQTRADE_BOTS is not valid JSON; falling back to single-bot config');
    }
  }

  const url = env.FREQTRADE_URL;
  if (!url) return [];

  return [
    {
      id: env.FREQTRADE_BOT_ID ?? 'default',
      name: env.FREQTRADE_BOT_NAME ?? 'Freqtrade',
      url,
      username: env.FREQTRADE_USERNAME,
      password: env.FREQTRADE_PASSWORD,
      dbPath: env.FREQTRADE_DB_PATH,
    },
  ];
}

export function defaultCurrency(env: NodeJS.ProcessEnv = process.env): string {
  return env.FREQTRADE_STAKE_CURRENCY ?? 'USDT';
}