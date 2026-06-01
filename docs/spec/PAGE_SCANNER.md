# Scanner Page Specification

Route: `/scanner`  
Version: v1.2-analysis

## Purpose

Scanner finds tradable altcoin opportunities. It must not behave like a top-gainers table.

It ranks assets by:

```text
Opportunity Score
Tradeability Score
Entry Quality
Relative Strength
Technical Setup
Derivatives Confirmation
Liquidity Quality
Catalyst Context
Manipulation / Exit-Liquidity Risk
No-Trade Reasons
```

## Modes

```text
Opportunity
Momentum
Pullback
Breakout
Squeeze
Catalyst
Early Heat
Manipulation Risk
Avoid
```

## Core Columns

```text
Rank
Symbol
Action
Opportunity Score
Tradeability Score
Entry Quality
Pump Quality
Manipulation Risk
Exit-Liquidity Risk
Sector
Price
24H
RS BTC
Trend
Setup
OI 4H
Funding
Taker B/S
CVD
Liquidity
X Catalyst Timing
Risk Flags
Entry Zone
Invalidation
```

## Behavior

```text
Click symbol -> /analysis/:symbol
High opportunity + poor tradeability -> DO NOT CHASE / WAIT
Critical risk -> cannot become BUY_WATCH
Market regime RED -> suppress bullish labels
Market regime YELLOW -> prefer retest/pullback labels
```

Scanner must always explain downgrades.
