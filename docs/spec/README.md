# AltIntel Spec Docs

Version: 1.2-analysis
Date: 2026-05-05

Use `docs/spec/SOURCE_OF_TRUTH_INDEX.md` as the entry point. These docs are the durable product memory for future agents and implementation work.

## Product Summary

AltIntel is a public read-only crypto market intelligence terminal. It helps a human trader separate three layers:

```text
Opportunity: Is this asset worth attention?
Tradeability: Is the current entry clean enough?
Danger: Is this a trap, manipulation-like move, or no-trade setup?
```

## Current Product Surface

```text
/dashboard
/scanner
/market-lab
/analysis/:symbol
/watchlist-alerts
/journal
/settings/data-health
```

Legacy compatibility routes:

```text
/coin/:symbol -> /analysis/:symbol
/deep-dive -> /analysis/BTCUSDT
/deep-dive/btc -> /analysis/BTCUSDT
/deep-dive/token/:symbol -> /analysis/:symbol
```

## Canonical Files

| Path | Purpose |
|---|---|
| `SOURCE_OF_TRUTH_INDEX.md` | Reading order and product boundaries |
| `ALTINTEL_AGENT_DOCS.md` | Canonical consolidated product spec |
| `BUILD_PLAN_AND_STACK.md` | Stack, phases, API, deployment, testing |
| `PAGE_DASHBOARD_TERMINAL.md` | Dashboard market terminal spec |
| `PAGE_SCANNER.md` | Scanner opportunity/risk workflow |
| `PAGE_MARKET_LAB.md` | Whole-market research workspace |
| `PAGE_DEEP_ANALYSIS.md` | Adaptive one-asset analysis workspace |
| `PAGE_ALERTS.md` | Alert inbox, templates, watchlist buckets, and suspicious pump workflow |
| `PAGE_JOURNAL.md` | Signal outcomes, scanner quality, replay, and pattern library |
| `MANIPULATION_RISK_INTELLIGENCE.md` | Exit-liquidity and low-float pump layer |
| `RISK_TRADEABILITY_PLAYBOOK_INTELLIGENCE.md` | Opportunity, tradeability, danger, no-trade logic |
| `TRADEABILITY_AND_PLAYBOOK_INTELLIGENCE.md` | Market playbook and tradeability notes |
| `AGENT_TEAM_AND_COORDINATION.md` | Ownership and coordination rules |
