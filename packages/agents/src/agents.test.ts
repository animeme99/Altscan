import { describe, expect, test } from "bun:test";
import { scannerRows, sourceStatuses } from "@altintel/core";
import { buildFailClosedOutput, validateAgentOutput } from "./index";

describe("agent output validation", () => {
  test("accepts plan-shaped snake_case JSON and normalizes it", () => {
    const output = validateAgentOutput({
      symbol: "LINKUSDT",
      stance: "WAIT_RETEST",
      confidence: 0.72,
      bull_case: ["Relative strength remains positive."],
      bear_case: ["BTC is near resistance."],
      confirmation_needed: ["Retest holds."],
      main_risk: "BTC_NEAR_RESISTANCE",
      human_decision_required: true
    });

    expect(output?.humanDecisionRequired).toBe(true);
    expect(output?.bullCase[0]).toContain("Relative strength");
  });

  test("fails closed when a provider returns a final decision shape", () => {
    const output = validateAgentOutput({
      symbol: "LINKUSDT",
      stance: "BUY_NOW",
      confidence: 0.91,
      bull_case: ["Go long now."],
      bear_case: [],
      confirmation_needed: [],
      main_risk: "BTC_NEAR_RESISTANCE",
      human_decision_required: false
    });

    expect(output).toBeNull();
  });

  test("builds a conservative fallback from the candidate contract", () => {
    const output = buildFailClosedOutput({
      candidate: scannerRows[0],
      comparisonSet: scannerRows,
      generatedAt: new Date().toISOString(),
      sourceFreshness: sourceStatuses
    });

    expect(output.confidence).toBe(0);
    expect(output.humanDecisionRequired).toBe(true);
  });
});
