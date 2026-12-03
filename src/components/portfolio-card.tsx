import type { Portfolio } from '@/domain/types';
import { cn, formatMoney, formatPercent } from '@/lib/utils';
import { Card } from './ui/card';

export function PortfolioCard({ portfolio }: { portfolio: Portfolio }) {
  const statusLabel =
    portfolio.financialStatus === 'PROFITABLE'
      ? 'PROFITABLE'
      : portfolio.financialStatus === 'LOSING'
        ? 'LOSING'
        : 'NO DATA';

  const statusTone =
    portfolio.financialStatus === 'PROFITABLE'
      ? 'text-emerald-400'
      : portfolio.financialStatus === 'LOSING'
        ? 'text-rose-400'
        : 'text-slate-400';

  return (
    <Card className="border-slate-700/60 bg-gradient-to-br from-panel to-slate-900">
      <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Am I making money?</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className={cn('text-3xl font-bold tracking-tight', statusTone)}>
          {formatPercent(portfolio.totalProfitPct)}
        </p>
        <p className={cn('text-lg font-semibold', statusTone)}>{statusLabel}</p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-black/20 p-3">
          <dt className="text-xs uppercase tracking-wide text-slate-500">Total P&amp;L</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {formatMoney(portfolio.totalProfitAbs, portfolio.currency)}
          </dd>
        </div>
        <div className="rounded-xl bg-black/20 p-3">
          <dt className="text-xs uppercase tracking-wide text-slate-500">Today</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {formatMoney(portfolio.dailyProfitAbs, portfolio.currency)}
          </dd>
        </div>
        <div className="rounded-xl bg-black/20 p-3">
          <dt className="text-xs uppercase tracking-wide text-slate-500">Balance</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {formatMoney(portfolio.balanceTotal, portfolio.currency)}
          </dd>
        </div>
        <div className="rounded-xl bg-black/20 p-3">
          <dt className="text-xs uppercase tracking-wide text-slate-500">Bots</dt>
          <dd className="mt-1 font-semibold text-slate-100">{portfolio.botCount}</dd>
        </div>
      </dl>
    </Card>
  );
}