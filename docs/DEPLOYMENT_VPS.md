# AltIntel VPS Deployment

Version: 1.0
Date: 2026-05-05

AltIntel deployment is split into two parts:

```text
Cloudflare Pages:
React/Vite web app

VPS Docker Compose:
Hono API
Background worker
Valkey runtime cache
Postgres durable storage
```

The browser must only call the AltIntel API. Vendor keys such as CoinGlass stay on the VPS.

## VPS Services

| Service | Purpose | Public exposure |
|---|---|---|
| `api` | Public read-only API and SSE streams | Bound to `127.0.0.1:8787`; expose through reverse proxy |
| `worker` | Market data collector and cache writer | Private |
| `redis` | Valkey latest-state runtime cache | Private |
| `postgres` | Durable small data and future journals/alerts | Private |

## First Deploy

Install Docker and Docker Compose on the VPS, then clone the repository.

```bash
cp .env.production.example .env.production
```

Edit `.env.production`:

```text
WEB_ORIGIN=https://your-web-domain.com
API_BASE_URL=https://api.your-domain.com
VITE_API_BASE_URL=https://api.your-domain.com
POSTGRES_PASSWORD=<long random password>
COINGLASS_API_KEY=<server-side key>
FOLLOWIN_NEWS_URL=https://followin.io/vi?tab=recommended-news
```

Start the backend stack:

```bash
docker compose up -d --build
```

Check service health:

```bash
docker compose ps
docker compose logs -f api worker
curl http://127.0.0.1:8787/health
curl http://127.0.0.1:8787/api/data-health
```

## Reverse Proxy

Point `https://api.your-domain.com` to `127.0.0.1:8787`.

Example Caddy block:

```caddy
api.your-domain.com {
  reverse_proxy 127.0.0.1:8787
}
```

The Compose file intentionally binds the API to localhost only:

```text
127.0.0.1:8787:8787
```

Do not expose Postgres or Valkey to the public internet.

## Cloudflare Pages

Build command:

```bash
bun install --frozen-lockfile && bun run build:web
```

Build output:

```text
apps/web/dist
```

Required Pages environment variable:

```text
VITE_API_BASE_URL=https://api.your-domain.com
```

## Updates

Pull the new code and rebuild the backend image:

```bash
docker compose up -d --build
docker compose logs -f api worker
```

If only environment values changed:

```bash
docker compose up -d
```

## Local Dev Compose

The default `docker-compose.yml` is production-oriented. For local service development with bind mounts and dev commands:

```bash
docker compose -f docker-compose.dev.yml up
```

## Live Data Readiness

Before treating the product as live-ready, verify:

```text
1. /api/data-health shows Redis Runtime Cache ONLINE.
2. Binance Market Data is ONLINE.
3. MEXC Market Data is ONLINE or DEGRADED only as fallback.
4. CoinGlass P0 status is ONLINE or clearly marked PARTIAL/DEGRADED.
5. Followin Recommended News is ONLINE or clearly marked DEGRADED if the site rate-limits/needs JS rendering.
6. Web app uses the public API domain, not localhost.
```

Missing data must appear as degraded source badges, not fake certainty.

## Current Product Boundary

This deployment is for public read-only market intelligence:

```text
No exchange execution
No copy trading
No portfolio custody
No browser-side vendor API keys
AI research only after deterministic scoring is stable
```
