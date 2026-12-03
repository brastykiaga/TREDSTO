'use client';

import { useEffect, useState } from 'react';
import { relativeTime } from '@/lib/utils';

export function Freshness({ fetchedAt, prefix = 'synced' }: { fetchedAt: string; prefix?: string }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((value) => value + 1), 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="text-xs text-slate-500" suppressHydrationWarning>
      {prefix} {relativeTime(fetchedAt)}
    </span>
  );
}