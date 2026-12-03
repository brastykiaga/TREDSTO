'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export function AutoRefresh({ intervalMs = 15000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    onVisibility();

    const id = setInterval(() => {
      if (document.hidden) return;
      setRefreshing(true);
      router.refresh();
      setTimeout(() => setRefreshing(false), 800);
    }, intervalMs);

    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [router, intervalMs]);

  return (
    <div className="flex items-center justify-center gap-3 py-6 text-xs text-slate-500">
      <button
        type="button"
        onClick={() => {
          setRefreshing(true);
          router.refresh();
          setTimeout(() => setRefreshing(false), 800);
        }}
        className="rounded-full border border-edge px-3 py-1 text-slate-300 transition hover:border-slate-500"
      >
        {refreshing ? 'Refreshing…' : 'Refresh'}
      </button>
      <span>{paused ? 'Auto-refresh paused' : `Auto-refresh every ${Math.round(intervalMs / 1000)}s`}</span>
    </div>
  );
}