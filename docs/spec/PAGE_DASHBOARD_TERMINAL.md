# Dashboard Terminal Specification

Route: `/dashboard`  
Version: v1.2-analysis

## Purpose

Dashboard is the fast market terminal. It should answer within 10-20 seconds:

```text
BTC direction
BTC dominance pressure
Altcoin breadth
Sector leadership
Hot coins
Macro risk
X catalysts
Manipulation / exit-liquidity risk
Market abnormalities
What to watch or avoid
```

## Required Sections

```text
Top Command Bar
Market Regime Strip
Manipulation Risk Strip
BTC Control Panel
BTC Dominance / Alt Pressure
Abnormality Center
Altcoin Breadth Terminal
Sector Rotation Terminal
Healthy Hot vs Suspicious Hot
Low-Float Pump Watch Heatmap
Derivatives Heat Terminal
Macro / Economic Risk Terminal
X Catalyst Pulse
Opportunities vs Avoid Board
Top No-Trade Reasons
```

## Boundary

Dashboard surfaces the most important signals. It should link to:

```text
BTC chart -> /analysis/BTCUSDT
Hot coin -> /analysis/:symbol
Risk/anomaly -> Market Lab tab or /analysis/:symbol
Scanner shortcut -> /scanner
```

Dashboard must not become a full research workspace. Deeper investigation belongs in Market Lab or Deep Analysis.
