# Deep Analysis Page Specification

Product: AltIntel  
Page: Deep Analysis  
Route: `/analysis/:symbol`  
Version: v1.0  
Language: English

## Purpose

Deep Analysis is the full research workspace for one asset. There is one route and one layout:

```text
/analysis/:symbol
```

The page adapts by asset:

```text
BTCUSDT -> BTC_CONTROL mode
Any other symbol -> TOKEN_ANALYSIS mode
```

BTC mode answers whether BTC permits altcoin exposure, whether dominance is pressuring alts, and whether macro, ETF, options, liquidity, and leverage can disrupt the market. Token mode answers whether the token is strong, tradeable, manipulated, dangerous, catalyst-driven, sector-supported, or worth waiting for.

## Navigation

Entry points:

```text
Dashboard BTC chart -> /analysis/BTCUSDT
Dashboard hot coin -> /analysis/:symbol
Scanner row -> /analysis/:symbol
Market Lab anomaly -> /analysis/:symbol
Watchlist/Alerts asset -> /analysis/:symbol
Journal historical signal -> /analysis/:symbol?event_id=...
```

Compatibility redirects:

```text
/coin/:symbol -> /analysis/:symbol
/deep-dive -> /analysis/BTCUSDT
/deep-dive/btc -> /analysis/BTCUSDT
/deep-dive/token/:symbol -> /analysis/:symbol
```

## Layout

```text
Asset header / decision bar
Decision summary + score/risk breakdown
Main chart workspace
Context snapshot grid
Tabs:
  Overview
  Technical
  Market Context
  Derivatives
  Liquidity / Orderbook
  Risk
  Events
  Journal
Final decision box
```

The tab names remain the same for BTC and altcoins. Only the modules inside each tab adapt.

## BTC_CONTROL Mode

Prioritize:

```text
Market Regime
Altcoin Permission
BTC Price Structure
BTC Dominance
ETH/BTC
Altcoin Breadth Impact
BTC Derivatives
BTC Liquidation
ETF Flow
Options Risk
Macro Risk
Stablecoin Liquidity
Scenario Planning
```

Final BTC output example:

```text
Final Decision: SELECTIVE ALTCOIN WATCH
Why: BTC structure is mildly bullish, but dominance is rising and breadth is mixed.
Best Plan: Use Scanner in Pullback / Retest mode. Avoid chasing extended altcoins.
Risk-Off Trigger: BTC loses support with volatility expansion.
```

## TOKEN_ANALYSIS Mode

Prioritize:

```text
Opportunity Score
Tradeability Score
Entry Quality
Relative Strength
Sector Context
Derivatives Confirmation
Liquidity Trap Risk
Manipulation Risk
Exit-Liquidity Risk
X Catalyst
Unlock Risk
Journal / Alerts
```

Final token output example:

```text
Final Decision: WAIT RETEST
Why: The token is strong, but current entry is not ideal.
Best Plan: Wait for retest and check whether BTC remains stable.
Avoid If: Funding turns hot, BTC loses support, or CVD diverges.
```

## Required Modules

All assets:

```text
Asset header
Decision summary
Score/risk breakdown
TradingView-style chart
Event markers
Context snapshot grid
Final decision box
Data quality badges
Journal and alert templates
```

BTC additions:

```text
BTC regime score
Altcoin permission
Dominance + ETH/BTC
BTC vs alt basket
Macro / ETF / options
Altcoin impact rules
Scenario board
```

Altcoin additions:

```text
Tradeability guard
Entry zone and invalidation
No-trade reasons
Explainable downgrade
Manipulation / exit-liquidity risk
Pump phase
Catalyst timing
Unlock risk
Peer comparison
Event replay
```

## Product Rule

Deep Analysis must not produce an execution command. It is research-only and must keep the human decision final.

The page is successful when it can answer:

```text
For altcoins:
Is this token strong, tradeable, dangerous, or worth waiting for?

For BTC:
Does BTC allow the market, especially altcoins, to trade safely right now?
```
