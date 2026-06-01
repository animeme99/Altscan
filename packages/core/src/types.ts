export type ExchangeId = "BINANCE" | "MEXC" | "COINGLASS" | "GDELT" | "TWITTERAPI_IO" | "FOLLOWIN" | "SYSTEM";

export type MarketRegime = "GREEN" | "YELLOW" | "RED";
export type MarketPermission = "FULL_SCAN" | "SELECTIVE_WATCH" | "WATCH_ONLY" | "RISK_OFF";

export type FloatRisk = "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
export type PumpPhase = "NORMAL" | "NEW_LISTING_WATCH" | "OI_BUILD" | "PUMP_EXPANSION" | "SQUEEZE_RISK" | "DISTRIBUTION_RISK" | "POST_DUMP";
export type ManipulationRiskLevel = "NORMAL" | "WATCH" | "SUSPICIOUS" | "HIGH" | "EXTREME";
export type StrengthType = "ORGANIC" | "DERIVATIVE_LED" | "SPOT_LED" | "NARRATIVE_LED" | "LOW_FLOAT_SQUEEZE" | "SUSPICIOUS_PUMP" | "DISTRIBUTION_RISK";
export type PumpPattern = "NONE" | "SLOW_TRAP_SQUEEZE" | "FAST_LISTING_PUMP" | "LOW_FLOAT_LEVERAGE_PUMP" | "POST_DUMP_RECOVERY";
export type ListingPipelineStage = "NEW_TOKEN_TGE" | "BNB_CHAIN_ACTIVITY" | "BINANCE_ALPHA" | "FUTURES_LISTED" | "OI_BUILDING" | "PUMP_ACTIVE" | "DISTRIBUTION_DUMP_RISK";
export type MarketPlaybookType = "BTC_LED_EXPANSION" | "ALTCOIN_ROTATION" | "LOW_FLOAT_PUMP_CYCLE" | "LEVERAGE_RESET" | "MACRO_RISK_OFF" | "SECTOR_BUBBLE" | "LIQUIDITY_VACUUM";
export type EntryQualityGrade = "A_CLEAN" | "B_ACCEPTABLE" | "C_LATE" | "D_BAD" | "F_DO_NOT_CHASE";
export type ContradictionLevel = "LOW" | "MEDIUM" | "HIGH";
export type PumpQuality = "HEALTHY" | "MIXED" | "UNHEALTHY" | "DANGEROUS";
export type CatalystTiming = "PRE_MOVE" | "CONFIRMATION" | "LATE_HYPE" | "DAMAGE_CONTROL" | "NO_CATALYST";
export type PostPumpState = "HEALTHY_CONSOLIDATION" | "DISTRIBUTION_RISK" | "LONG_TRAP" | "SHORT_SQUEEZE_CONTINUATION" | "FAILED_PUMP" | "POST_DUMP_DEAD_CAT_BOUNCE";
export type SessionLabel = "ASIA_SESSION" | "EUROPE_SESSION" | "US_SESSION" | "WEEKEND" | "PRE_EVENT" | "POST_EVENT";
export type SessionRisk = "LOW" | "NORMAL" | "ELEVATED" | "HIGH";
export type NoTradeReasonType =
  | "BTC_REGIME_RED"
  | "BTC_DOMINANCE_RISING"
  | "ALTCOIN_BREADTH_WEAK"
  | "FUNDING_OVERHEATED"
  | "OI_TRAP_DETECTED"
  | "CVD_DIVERGENCE"
  | "PRICE_TOO_EXTENDED"
  | "LOW_LIQUIDITY"
  | "SPREAD_TOO_WIDE"
  | "NO_CLEAN_INVALIDATION"
  | "MACRO_RISK_HIGH"
  | "TOKEN_UNLOCK_NEAR"
  | "NEW_LISTING_VOLATILITY"
  | "ORDERBOOK_DEPTH_COLLAPSED"
  | "LOW_FLOAT_PUMP"
  | "EXIT_LIQUIDITY_RISK";

