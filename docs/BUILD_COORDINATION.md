# AltIntel Build Coordination

Source of truth entry point: `docs/spec/SOURCE_OF_TRUTH_INDEX.md`.

Canonical product specification: `docs/spec/ALTINTEL_AGENT_DOCS.md`.

This repository implements the product with UI mock first. Contracts live in `packages/core`; every app consumes those contracts instead of inventing local shapes.

## Current Implementation Scope

Implemented in this pass:

- Bun workspace and monorepo layout.
- Shared TypeScript contracts for market snapshots, scanner rows, Deep Analysis, scores, risks, data health, alerts, journal, and research agent thesis.
- Mock fixtures for all primary MVP screens.
- Hono API with stable mock endpoints and SSE streams.
- Worker adapter stubs with Binance primary and MEXC fallback contract.
- Redis key design, TTL defaults, and Postgres migration foundation.
- Mobile-first React/Vite web app with Cohere-inspired dark research-terminal design.
- Live-cache bridge: worker writes scanner/dashboard/source snapshots, API reads cache first, UI falls back safely.
- Binance REST reconciliation baseline with MEXC warm fallback.
- CoinGlass server-side key probe for Data Health.

Deferred:

- Binance/MEXC WebSocket streaming collector.
- CoinGlass P0 derivatives collectors beyond entitlement probe.
- Deterministic scoring engine fed by live features.
- AI research orchestration against top candidates.
- Public deployment and rate limiting.

## Ownership Rules

Platform Agent owns workspace shape, runtime scripts, Docker Compose, env conventions, and deployment notes.

Contract Agent owns `packages/core`. New fields must be added there before API or UI consume them.

API Agent owns `apps/api`. API returns normalized contracts only and does not call vendor APIs directly.

Worker Agent owns `apps/worker`. Workers collect, normalize, and write latest state. Workers do not edit UI.

DB Agent owns `packages/db` and migrations. Durable storage is intentionally small.

Config Agent owns `packages/config`, public/runtime config, and endpoint registry defaults.

UI Agent owns `apps/web` and `packages/ui`. UI reads API contracts and can fall back to mock fixtures.

Research Agent owns `packages/agents`. AI output is schema-validated, fails closed, and is research-only.

## Integration Boundaries

- Browser never calls Binance, MEXC, CoinGlass, macro, catalyst, or LLM providers directly.
- API reads cached/latest normalized data and serves public read-only responses.
- Workers write normalized market state to Redis and short history to Postgres.
- Scoring consumes normalized features only.
- AI consumes top candidates, score breakdowns, risk flags, source freshness, and recent context.
- Risk and data quality can lower confidence or action labels, but they do not perform account actions.

## API Contracts

Implemented endpoints:

- `GET /api/dashboard`
- `GET /api/scanner`
- `GET /api/deep/token/:symbol`
- `GET /api/deep/btc`
- `GET /api/coin/:symbol`
- `GET /api/market-lab`
- `GET /api/data-health`
- `GET /api/config/public`
- `GET /api/alerts`
- `GET /api/journal`
- `GET /api/stream/scanner`
- `GET /api/stream/dashboard`

## Runtime Defaults

- Frontend: `apps/web`, Vite on port `5173`.
- API: `apps/api`, Hono on port `4000` locally.
- Worker: `apps/worker`, mock mode by default.
- Cache: Redis or Valkey.
- Local fallback cache: `.tmp/runtime-cache`.
- Durable small data: Postgres.
- Realtime browser delivery: SSE first.
- Market data: Binance primary, MEXC fallback.

## Public MVP Product Surface

- `/dashboard`
- `/scanner`
- `/analysis/:symbol`
- `/market-lab`
- `/watchlist-alerts`
- `/journal`
- `/settings/data-health`

The MVP is public read-only. Watchlist, alerts, and journal are demo/global surfaces until user accounts are introduced. Legacy `/coin/:symbol` and `/deep-dive/*` routes redirect to `/analysis/:symbol`.

