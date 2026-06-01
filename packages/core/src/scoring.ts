import type { ActionLabel, MarketPermission, RiskFlag, RiskSeverity, ScoreBreakdown } from "./types";

const severityPenalty: Record<RiskSeverity, number> = {
  LOW: 5,
  MEDIUM: 12,
  HIGH: 24,
  CRITICAL: 60
};

export function calculateRiskPenalty(flags: RiskFlag[]): number {
  return flags.reduce((total, flag) => total + (flag.penalty || severityPenalty[flag.severity]), 0);
}

export interface ScoreInput {
  marketPermission: MarketPermission;
  relativeStrength: number;
  technical: number;
  derivatives: number;
  liquidity: number;
  liquidation: number;
  xCatalyst: number;
  macro: number;
  riskFlags: RiskFlag[];
}

export function permissionMultiplier(permission: MarketPermission): number {
  if (permission === "FULL_SCAN") return 1;
  if (permission === "SELECTIVE_WATCH") return 0.82;
  if (permission === "WATCH_ONLY") return 0.65;
  return 0.2;
}

export function calculateScore(input: ScoreInput): ScoreBreakdown {
  const weighted =
    input.relativeStrength * 0.2 +
    input.technical * 0.2 +
    input.derivatives * 0.25 +
    input.liquidity * 0.15 +
    input.liquidation * 0.1 +
    input.xCatalyst * 0.05 +
    input.macro * 0.05;

  const riskPenalty = calculateRiskPenalty(input.riskFlags);
  const finalScore = Math.max(0, Math.round(weighted * permissionMultiplier(input.marketPermission) - riskPenalty));

  return {
    relativeStrength: input.relativeStrength,
    technical: input.technical,
    derivatives: input.derivatives,
    liquidity: input.liquidity,
    liquidation: input.liquidation,
    xCatalyst: input.xCatalyst,
    macro: input.macro,
    riskPenalty,
    finalScore
  };
}

export function deriveAction(score: ScoreBreakdown, permission: MarketPermission, flags: RiskFlag[]): ActionLabel {
  if (flags.some((flag) => flag.severity === "CRITICAL")) return "AVOID_MACRO_RISK";
  if (flags.some((flag) => flag.type === "LOW_LIQUIDITY" || flag.type === "WIDE_SPREAD")) return "AVOID_LOW_LIQUIDITY";
  if (flags.some((flag) => flag.type === "FUNDING_HOT" || flag.type === "CROWDED_LONG")) return "AVOID_FUNDING_HOT";
  if (flags.some((flag) => flag.type === "UNLOCK_NEAR" && flag.severity === "HIGH")) return "AVOID_UNLOCK_RISK";
  if (permission === "RISK_OFF") return "AVOID_BTC_WEAK";
  if (score.finalScore >= 80 && permission === "FULL_SCAN") return "BUY_WATCH";
  if (score.finalScore >= 75 && flags.some((flag) => flag.type === "PRICE_EXTENDED")) return "WAIT_PULLBACK";
  if (score.finalScore >= 75) return "WAIT_RETEST";
  if (score.finalScore >= 65) return "WAIT_BREAKOUT";
  return "WATCH";
}
