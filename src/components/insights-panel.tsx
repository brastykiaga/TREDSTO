import type { Insight } from '@/domain/types';
import { Card } from './ui/card';

const tone: Record<Insight['severity'], string> = {
  critical: 'border-rose-500/40 bg-rose-500/10',
  warning: 'border-amber-500/40 bg-amber-500/10',
  info: 'border-sky-500/40 bg-sky-500/10',
};

const dot: Record<Insight['severity'], string> = {
  critical: 'bg-rose-400',
  warning: 'bg-amber-400',
  info: 'bg-sky-400',
};

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  return (
    <section aria-labelledby="insights-heading" className="mt-6">
      <h2 id="insights-heading" className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-500">
        Do I need to do anything?
      </h2>

      {insights.length === 0 ? (
        <Card className="text-sm text-slate-400">Nothing needs your attention.</Card>
      ) : (
        <ul className="space-y-2">
          {insights.map((insight) => (
            <li key={insight.id} className={`rounded-xl border p-3 ${tone[insight.severity]}`}>
              <div className="flex items-start gap-2">
                <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${dot[insight.severity]}`} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-100">{insight.title}</p>
                  <p className="mt-0.5 text-xs text-slate-300">{insight.detail}</p>
                  {insight.action ? (
                    <p className="mt-1 text-xs font-medium text-slate-200">{insight.action}</p>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}