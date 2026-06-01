# Market Lab Specification

Route: `/market-lab`  
Version: v1.2-analysis

## Purpose

Market Lab is the whole-market research workspace. Dashboard answers what is happening now; Market Lab explains why and where risk is building.

## Tabs

```text
Overview
Regime
Breadth
Sectors
Derivatives
Liquidation
Orderbook
ETF & Options
Macro
X Catalysts
Unlocks
Anomalies
```

## Boundary

Market Lab is market-wide. It should not become a per-token page. Clicking a symbol opens `/analysis/:symbol`.

## Required Deep Modules

```text
BTC regime and dominance
Altcoin breadth
Sector rotation
Derivatives stress
Liquidation risk
Orderbook liquidity
Macro / ETF / options context
X catalyst reaction
Unlock risk
Anomaly matrix
Manipulation risk lab
Market playbook classifier
Tradeability lab summary
```
