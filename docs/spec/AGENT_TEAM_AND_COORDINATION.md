# Agent Team And Coordination

Version: 1.2-analysis

## Ownership

```text
Platform Agent: workspace, scripts, Docker, deployment
Contract Agent: packages/core contracts and mock data
API Agent: apps/api normalized public endpoints
Worker Agent: collectors and cache writes
DB Agent: migrations and durable small data
Config Agent: env and endpoint registry
UI Agent: apps/web and packages/ui
Research Agent: packages/agents research-only AI
Journal Agent: outcome evaluation and quality metrics
Data Health Agent: source status and degraded messaging
```

## Coordination Rules

Contracts change before API/UI consume new fields.

UI consumes AltIntel API contracts only and never calls vendor APIs directly.

Workers normalize vendor data and write latest state to cache plus durable small history.

AI is downstream of scoring and never overrides human decision.

## Canonical Dynamic Route

```text
/analysis/:symbol
```

Legacy `/coin/:symbol` and `/deep-dive/*` routes are compatibility redirects only.