export type ActionLabel =
  | "BUY_WATCH"
  | "WAIT_RETEST"
  | "WAIT_PULLBACK"
  | "WAIT_BREAKOUT"
  | "STRONG_BUT_EXTENDED"
  | "WATCH"
  | "AVOID_BTC_WEAK"
  | "AVOID_FUNDING_HOT"
  | "AVOID_LOW_LIQUIDITY"
  | "AVOID_UNLOCK_RISK"
  | "AVOID_MACRO_RISK"
  | "AVOID_NO_CLEAN_ENTRY"
  | "AVOID_BTC_DOMINANCE_RISK"
  | "AVOID_LOW_FLOAT_PUMP"
  | "AVOID_EXIT_LIQUIDITY_RISK";

export type SignalType =
  | "TREND_CONTINUATION"
  | "BREAKOUT_RETEST"
  | "PULLBACK_TO_EMA"
  | "RECLAIM_LEVEL"
  | "VOLATILITY_COMPRESSION_BREAKOUT"
  | "POST_FLUSH_RECOVERY"
  | "NO_SETUP";

export type RiskSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type RiskFlagType =
  | "BTC_WEAK"
  | "BTC_NEAR_RESISTANCE"
  | "MACRO_RISK_HIGH"
  | "ECONOMIC_EVENT_SOON"
  | "LOW_LIQUIDITY"
  | "WIDE_SPREAD"
  | "PRICE_EXTENDED"
  | "NO_CLEAR_INVALIDATION"
  | "FUNDING_HOT"
  | "CROWDED_LONG"
  | "OI_TRAP"
  | "CVD_DIVERGENCE"
  | "LIQUIDATION_CLUSTER_BELOW"
  | "ORDERBOOK_WALL_ABOVE"
  | "ORDERBOOK_DEPTH_COLLAPSED"
  | "NEGATIVE_X_POST"
  | "X_CATALYST_CHASE_RISK"
  | "LATE_HYPE"
  | "UNLOCK_NEAR"
  | "COINGLASS_ENDPOINT_DISABLED"
  | "DATA_STALE"
  | "BTC_DOMINANCE_RISK"
  | "NO_CLEAN_ENTRY"
  | "LOW_FLOAT_PUMP"
  | "EXIT_LIQUIDITY_RISK"
  | "LIQUIDITY_TRAP"
  | "CONTRADICTION_HIGH";

export interface RiskFlag {
  type: RiskFlagType;
  severity: RiskSeverity;
  penalty: number;
  reason: string;
  sourceMetrics?: Record<string, number | string | boolean | null>;
}

export interface SourceFreshness {
  source: ExchangeId;
  status: "ONLINE" | "DEGRADED" | "STALE" | "DISABLED" | "UNKNOWN";
  lastUpdatedAt: string;
  latencyMs?: number;
  disabledReason?: string;
}

export interface DataSourceStatus extends SourceFreshness {
  key: string;
  displayName: string;
  category: "market" | "derivatives" | "macro" | "catalyst" | "news" | "storage" | "system";
  message: string;
}

export type NewsCategory = "CRYPTO" | "MARKET" | "MACRO" | "ECONOMY" | "POLITICS" | "REGULATION" | "EVENT" | "PROJECT" | "RISK";

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  category: NewsCategory;
  severity: RiskSeverity;
  detectedAt: string;
  publishedAt?: string;
  symbols: string[];
  topics: string[];
  summary?: string;
  language: "vi" | "en" | "unknown";
}

export interface NewsTopicSummary {
  topic: string;
  risk: "LOW" | "MEDIUM" | "HIGH";
  articleCount1h: number;
}

export interface NewsSnapshot {
  generatedAt: string;
  sourceUrl: string;
  items: NewsItem[];
  topicSummary: NewsTopicSummary[];
  eventPressure: "NONE" | "BUILDING" | "ACTIVE_SHOCK";
  sourceStatus: DataSourceStatus;
}

