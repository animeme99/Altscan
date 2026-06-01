# Manipulation / Exit-Liquidity Risk Intelligence

Version: v1.2-analysis

## Purpose

Detect when an asset is hot in a dangerous way: low float, new futures access, OI spike, hot funding, thin depth, liquidation cascade, late X hype, and extreme price extension.

## Scores

```text
Manipulation Risk Score: 0-100
Exit-Liquidity Risk Score: 0-100
```

Bands:

```text
0-30 Normal
31-50 Watch
51-70 Suspicious
71-85 High manipulation risk
86-100 Extreme exit-liquidity risk
```

## Required Signals

```text
Low Float Risk
Futures Listing Age
OI Expansion
Funding Crowding
Depth Thinness
Liquidation Cascade Risk
CVD Divergence
Price Extension
Narrative / X Hype Spike
Catalyst Timing
Pump Phase
Post-Pump Survival State
```

## Product Surfaces

Dashboard: market manipulation strip and low-float pump heatmap.  
Scanner: Manipulation Risk mode and dangerous hot labels.  
Market Lab: Manipulation Risk Lab.  
Deep Analysis: manipulation risk box, pump phase timeline, risk reduction conditions.  
Alerts: exit-liquidity and depth collapse alerts.  
Journal: trap avoidance accuracy.
