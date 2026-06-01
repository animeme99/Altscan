import type {
  CandidateAnalysisInput,
  CandidateAnalysisOutput,
  ResearchAgentName
} from "@altintel/core";
import type { ActionLabel, RiskFlagType, TradeThesis } from "@altintel/core";

export const researchAgentTeam: Array<{ name: ResearchAgentName; purpose: string }> = [
  { name: "market-regime-research", purpose: "Reads market permission, macro pressure, and BTC/ETH context." },
  { name: "derivatives-research", purpose: "Reviews OI, funding, taker flow, and liquidation bias." },
  { name: "liquidity-orderbook", purpose: "Reviews spread, depth, walls, and slippage conditions." },
  { name: "macro-research", purpose: "Summarizes macro risk without issuing trade decisions." },
  { name: "catalyst-research", purpose: "Checks recent project catalysts and market confirmation." },
  { name: "risk-gatekeeper", purpose: "Challenges bullish setups and downgrades confidence on severe risks." },
  { name: "comparative-analysis", purpose: "Compares two to five top candidates." },
  { name: "trade-thesis", purpose: "Produces a thesis for a human decision maker." },
  { name: "journal-learning", purpose: "Compares fresh setups with historical outcomes." },
  { name: "data-quality", purpose: "Fails closed on stale or missing data." }
];

const allowedActions: ActionLabel[] = [
  "BUY_WATCH",
  "WAIT_RETEST",
  "WAIT_PULLBACK",
  "WAIT_BREAKOUT",
  "STRONG_BUT_EXTENDED",
  "WATCH",
  "AVOID_BTC_WEAK",
  "AVOID_FUNDING_HOT",
  "AVOID_LOW_LIQUIDITY",
  "AVOID_UNLOCK_RISK",
  "AVOID_MACRO_RISK"
];

export function validateAgentOutput(value: unknown): CandidateAnalysisOutput | null {
  if (!value || typeof value !== "object") return null;
  const output = value as Partial<CandidateAnalysisOutput> & {
    bull_case?: unknown;
    bear_case?: unknown;
    confirmation_needed?: unknown;
    main_risk?: unknown;
    human_decision_required?: unknown;
  };
  const bullCase = output.bullCase ?? output.bull_case;
  const bearCase = output.bearCase ?? output.bear_case;
  const confirmationNeeded = output.confirmationNeeded ?? output.confirmation_needed;
  const mainRisk = output.mainRisk ?? output.main_risk;
  const humanDecisionRequired = output.humanDecisionRequired ?? output.human_decision_required;
  if (typeof output.symbol !== "string") return null;
  if (!allowedActions.includes(output.stance as ActionLabel)) return null;
  if (typeof output.confidence !== "number" || output.confidence < 0 || output.confidence > 1) return null;
  if (!Array.isArray(bullCase) || !Array.isArray(bearCase)) return null;
  if (!Array.isArray(confirmationNeeded)) return null;
  if (typeof mainRisk !== "string") return null;
  if (humanDecisionRequired !== true) return null;
  return {
    symbol: output.symbol,
    stance: output.stance as ActionLabel,
    confidence: output.confidence,
    bullCase: bullCase.map(String),
    bearCase: bearCase.map(String),
    confirmationNeeded: confirmationNeeded.map(String),
    mainRisk: mainRisk as RiskFlagType,
    humanDecisionRequired: true
  };
}

export function buildFailClosedOutput(input: CandidateAnalysisInput, reason = "Agent output invalid or disabled."): CandidateAnalysisOutput {
  return {
    symbol: input.candidate.symbol,
    stance: input.candidate.action,
    confidence: 0,
    bullCase: [],
    bearCase: [reason],
    confirmationNeeded: ["Human review required before using this thesis."],
    mainRisk: input.candidate.riskFlags[0]?.type ?? "DATA_STALE",
    humanDecisionRequired: true
  };
}

export function buildMockThesis(input: CandidateAnalysisInput): TradeThesis {
  const candidate = input.candidate;
  const gatekeeper = candidate.riskFlags.find((flag) => flag.severity === "HIGH" || flag.severity === "CRITICAL");
  return {
    symbol: candidate.symbol,
    stance: candidate.action,
    confidence: gatekeeper ? 0.58 : 0.72,
    bullCase: candidate.explanation.positiveReasons,
    bearCase: candidate.explanation.negativeReasons,
    confirmationNeeded: [candidate.explanation.recommendedWaitCondition],
    mainRisk: gatekeeper?.type ?? candidate.riskFlags[0]?.type ?? "DATA_STALE",
    humanDecisionRequired: true,
    generatedAt: new Date().toISOString(),
    agentInsights: [
      {
        agentName: "risk-gatekeeper",
        version: "0.1.0",
        generatedAt: new Date().toISOString(),
        confidence: gatekeeper ? 0.8 : 0.7,
        summary: gatekeeper
          ? "A severe risk is present, so the thesis must stay conservative."
          : "No severe risk is present, but the thesis remains research-only.",
        findings: candidate.explanation.positiveReasons,
        risks: candidate.explanation.negativeReasons,
        sourceFreshness: input.sourceFreshness
      }
    ]
  };
}
