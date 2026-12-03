import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Freshness } from '@/components/freshness';
import { StatusPill } from '@/components/status-pill';
import { Card } from '@/components/ui/card';
import { isAuthenticated } from '@/lib/session';
import { loadBotById } from '@/lib/service';
import { formatMoney, formatPercent } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function heartbeatLabel(ageMs: number | null): string {
  if (ageMs === null) return '—';
  const seconds = Math.round(ageMs / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s ago`;
}

export default async function BotDetailPage({ params }: { params: { id: string } }) {
  if (!isAuthenticated()) redirect('/login');

  const bot = await loadBotById(params.id);
  if (!bot) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6">
      <div className="mb-4 flex items-center justify-between">
        <Link href="/" className="text-xs font-medium text-slate-400 hover:text-slate-200">
          ← Dashboard
        </Link>
        <Freshness fetchedAt={bot.fetchedAt} />
      </div>

      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight">{bot.name}</h1>
          <p className="truncate text-xs text-slate-500">{bot.botName ?? bot.id}</p>
        </div>
        <StatusPill status={bot.health.status} />
      </header>

      <Card>
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Operational status</p>
        <p className="mt-1 text-sm text-slate-200">{bot.health.reason}</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-slate-500">API reachable</dt>
            <dd className="mt-0.5 font-medium text-slate-200">{bot.health.reachable ? 'Yes' : 'No'}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-slate-500">Bot running</dt>
            <dd className="mt-0.5 font-medium text-slate-200">{bot.health.running ? 'Yes' : 'No'}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-slate-500">Heartbeat age</dt>
            <dd className="mt-0.5 font-medium text-slate-200">{heartbeatLabel(bot.health.heartbeatAgeMs)}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-slate-500">Consecutive failures</dt>
            <dd className="mt-0.5 font-medium text-slate-200">{bot.health.consecutiveFailures}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-3">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Financials</p>
        <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-xs text-slate-500">Total P&amp;L</dt>
            <dd className="mt-0.5 font-semibold">{formatMoney(bot.profitAllAbs, bot.stakeCurrency)}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-xs text-slate-500">Total %</dt>
            <dd className="mt-0.5 font-semibold">{formatPercent(bot.profitAllPct)}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-xs text-slate-500">Today</dt>
            <dd className="mt-0.5 font-semibold">{formatMoney(bot.dailyProfitAbs, bot.stakeCurrency)}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-xs text-slate-500">Open trades</dt>
            <dd className="mt-0.5 font-semibold">{bot.openTrades}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-xs text-slate-500">Balance</dt>
            <dd className="mt-0.5 font-semibold">{formatMoney(bot.balanceTotal, bot.stakeCurrency)}</dd>
          </div>
          <div className="rounded-lg bg-panelAlt p-2">
            <dt className="text-xs text-slate-500">Mode</dt>
            <dd className="mt-0.5 font-semibold">
              {bot.dryRun === null ? '—' : bot.dryRun ? 'Dry run' : 'Live'}
            </dd>
          </div>
        </dl>
      </Card>

      {bot.errors.length > 0 ? (
        <Card className="mt-3 border-amber-500/40 bg-amber-500/10">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Partial data</p>
          <ul className="mt-2 space-y-1 text-xs text-amber-100/90">
            {bot.errors.map((message) => (
              <li key={message}>• {message}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <p className="mt-4 text-center text-[11px] text-slate-600">
        Health reflects processing activity only (ADR-0003).
      </p>
    </main>
  );
}