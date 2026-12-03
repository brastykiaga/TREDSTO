import Link from 'next/link';
import type { BotSummary } from '@/domain/types';
import { formatMoney } from '@/lib/utils';
import { Card } from './ui/card';
import { Freshness } from './freshness';
import { StatusPill } from './status-pill';

export function BotCard({ bot }: { bot: BotSummary }) {
  return (
    <Link href={`/bots/${encodeURIComponent(bot.id)}`} className="block focus:outline-none">
      <Card className="transition hover:border-slate-500/60 active:scale-[0.99]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-slate-100">{bot.name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{bot.botName ?? bot.id}</p>
          </div>
          <StatusPill status={bot.health.status} />
        </div>

        <p className="mt-3 line-clamp-2 text-xs text-slate-400">{bot.health.reason}</p>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-black/20 p-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Open</p>
            <p className="text-sm font-semibold text-slate-200">{bot.openTrades}</p>
          </div>
          <div className="rounded-lg bg-black/20 p-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Total</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatMoney(bot.profitAllAbs, bot.stakeCurrency)}
            </p>
          </div>
          <div className="rounded-lg bg-black/20 p-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Today</p>
            <p className="text-sm font-semibold text-slate-200">
              {formatMoney(bot.dailyProfitAbs, bot.stakeCurrency)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <Freshness fetchedAt={bot.fetchedAt} />
          {bot.errors.length > 0 ? (
            <span className="text-[11px] font-medium text-amber-400">partial data</span>
          ) : null}
        </div>
      </Card>
    </Link>
  );
}