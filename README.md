# TREDSTO

**Trading Operations Center** — Know your bots. Know your money.

A read-only, mobile-first supervisor for one or many [Freqtrade](https://www.freqtrade.io/) bots. It answers three questions in under five seconds:

1. **Am I making money?** — Portfolio financial status (`PROFITABLE` / `LOSING`) with total and daily P&L.
2. **Are my bots healthy?** — Operational status (`STARTING` / `HEALTHY` / `DEGRADED` / `CRITICAL`) per bot.
3. **Do I need to do anything?** — Actionable insights and degraded/critical alerts.

TREDSTO never trades, never writes to Freqtrade, and never modifies the SQLite database.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router, TypeScript) |
| Styling | Tailwind CSS + shadcn-style UI primitives |
| Bot API | Freqtrade REST `/api/v1/*` |
| Trade history | SQLite via `better-sqlite3` opened `{ readonly: true }` |
| Deployment | Single Docker container sharing network + volumes with Freqtrade |
| Mobile | PWA (`manifest.json`, standalone display) |

## Quick start

```bash
npm install
cp .env.example .env      # then edit
npm run dev               # http://localhost:3000
```

### Configuration

Register bots either as a JSON array:

```bash
FREQTRADE_BOTS='[{"id":"momentum","name":"Momentum","url":"http://freqtrade:8080","username":"freqtrader","password":"secret","dbPath":"/freqtrade/user_data/tradesv3.sqlite"}]'
```

or with the single-bot fallback variables:

```bash
FREQTRADE_URL=http://freqtrade:8080
FREQTRADE_USERNAME=freqtrader
FREQTRADE_PASSWORD=secret
FREQTRADE_DB_PATH=/freqtrade/user_data/tradesv3.sqlite
FREQTRADE_STAKE_CURRENCY=USDT
```

`dbPath` is optional. Without it daily P&L shows as `—`; health is unaffected.

## Access control

TREDSTO is single-operator, not multi-user. Set a shared credential to enable the login gate:

```bash
TREDSTO_AUTH_USER=operator
TREDSTO_AUTH_PASSWORD=<strong password>
TREDSTO_AUTH_SECRET=<random hex>   # optional; derived from the password when omitted
```

- Unauthenticated page requests redirect to `/login`; API requests return `401`.
- Sessions are HMAC-signed, `HttpOnly`, `SameSite=Lax` cookies valid for 7 days.
- Sign out via the link in the header (`/api/logout`).
- Login attempts are throttled to 5 per 5 minutes per client address.
- Leaving `TREDSTO_AUTH_PASSWORD` empty disables the gate (default).

Basic auth is **not** used, and credentials are never baked into the client bundle — the check runs in Node route handlers and server components.

## Run as a Windows service (boot persistence)

`scripts/start-tredsto.ps1` loads `.env.local`, starts the standalone server on `0.0.0.0:3100`, and restarts it if it exits. Register it once in an elevated shell:

```powershell
$action  = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "H:\_MyProjects\TREDSTO\scripts\start-tredsto.ps1"'
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName 'TREDSTO' -Action $action -Trigger $trigger -Principal $principal -Force
```

Logs go to `logs/tredsto.log` (rotated at 5 MB).

**Deploying a new build:** stop the task first (`Stop-ScheduledTask -TaskName TREDSTO`) — the running server locks `.next` and blocks `next build` — then rebuild, copy `.next/static` and `public` into `.next/standalone`, and start the task again.

## Docker

TREDSTO joins the existing Freqtrade compose network and mounts `user_data` read-only:

```bash
docker compose up -d --build
```

Set `FREQTRADE_NETWORK` if your Freqtrade network is not `freqtrade_default`.

## Health model (ADR-0003 / ADR-0004 / ADR-0005)

Health depends **only** on API reachability, the bot's operational state, and processing-loop cadence. Trading activity is never an input — zero trades in a quiet market is healthy.

| Heartbeat age (`last_process_ts`) | State |
| --- | --- |
| `< 60 s` | `healthy` |
| `60 s – 180 s` | `degraded` |
| `> 180 s` | `critical` |

Additional rules:

- API unreachable → `critical` (consecutive failures tracked).
- Bot stopped (`state: stopped`) → `critical`.
- Reachable + running but no heartbeat yet → `starting` for a 30 s grace period, then `critical`.
- Negative clock skew is clamped with `Math.max(0, Date.now() - last_process_ts * 1000)`.

All runtime state (`firstSeenAt`, failure counters) lives in `HealthEngine` (`src/domain/health-engine.ts`) — never in route handlers.

## API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/dashboard` | Portfolio + bots + insights in one payload |
| `GET /api/bots` | Bot summaries |
| `GET /api/bots/[id]` | Single bot detail |
| `GET /api/insights` | Actionable insights |
| `GET /api/health` | Liveness of TREDSTO itself |

Every response is `Cache-Control: no-store`; the UI shows `fetchedAt` freshness on each view.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # production server
npm run lint       # next lint
npm run typecheck  # tsc --noEmit
npm test           # jest domain tests
```

## Layout

```
src/
  domain/          # pure business logic: types, HealthEngine, portfolio, insights
  lib/             # Freqtrade client, read-only SQLite, bot registry, aggregation
  app/             # App Router pages + API routes
  components/      # mobile-first UI primitives and cards
```

## Out of scope (by design)

No multi-user auth or OAuth (a single operator login is supported), no PostgreSQL/Redis, no background collectors, no notifications, no AI recommendations, no extra dashboards.