export interface MarketSnapshot {
  symbol: string;
  exchange: ExchangeId;
  price: number;
  priceChange24hPct: number;
  quoteVolume24h: number;
  volume24h: number;
  bid: number;
  ask: number;
  spreadPct: number;
  depth1PctBid: number;
  depth1PctAsk: number;
  updatedAt: string;
  sourceStatus: SourceFreshness;
}

export interface TechnicalContext {
  trendState: "BULLISH" | "NEUTRAL" | "BEARISH";
  setupType: SignalType;
  supportLevel: number;
  resistanceLevel: number;
  entryZone: string;
  invalidation: number;
  rsi14: number;
  atrPct: number;
  extensionRisk: number;
}

export interface DerivativesContext {
  openInterestChange4hPct: number;
  openInterestChange24hPct: number;
  fundingRatePct: number;
  fundingState: "NEUTRAL" | "MILD_POSITIVE" | "HOT_POSITIVE" | "MILD_NEGATIVE" | "DEEP_NEGATIVE";
  globalLongShortRatio: number;
  takerBuySellRatio: number;
  cvdSlope: number;
  liquidationBias: "SHORT_SQUEEZE" | "LONG_SQUEEZE_RISK" | "BALANCED";
}

export interface ScoreBreakdown {
  relativeStrength: number;
  technical: number;
  derivatives: number;
  liquidity: number;
  liquidation: number;
  xCatalyst: number;
  macro: number;
  riskPenalty: number;
  finalScore: number;
}

export interface ScoreExplanation {
  positiveReasons: string[];
  negativeReasons: string[];
  topRisks: RiskFlagType[];
  recommendedWaitCondition: string;
}

export interface ManipulationRiskContext {
  riskScore: number;
  exitLiquidityRiskScore: number;
  riskLevel: ManipulationRiskLevel;
  phase: PumpPhase;
  phaseConfidence: number;
  pattern: PumpPattern;
  strengthType: StrengthType;
  riskAction: "NORMAL_WATCH" | "SUSPICIOUS_HOT" | "LOW_FLOAT_PUMP_WATCH" | "SHORT_SQUEEZE_WATCH" | "DISTRIBUTION_RISK" | "DO_NOT_CHASE" | "EXIT_LIQUIDITY_RISK" | "POST_DUMP";
  floatRisk: FloatRisk;
  unlockedSupplyPct?: number;
  fdvToMarketCap?: number;
  nextUnlock?: {
    date: string;
    pctSupply: number;
  };
  futuresListedAt?: string;
  futuresListingAgeDays?: number;
  pipelineStage: ListingPipelineStage;
  oiChange1hPct: number;
  depthThinnessScore: number;
  depthChange1hPct: number;
  liquidationCascadeRisk: number;
  xHypeScore: number;
  priceExtensionAtr: number;
  abnormalityRadar: {
    oiAbnormality: number;
    fundingHeat: number;
    liquidationStress: number;
    orderbookThinness: number;
    priceExtension: number;
    volumeSpike: number;
    xHype: number;
    lowFloatRisk: number;
  };
  reasons: string[];
  riskReductionConditions: string[];
}

export interface MarketPlaybookContext {
  type: MarketPlaybookType;
  label: string;
  confidence: number;
  reasons: string[];
  scannerRule: string;
  activeSession: {
    label: SessionLabel;
    risk: SessionRisk;
    reason: string;
  };
}

