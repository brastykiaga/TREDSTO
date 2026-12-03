import fs from 'node:fs';

type SqliteCtor = new (
  filename: string,
  options?: { readonly?: boolean; fileMustExist?: boolean },
) => {
  prepare: (sql: string) => { get: (...params: unknown[]) => unknown };
  close: () => void;
};

let cached: SqliteCtor | null | undefined;

/**
 * better-sqlite3 is a native dependency. Loading it lazily keeps the app
 * bootable (with daily P&L unavailable) if the binding cannot be resolved.
 */
function loadSqlite(): SqliteCtor | null {
  if (cached !== undefined) return cached;
  try {
    const mod = require('better-sqlite3');
    cached = (mod.default ?? mod) as SqliteCtor;
  } catch {
    cached = null;
  }
  return cached;
}

function utcDayStart(now: number): string {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  return start.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Sum of realised profit for trades closed since the start of the current UTC
 * day. Returns null when the database is missing or unreadable — callers must
 * treat null as "unknown", never as zero.
 */
export function getDailyProfitAbs(dbPath: string | undefined, now = Date.now()): number | null {
  if (!dbPath || !fs.existsSync(dbPath)) return null;

  const Sqlite = loadSqlite();
  if (!Sqlite) return null;

  let db: InstanceType<SqliteCtor> | null = null;
  try {
    db = new Sqlite(dbPath, { readonly: true, fileMustExist: true });
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(close_profit_abs), 0) AS profit
         FROM trades
         WHERE close_date IS NOT NULL AND close_date >= ?`,
      )
      .get(utcDayStart(now)) as { profit: number } | undefined;

    const value = row?.profit;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  } finally {
    try {
      db?.close();
    } catch {
      /* ignore close failures on a read-only handle */
    }
  }
}