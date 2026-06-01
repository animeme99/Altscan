# AltIntel Build Plan And Stack

Version: 1.2-analysis
Date: 2026-05-05

## Stack

```text
Bun
TypeScript
React + Vite
Hono API
Redis or Valkey latest-state cache
Postgres durable small data
Docker Compose for backend VPS
Cloudflare Pages for web
Binance WebSocket primary
MEXC WebSocket fallback
SSE browser delivery first
```

## Routes

```text
/dashboard
/scanner
/market-lab
/analysis/:symbol
/watchlist-alerts
/journal
/settings/data-health
```

Compatibility routes remain as redirects only.

## Deployment Shape

```text
Cloudflare Pages:
apps/web static build

VPS Docker Compose:
api
worker
Valkey
Postgres
```

The production Compose file is `../../docker-compose.yml`.
The local development Compose file is `../../docker-compose.dev.yml`.
The deployment runbook is `../DEPLOYMENT_VPS.md`.

The VPS API binds to localhost and should be exposed through a reverse proxy:

```text
127.0.0.1:8787 -> https://api.your-domain.com
```

Cloudflare Pages must set:

```text
VITE_API_BASE_URL=https://api.your-domain.com
```

## API Contracts

```text
GET /api/dashboard
GET /api/scanner
GET /api/deep/token/:symbol
GET /api/deep/btc
GET /api/coin/:symbol            legacy compatibility
GET /api/market-lab
GET /api/news
GET /api/data-health
GET /api/config/public
GET /api/alerts
GET /api/journal
GET /api/stream/scanner
GET /api/stream/dashboard
```

## Build Phases

Phase 0: contracts, docs, mock data, endpoint registry, and monorepo boundaries.

Phase 1: full public read-only UI from mock/API contracts before live data.

Phase 2: stable API contracts, SSE streams, data health, and cache fallback.

Phase 3: Binance first, MEXC fallback, CoinGlass P0 derivatives after entitlement probe.

Phase 4: feature, score, risk, tradeability, manipulation, and explainable downgrade engines.

Phase 5: analytical alerts and forward signal outcome evaluation.

Phase 6: research-only AI thesis, critique, and synthesis.
