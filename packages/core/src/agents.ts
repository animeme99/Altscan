import type { ActionLabel, RiskFlagType, ScannerRow, SourceFreshness } from "./types";

export type ResearchAgentName =
  | "market-regime-research"
  | "derivatives-research"
  | "liquidity-orderbook"
  | "macro-research"
  | "catalyst-research"
  | "risk-gatekeeper"
  | "comparative-analysis"
  | "trade-thesis"
  | "journal-learning"
  | "data-quality";

export interface AnalysisAgent<I, O> {
  name: ResearchAgentName;
  version: string;
  run(input: I): Promise<O>;
}

export interface CandidateAnalysisInput {
  candidate: ScannerRow;
  comparisonSet: ScannerRow[];
  generatedAt: string;
  sourceFreshness: SourceFreshness[];
  recentContext?: {
    catalystSummary?: string;
    macroSummary?: string;
  };
}

export interface CandidateAnalysisOutput {
  symbol: string;
  stance: ActionLabel;
  confidence: number;
  bullCase: string[];
  bearCase: string[];
  confirmationNeeded: string[];
  mainRisk: RiskFlagType;
  humanDecisionRequired: true;
}
