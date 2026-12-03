import { redirect } from 'next/navigation';
import { getAuthConfig } from '@/lib/auth';
import { isAuthenticated } from '@/lib/session';

export const dynamic = 'force-dynamic';

const messages: Record<string, string> = {
  '1': 'Incorrect username or password.',
  throttled: 'Too many attempts. Try again in a few minutes.',
};

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  if (isAuthenticated()) redirect('/');

  const configured = getAuthConfig() !== null;
  const error = searchParams.error ? messages[searchParams.error] : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-4">
      <h1 className="text-2xl font-bold tracking-tight">TREDSTO</h1>
      <p className="mt-1 text-xs text-slate-500">Trading Operations Center</p>

      <form action="/api/login" method="post" className="mt-6 space-y-3 rounded-2xl border border-edge bg-panel p-4">
        <label className="block text-xs font-medium uppercase tracking-wide text-slate-400">
          Username
          <input
            name="username"
            autoComplete="username"
            required
            className="mt-1 w-full rounded-lg border border-edge bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500"
          />
        </label>
        <label className="block text-xs font-medium uppercase tracking-wide text-slate-400">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-1 w-full rounded-lg border border-edge bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-slate-500"
          />
        </label>

        {error ? <p className="text-xs text-rose-400">{error}</p> : null}
        {!configured ? (
          <p className="text-xs text-amber-400">
            No password is configured; any credentials are accepted. Set TREDSTO_AUTH_PASSWORD.
          </p>
        ) : null}

        <button
          type="submit"
          className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          Sign in
        </button>
      </form>

      <p className="mt-4 text-[11px] text-slate-600">
        Single operator account. Sessions expire after 7 days.
      </p>
    </main>
  );
}