export interface TradeabilityContext {
  opportunityScore: number;
  tradeabilityScore: number;
  entryQuality: EntryQualityGrade;
  entryQualityReason: string;
  entryZone: string | null;
  invalidation: number | null;
  riskRewardEstimate: number | null;
  noTradeReasons: Array<{
    type: NoTradeReasonType;
    severity: RiskSeverity;
    reason: string;
  }>;
  contradictionScore: number;
  contradictionLevel: ContradictionLevel;
  contradictions: string[];
  pumpQuality: PumpQuality;
  pumpQualityReasons: string[];
  liquidityTrapRisk: RiskSeverity;
  liquidityTrapReasons: string[];
  catalystTiming: CatalystTiming;
  catalystTimingReason: string;
  postPumpState: PostPumpState;
  postPumpStateReason: string;
  marketPlaybookImpact: string;
  originalAction: ActionLabel;
  finalAction: ActionLabel;
  downgradeReasons: string[];
  similarPatterns: Array<{
    label: string;
    similarityPct: number;
    typicalRisk: string;
  }>;
  humanWorkflow: {
    market: string;
    candidate: string;
    entry: string;
    finalDecision: ActionLabel;
  };
}

export interface MarketQualitySnapshot {
  playbook: MarketPlaybookContext;
  topNoTradeReasons: Array<{
    type: NoTradeReasonType;
    label: string;
    count: number;
    severity: RiskSeverity;
  }>;
  contradictionCount: number;
  liquidityTrapWatch: {
    depthCollapseCount: number;
    askWallCount: number;
    spreadWideningCount: number;
    warning: string;
  };
  sessionMode: MarketPlaybookContext["activeSession"];
  scannerQuality: {
    buyWatchAverageMfePct: number;
    waitRetestSuccessRatePct: number;
    avoidWarningAccuracyPct: number;
    exitRiskDrawdownAvoidedPct: number;
    fundingHotWarningPerformance: string;
    cvdDivergenceWarningPerformance: string;
  };
}

export interface ScannerRow {
  rank: number;
  symbol: string;
  baseAsset: string;
  sector: string;
  action: ActionLabel;
  score: ScoreBreakdown;
  marketPermission: MarketPermission;
  market: MarketSnapshot;
  relativeStrength: {
    rsBtc4hPct: number;
    rsBtc24hPct: number;
    rsEth24hPct: number;
    rankPercentile: number;
  };
  technical: TechnicalContext;
  derivatives: DerivativesContext;
  riskFlags: RiskFlag[];
  xCatalyst?: {
    type: string;
    title: string;
    engagementZScore: number;
    marketConfirmed: "CONFIRMED" | "WEAK_REACTION" | "CHASE_RISK" | "NEGATIVE_CONFIRMED";
  };
  macroRisk: "LOW" | "MEDIUM" | "HIGH";
  manipulation?: ManipulationRiskContext;
  tradeability?: TradeabilityContext;
  updatedAt: string;
  explanation: ScoreExplanation;
}

export interface ManipulationWatchItem {
  symbol: string;
  project?: string;
  floatRisk: FloatRisk;
  futuresAge: "NEW" | "RECENT" | "OLD" | "NOT_LISTED";
  oiState: "NORMAL" | "BUILDING" | "HOT";
  fundingState: "NEUTRAL" | "HOT" | "NEGATIVE";
  depthState: "HEALTHY" | "THIN" | "COLLAPSING";
  xHypeState: "LOW" | "MEDIUM" | "HIGH";
  exitRisk: ManipulationRiskLevel;
  phase: PumpPhase;
  score: number;
}

export interface ListingPipelineItem {
  symbol: string;
  stage: ListingPipelineStage;
  stageLabel: string;
  daysInStage?: number;
  floatRisk: FloatRisk;
  oiTrend: "FLAT" | "RISING" | "HOT";
  note: string;
}

export interface MarketManipulationRisk {
  riskLevel: ManipulationRiskLevel;
  riskScore: number;
  mainWarning: string;
  lowFloatPumpCount: number;
  newFuturesListingCount: number;
  oiSpikeThinBookCount: number;
  fundingHotCount: number;
  cvdDivergenceCount: number;
  xHypeSpikeCount: number;
  exitLiquidityRiskCount: number;
  lowFloatPumpWatch: ManipulationWatchItem[];
  listingPipeline: ListingPipelineItem[];
  pumpPhaseDistribution: Array<{ phase: PumpPhase; count: number }>;
  abnormalityRadar: ManipulationRiskContext["abnormalityRadar"];
}

