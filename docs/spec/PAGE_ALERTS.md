# Alerts / Watchlist Specification

Version: 1.0
Language: English

## Purpose

Alerts is the global risk and watchlist control room. It is public read-only in MVP mode and does not execute trades.

The page must answer:

```text
What changed?
Why did the alert fire?
How severe is it?
Which risk flags matter?
Where should the user investigate next?
Which watchlist bucket should this asset belong to?
```

## Core Contract

Endpoint:

```text
GET /api/alerts
```

Returns `AlertWorkflowSnapshot`:

```text
alerts
marketState
templates
watchlists
suspiciousPumps
sourceFreshness
```

## Required Modules

```text
Alert Inbox
Alert Detail
What Changed
Recommended Workflow
Source Freshness
Watchlist Buckets
Rule Template Library
Suspicious Pump Watchlist
```

## Required Alert Templates

```text
Score crosses 80
Action becomes BUY WATCH
Price enters entry zone
Retest confirmed
OI spike on low-float coin
Funding hot after pump
Orderbook depth collapse
Exit-Liquidity Risk > 80
Pump phase changed
X hype after price pump
```

## Watchlist Buckets

```text
Clean Opportunities
Early Heat
Squeeze Watch
Suspicious Pumps
Do Not Chase
Post-Dump Watch
```

## Product Rule

Danger-first alerts must outrank opportunity alerts. A high opportunity score cannot override poor tradeability, funding heat, depth collapse, or exit-liquidity risk.
