# Journal Specification

Version: 1.0
Language: English

## Purpose

Journal measures whether AltIntel signals and warnings worked. It is not a portfolio or execution log.

The page must answer:

```text
Did the signal work?
Did the avoid warning prevent a trap?
Which conditions produced good forward outcomes?
Which risk flags were useful?
Which patterns resemble current market behavior?
```

## Core Contract

Endpoint:

```text
GET /api/journal
```

Returns `JournalWorkflowSnapshot`:

```text
signals
headlineMetrics
replayFrames
patternCases
quality
actionPerformance
riskFlagPerformance
```

## Required Modules

```text
Signal Outcomes
Signal Detail
Scanner Quality Dashboard
Action Performance
Most Useful Risk Flags
Event Impact Replay
Pattern Library
```

## Outcome Metrics

```text
MFE / MAE after 1H, 4H, 24H
Avoid warning accuracy
False positive risk alerts
Missed pumps
Caught early pumps
Average drawdown after Exit Risk > 80
```

## Pattern Library

The Journal stores reusable case studies and similarity references:

```text
Fast Low-Float Listing Pump
MYX-Style Slow Trap Squeeze
Clean Breakout Retest
Post-Dump Dead Cat Bounce
```

## Product Rule

Journal should improve the scanner over time by showing which risk flags, action labels, and market regimes produced reliable or unreliable outcomes.