export interface DashboardSnapshot {
  generatedAt: string;
  marketRegime: MarketRegime;
  marketPermission: MarketPermission;
  regimeSummary: string;
  btcContext: {
    price: number;
    trend: string;
    volatility: "LOW" | "MEDIUM" | "HIGH";
    dominancePct: number;
  };
  ethContext: {
    price: number;
    ethBtcTrend: string;
  };
  macroRisk: "LOW" | "MEDIUM" | "HIGH";
  eventPressure: "NONE" | "BUILDING" | "ACTIVE_SHOCK";
  topOpportunities: ScannerRow[];
  majorRisks: Array<{ label: string; count: number; severity: RiskSeverity }>;
  latestCatalysts: Array<{ symbol: string; title: string; type: string; detectedAt: string }>;
  upcomingEvents: Array<{ name: string; scheduledAt: string; importance: "LOW" | "MEDIUM" | "HIGH" }>;
  sourceStatuses: DataSourceStatus[];
  news?: NewsSnapshot;
  manipulationRisk?: MarketManipulationRisk;
  marketQuality?: MarketQualitySnapshot;
}

export interface CoinDetail {
  symbol: string;
  header: Pick<ScannerRow, "symbol" | "sector" | "action" | "marketPermission" | "riskFlags" | "updatedAt"> & {
    score: ScoreBreakdown;
    price: number;
  };
  decisionSummary: {
    reason: string;
    risk: string;
    plan: string;
  };
  market: MarketSnapshot;
  technical: TechnicalContext;
  derivatives: DerivativesContext;
  manipulation?: ManipulationRiskContext;
  tradeability?: TradeabilityContext;
  score: ScoreBreakdown;
  explanation: ScoreExplanation;
  chart: Array<{ time: string; close: number; volume: number }>;
  tabs: {
    liquidation: Array<{ level: number; side: "LONG" | "SHORT"; notionalUsd: number }>;
    orderbook: Array<{ price: number; bidSize: number; askSize: number }>;
    xPosts: Array<{ id: string; title: string; type: string; postedAt: string; reaction: string }>;
    unlocks: Array<{ date: string; amountUsd: number; severity: RiskSeverity }>;
    journal: JournalSignal[];
  };
}

export interface DeepAnalysisChartPoint {
  time: string;
  price: number;
  volume: number;
  openInterest: number;
  fundingRatePct: number;
  cvd: number;
  bidDepth: number;
  askDepth: number;
  longLiquidationUsd: number;
  shortLiquidationUsd: number;
}

export interface DeepSourceFreshness {
  label: string;
  source: ExchangeId;
  status: SourceFreshness["status"];
  lastUpdatedAt: string;
  message: string;
}

export interface TokenEventReplay {
  label: string;
  priceMovePct: number;
  oiMovePct: number;
  fundingState: DerivativesContext["fundingState"];
  depthState: "HEALTHY" | "THIN" | "COLLAPSING";
  event: string;
  interpretation: string;
}

export interface TokenPeerComparison {
  symbol: string;
  sector: string;
  opportunityScore: number;
  tradeabilityScore: number;
  rsBtc4hPct: number;
  oiChange4hPct: number;
  fundingState: DerivativesContext["fundingState"];
  liquidityScore: number;
  risk: string;
}

export interface TokenDeepAnalysis {
  generatedAt: string;
  symbol: string;
  baseAsset: string;
  sector: string;
  header: CoinDetail["header"] & {
    opportunityScore: number;
    tradeabilityScore: number;
    entryQuality: EntryQualityGrade;
    manipulationRiskScore: number;
  };
  decisionStack: {
    market: string;
    candidate: string;
    entry: string;
    danger: string;
    finalDecision: ActionLabel;
  };
  coinDetail: CoinDetail;
  chartStack: DeepAnalysisChartPoint[];
  eventReplay: TokenEventReplay[];
  peerComparison: TokenPeerComparison[];
  sourceFreshness: DeepSourceFreshness[];
  thesis?: TradeThesis;
}

