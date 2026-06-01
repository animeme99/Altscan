# AltIntel Canonical Agent Docs

Version: 1.2-analysis
Date: 2026-05-05
Language: English

## Product Definition

AltIntel is not a top-gainers table and not an execution product. It is a public read-only market intelligence terminal for Binance-centric crypto analysis.

The product must help a trader answer:

```text
1. Is the market tradable?
2. Which coins are strong and why?
3. Is current entry clean or late?
4. Is strength organic or manipulation-like?
5. What should be watched, avoided, or investigated?
```

Humans make all final decisions. Do not add portfolio management, copy trading, exchange execution, deep smart-money/onchain tracking, or autonomous buy/sell commands.

## Core Information Architecture

```text
/dashboard             Fast market monitoring
/scanner               Multi-factor altcoin opportunity discovery
/market-lab            Whole-market research workspace
/analysis/:symbol      Adaptive single-asset deep analysis
/watchlist-alerts      Global alert inbox and watchlist buckets
/journal               Signal outcome and scanner quality review
/settings/data-health  Source freshness and runtime trust
```

Legacy routes redirect to canonical analysis:

```text
/coin/:symbol -> /analysis/:symbol
/deep-dive/btc -> /analysis/BTCUSDT
/deep-dive/token/:symbol -> /analysis/:symbol
```

## Page Boundaries

Dashboard answers what is happening now. It surfaces regime, breadth, sector leadership, hot coins, manipulation risk, macro risk, catalysts, and top avoid reasons.

Scanner answers what to watch or avoid. It ranks candidates by opportunity, tradeability, manipulation danger, entry quality, derivatives confirmation, liquidity, and risk flags.

Market Lab explains why the market looks this way. It is market-wide, tabbed, and investigative. It should not duplicate the Dashboard as a summary page.

Deep Analysis answers one-asset questions. `BTCUSDT` activates BTC control mode. Any other symbol activates token analysis mode.

Alerts is global and event-driven. It shows what changed, why it matters, severity, risk flags, and where to investigate.

Journal measures whether signals worked. It evaluates MFE/MAE, trap avoidance, false positives, missed pumps, and useful risk combinations.

Data Health makes uncertainty explicit. It shows degraded, stale, disabled, and fallback states.

## Three Product Layers

```text
Opportunity Score:
Is this asset worth attention?

Tradeability Score:
Is the current entry clean enough to act on?

Danger / Risk Layer:
Is the user at risk of becoming exit liquidity?
```

High opportunity cannot override critical risk. Critical no-trade flags downgrade action labels.

## Action Labels

Allowed labels include:

```text
BUY_WATCH
WAIT_RETEST
WAIT_PULLBACK
WAIT_BREAKOUT
WATCH
STRONG_BUT_EXTENDED
AVOID_NO_CLEAN_ENTRY
AVOID_FUNDING_HOT
AVOID_BTC_DOMINANCE_RISK
AVOID_LOW_FLOAT_PUMP
AVOID_EXIT_LIQUIDITY_RISK
```

Do not use direct execution language like buy now or sell now.

## Data Flow

```text
Collectors -> normalized features -> scoring/risk engine -> API contracts -> UI
```

The browser must never call Binance, MEXC, CoinGlass, macro, X, or LLM providers directly.

## AI Boundary

AI starts after deterministic scoring. AI may research, synthesize, critique, and explain. AI output is research-only, schema-validated, and must fail closed on invalid data.
