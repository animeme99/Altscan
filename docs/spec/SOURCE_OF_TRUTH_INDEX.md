# AltIntel Source Of Truth Index

Version: 1.2-analysis
Date: 2026-05-05
Language: English

This folder is the durable product memory for AltIntel. Future product changes should update these files first, then implementation should follow the contracts and page specs here.

## Reading Order For Agents

1. `SOURCE_OF_TRUTH_INDEX.md`
2. `ALTINTEL_AGENT_DOCS.md`
3. `BUILD_PLAN_AND_STACK.md`
4. `AGENT_TEAM_AND_COORDINATION.md`
5. Page spec for the area being edited:
   - `PAGE_DASHBOARD_TERMINAL.md`
   - `PAGE_SCANNER.md`
   - `PAGE_MARKET_LAB.md`
   - `PAGE_DEEP_ANALYSIS.md`
   - `PAGE_ALERTS.md`
   - `PAGE_JOURNAL.md`
6. Intelligence layer specs:
   - `MANIPULATION_RISK_INTELLIGENCE.md`
   - `TRADEABILITY_AND_PLAYBOOK_INTELLIGENCE.md`
   - `RISK_TRADEABILITY_PLAYBOOK_INTELLIGENCE.md`
7. `../config/coinglass_endpoint_registry.yml`
8. `../DEPLOYMENT_VPS.md` for deploy/runtime work
9. `../BUILD_COORDINATION.md` for implementation work

## Canonical Docs

| File | Purpose |
|---|---|
| `ALTINTEL_AGENT_DOCS.md` | Main canonical product and agent specification |
| `BUILD_PLAN_AND_STACK.md` | Full stack, deployment, build phases, and implementation order |
| `AGENT_TEAM_AND_COORDINATION.md` | Research agent team, sub-agent ownership, coordination rules |
| `PAGE_DASHBOARD_TERMINAL.md` | Dashboard / market terminal UI wireframe and component contract |
| `PAGE_SCANNER.md` | Scanner / altcoin opportunity scanner UI wireframe and behavior |
| `PAGE_MARKET_LAB.md` | Market Lab / deep market intelligence workspace |
| `PAGE_DEEP_ANALYSIS.md` | One-route adaptive BTC/token deep analysis workspace |
| `PAGE_ALERTS.md` | Alerts / watchlist workflow and rule template contract |
| `PAGE_JOURNAL.md` | Signal outcome, scanner quality, replay, and pattern library contract |
| `MANIPULATION_RISK_INTELLIGENCE.md` | Low-float pump and exit-liquidity risk layer |
| `TRADEABILITY_AND_PLAYBOOK_INTELLIGENCE.md` | Tradeability, playbook, no-trade, contradiction, session, and quality layer |
| `RISK_TRADEABILITY_PLAYBOOK_INTELLIGENCE.md` | Consolidated cross-page danger, tradeability, and workflow spec |
| `../DEPLOYMENT_VPS.md` | VPS backend deployment, reverse proxy, Cloudflare Pages, and live-readiness checks |

## Product Direction

AltIntel is not a simple coin pump scanner. It is a public read-only, mobile-first market intelligence terminal that helps a human trader answer:

```text
1. Is the market tradable?
2. Which coins are strong and why?
3. Is the current entry clean or late?
4. Is strength organic or manipulation-like?
5. What should be watched, avoided, or investigated?
```

The product should always separate:

```text
Opportunity:
Is this coin worth attention?

Tradeability:
Is the current entry clean enough to act on?

Danger:
Is the user at risk of becoming exit liquidity?
```

## Hard Product Boundaries

AltIntel is analysis software. Humans make final decisions.

Do not add:

```text
exchange order execution
portfolio management
copy trading
smart-money tracking
deep onchain analytics
```

Do not let any agent or UI produce a final buy/sell command. Use action labels such as `WAIT_RETEST`, `WATCH_ONLY`, `DO_NOT_CHASE`, and `AVOID_EXIT_LIQUIDITY_RISK`.

## Core Routes

```text
/dashboard
/scanner
/analysis/:symbol
/market-lab
/watchlist-alerts
/journal
/settings/data-health
```

Legacy compatibility routes:

```text
/coin/:symbol
/deep-dive
/deep-dive/btc
/deep-dive/token/:symbol
```

## Current Stack

```text
Bun
TypeScript
React + Vite
Hono API
Redis or Valkey cache
Postgres durable storage
Docker Compose for VPS backend
Cloudflare Pages for web
Binance WebSocket primary
MEXC WebSocket fallback
SSE from API to browser
```

## Implementation Principle

Use UI mock first, stable contracts second, real collectors third, deterministic scoring fourth, AI research agents last.

No UI should call vendor APIs directly. The browser consumes AltIntel API contracts only.