export interface BtcScenario {
  label: string;
  probabilityPct: number;
  triggers: string[];
  scannerImpact: string;
  risk: string;
}

export interface BtcMarketImpactRule {
  condition: string;
  scannerRule: string;
  allowedAction: string;
  downgrade: string;
}

export interface BtcDeepAnalysis {
  generatedAt: string;
  symbol: "BTCUSDT";
  price: number;
  regime: MarketRegime;
  marketPermission: MarketPermission;
  confidence: number;
  summary: string;
  btcContext: DashboardSnapshot["btcContext"];
  macroRisk: DashboardSnapshot["macroRisk"];
  dominance: {
    btcDominancePct: number;
    dominanceState: string;
    ethBtcState: string;
    altPressure: "ALT_FRIENDLY" | "MIXED" | "BTC_DOMINANT";
  };
  derivatives: DerivativesContext;
  chartStack: DeepAnalysisChartPoint[];
  scenarios: BtcScenario[];
  marketImpactRules: BtcMarketImpactRule[];
  eventReplay: TokenEventReplay[];
  sourceFreshness: DeepSourceFreshness[];
}

export interface MarketLabSnapshot {
  generatedAt: string;
  regime: DashboardSnapshot["btcContext"] & {
    stablecoinMarketCapChangePct: number;
    fearGreed: number;
    coinbasePremiumPct: number;
  };
  derivativesLeaders: Array<{ symbol: string; oiChange4hPct: number; fundingRatePct: number; action: ActionLabel }>;
  liquidationRisks: Array<{ symbol: string; side: "LONG" | "SHORT"; clusterDistancePct: number; severity: RiskSeverity }>;
  orderbookWalls: Array<{ symbol: string; side: "BID" | "ASK"; distancePct: number; notionalUsd: number }>;
  macroTopics: Array<{ topic: string; risk: "LOW" | "MEDIUM" | "HIGH"; articleCount1h: number }>;
  news?: NewsSnapshot;
  tokenUnlocks: Array<{ symbol: string; date: string; amountUsd: number; severity: RiskSeverity }>;
  manipulationRisk?: MarketManipulationRisk;
  marketQuality?: MarketQualitySnapshot;
}

export interface AlertRecord {
  id: string;
  timestamp: string;
  type:
    | "SCORE_CROSSES_THRESHOLD"
    | "ACTION_CHANGED"
    | "MARKET_REGIME_CHANGED"
    | "OI_SPIKE"
    | "FUNDING_HOT"
    | "X_CATALYST_DETECTED"
    | "MACRO_RISK_HIGH"
    | "TOKEN_UNLOCK_NEAR"
    | "LOW_FLOAT_NEW_FUTURES"
    | "ORDERBOOK_DEPTH_COLLAPSE"
    | "EXIT_LIQUIDITY_RISK_HIGH"
    | "PUMP_PHASE_CHANGED";
  symbol?: string;
  action: ActionLabel;
  score?: number;
  reason: string;
  riskFlags: RiskFlagType[];
  detailUrl: string;
  category?: "Opportunity" | "Tradeability" | "Manipulation" | "Liquidity" | "Macro" | "Catalyst" | "Danger";
  severity?: RiskSeverity;
  trigger?: string;
  changes?: string[];
  recommendedAction?: string;
  sourceFreshness?: DeepSourceFreshness[];
}

export type JournalOutcome = "GOOD" | "BAD" | "NEUTRAL" | "AVOID_WORKED" | "FALSE_NEGATIVE";

