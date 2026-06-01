import { describe, expect, test } from "bun:test";
import { calculateRiskPenalty, calculateScore, deriveAction } from "./scoring";
import type { RiskFlag } from "./types";

const mediumRisk: RiskFlag = {
  type: "BTC_NEAR_RESISTANCE",
  severity: "MEDIUM",
  penalty: 8,
  reason: "BTC is near resistance."
};

const criticalRisk: RiskFlag = {
  type: "MACRO_RISK_HIGH",
  severity: "CRITICAL",
  penalty: 60,
  reason: "Macro shock active."
};

describe("scoring", () => {
  test("calculates risk penalty from explicit penalties", () => {
    expect(calculateRiskPenalty([mediumRisk, criticalRisk])).toBe(68);
  });

  test("applies permission multiplier and risk penalty", () => {
    const score = calculateScore({
      marketPermission: "WATCH_ONLY",
      relativeStrength: 90,
      technical: 80,
      derivatives: 80,
      liquidity: 90,
      liquidation: 70,
      xCatalyst: 40,
      macro: 60,
      riskFlags: [mediumRisk]
    });

    expect(score.riskPenalty).toBe(8);
    expect(score.finalScore).toBeGreaterThan(40);
    expect(score.finalScore).toBeLessThan(80);
  });

  test("critical risk forces avoid action", () => {
    const score = calculateScore({
      marketPermission: "FULL_SCAN",
      relativeStrength: 95,
      technical: 90,
      derivatives: 90,
      liquidity: 95,
      liquidation: 85,
      xCatalyst: 60,
      macro: 80,
      riskFlags: [criticalRisk]
    });

    expect(deriveAction(score, "FULL_SCAN", [criticalRisk])).toBe("AVOID_MACRO_RISK");
  });
});
