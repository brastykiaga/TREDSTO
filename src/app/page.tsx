import { redirect } from 'next/navigation';
import { AutoRefresh } from '@/components/auto-refresh';
import { BotCard } from '@/components/bot-card';
import { Freshness } from '@/components/freshness';
import { InsightsPanel } from '@/components/insights-panel';
import { PortfolioCard } from '@/components/portfolio-card';
import type { HealthStatus } from '@/domain/types';
import { isAuthenticated } from '@/lib/session';
import { loadDashboard } from '@/lib/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const countTone: Record<HealthStatus, string> = {
  healthy: 'text-emerald-400',
  degraded: 'text-amber-400',
  critical: 'text-rose-400',
  starting: 'text-sky-400',
};

export default async function DashboardPage() {
  if (!isAuthenticated()) redirect('/login');

  let data: Awaited<ReturnType<typeof loadDashboard>> | null = null;
  let error: string | null = null;

  try {
    data = await loadDashboard();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Unknown error';
  }

  if (!data) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-xl font-bold">TREDSTO</h1>
        <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm">
          <p className="font-semibold text-rose-300">Could not load dashboard</p>
          <p className="mt-1 text-rose-200/80">{error}</p>
        </div>
      </main>
    );
  }

  const counts: Array<{ status: HealthStatus; label: string; value: number }> = [
    { status: 'healthy', label: 'Healthy', value: data.portfolio.healthyCount },
    { status: 'degraded', label: 'Degraded', value: data.portfolio.degradedCount },
    { status: 'critical', label: 'Critical', value: data.portfolio.criticalCount },
    { status: 'starting', label: 'Starting', value: data.portfolio.startingCount },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-10 pt-6">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">TREDSTO</h1>
          <p className="text-xs text-slate-500">Know your bots. Know your money.</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Freshness fetchedAt={data.fetchedAt} />
          <a href="/api/logout" className="text-[11px] text-slate-500 hover:text-slate-300">
            Sign out
          </a>
        </div>
      </header>

      <PortfolioCard portfolio={data.portfolio} />

      <section aria-labelledby="ops-heading" className="mt-4">
        <h2 id="ops-heading" className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Are my bots healthy?
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {counts.map(({ status, label, value }) => (
            <div key={status} className="rounded-xl border border-edge bg-panel p-3 text-center">
              <p className={`text-2xl font-bold ${countTone[status]}`}>{value}</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <InsightsPanel insights={data.insights} />

      <section aria-labelledby="bots-heading" className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="bots-heading" className="text-sm font-semibold uppercase tracking-widest text-slate-500">
            Bots
          </h2>
          <span className="text-xs text-slate-500">{data.bots.length} configured</span>
        </div>

        {data.bots.length === 0 ? (
          <div className="rounded-xl border border-edge bg-panel p-4 text-sm text-slate-400">
            <p className="font-medium text-slate-200">No bots configured</p>
            <p className="mt-1">
              Set <code className="rounded bg-panelAlt px-1">FREQTRADE_BOTS</code> (JSON array) or the
              single-bot <code className="rounded bg-panelAlt px-1">FREQTRADE_URL</code> variables, then restart
              TREDSTO.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.bots.map((bot) => (
              <BotCard key={bot.id} bot={bot} />
            ))}
          </div>
        )}
      </section>

      <AutoRefresh />
    </main>
  );
}