export interface JournalSignal {
  id: string;
  timestamp: string;
  symbol: string;
  signalType: SignalType;
  action: ActionLabel;
  score: number;
  marketRegime: MarketRegime;
  macroRisk: "LOW" | "MEDIUM" | "HIGH";
  entryPrice: number;
  riskFlags: RiskFlagType[];
  mfe1hPct: number;
  mae1hPct: number;
  mfe4hPct: number;
  mae4hPct: number;
  mfe24hPct: number;
  mae24hPct: number;
  outcome: JournalOutcome;
  notes: string;
}

export interface AlertTemplate {
  id: string;
  label: string;
  group: "Opportunity" | "Tradeability" | "Manipulation" | "Liquidity" | "Macro" | "Catalyst" | "Danger";
  severity: RiskSeverity;
  logic: string;
  defaultEnabled: boolean;
  guardrails: string[];
}

export interface WatchlistBucket {
  id: string;
  label: string;
  count: number;
  symbols: string[];
  tone: "green" | "amber" | "red" | "blue" | "neutral";
  note: string;
}

export interface SuspiciousPumpWatchRow {
  symbol: string;
  riskScore: number;
  phase: PumpPhase;
  futuresAge: "NEW" | "RECENT" | "OLD" | "NOT_LISTED";
  floatRisk: FloatRisk;
  oi4hPct: number;
  fundingState: "NEUTRAL" | "HOT" | "NEGATIVE";
  depthState: "HEALTHY" | "THIN" | "COLLAPSING";
  action: string;
  detailUrl: string;
}

export interface AlertWorkflowSnapshot {
  generatedAt: string;
  alerts: AlertRecord[];
  marketState: {
    regime: MarketRegime;
    permission: MarketPermission;
    playbook: string;
    riskBias: string;
  };
  templates: AlertTemplate[];
  watchlists: WatchlistBucket[];
  suspiciousPumps: SuspiciousPumpWatchRow[];
  sourceFreshness: DeepSourceFreshness[];
}

export interface JournalHeadlineMetric {
  id: string;
  label: string;
  value: string;
  detail: string;
  tone: "green" | "amber" | "red" | "blue";
}

export interface JournalReplayFrame {
  label: string;
  price: number;
  openInterest: number;
  funding: number;
  depth: number;
  note: string;
}

export interface JournalPatternCase {
  id: string;
  label: string;
  similarityPct: number;
  outcome: string;
  risk: "Low" | "Medium" | "High" | "Extreme";
  lesson: string;
}

export interface JournalActionPerformance {
  label: string;
  valuePct: number;
  tone: "green" | "amber" | "red" | "blue";
  detail: string;
}

export interface JournalWorkflowSnapshot {
  generatedAt: string;
  signals: JournalSignal[];
  headlineMetrics: JournalHeadlineMetric[];
  replayFrames: JournalReplayFrame[];
  patternCases: JournalPatternCase[];
  quality: MarketQualitySnapshot["scannerQuality"] & {
    falsePositiveRatePct: number;
    missedPumpCount: number;
    caughtEarlyPumpCount: number;
  };
  actionPerformance: JournalActionPerformance[];
  riskFlagPerformance: Array<{
    label: string;
    scorePct: number;
    tone: "green" | "amber" | "red" | "blue";
    note: string;
  }>;
}

export interface AgentInsight {
  agentName: string;
  version: string;
  generatedAt: string;
  confidence: number;
  summary: string;
  findings: string[];
  risks: string[];
  sourceFreshness: SourceFreshness[];
}

export interface TradeThesis {
  symbol: string;
  stance: ActionLabel;
  confidence: number;
  bullCase: string[];
  bearCase: string[];
  confirmationNeeded: string[];
  mainRisk: RiskFlagType;
  humanDecisionRequired: true;
  generatedAt: string;
  agentInsights: AgentInsight[];
}

export interface PublicConfig {
  appName: "AltIntel";
  accessMode: "PUBLIC_READ_ONLY";
  designSystem: "COHERE_INSPIRED";
  primaryExchange: "BINANCE";
  fallbackExchange: "MEXC";
  realtimeTransport: "SSE";
  aiLayer: "DISABLED" | "AFTER_SCORING_V1";
}
