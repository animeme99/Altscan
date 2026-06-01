import type {
  AlertRecord,
  AlertWorkflowSnapshot,
  BtcDeepAnalysis,
  CoinDetail,
  DashboardSnapshot,
  DataSourceStatus,
  DeepAnalysisChartPoint,
  DeepSourceFreshness,
  JournalSignal,
  JournalWorkflowSnapshot,
  ManipulationRiskContext,
  MarketManipulationRisk,
  MarketLabSnapshot,
  MarketSnapshot,
  MarketQualitySnapshot,
  PublicConfig,
  RiskFlag,
  ScannerRow,
  TokenDeepAnalysis,
  TokenEventReplay,
  TokenPeerComparison,
  TradeabilityContext,
  TradeThesis
} from "./types";

const now = new Date("2026-05-03T00:30:00.000Z").toISOString();

export const publicConfig: PublicConfig = {
  appName: "AltIntel",
  accessMode: "PUBLIC_READ_ONLY",
  designSystem: "COHERE_INSPIRED",
  primaryExchange: "BINANCE",
  fallbackExchange: "MEXC",
  realtimeTransport: "SSE",
  aiLayer: "AFTER_SCORING_V1"
};

export const sourceStatuses: DataSourceStatus[] = [
  {
    key: "binance_ws",
    displayName: "Binance WebSocket",
    source: "BINANCE",
    category: "market",
    status: "ONLINE",
    lastUpdatedAt: now,
    latencyMs: 42,
    message: "Primary market stream healthy"
  },
  {
    key: "mexc_ws",
    displayName: "MEXC WebSocket",
    source: "MEXC",
    category: "market",
    status: "ONLINE",
    lastUpdatedAt: now,
    latencyMs: 68,
    message: "Fallback stream warm"
  },
  {
    key: "coinglass_p0",
    displayName: "CoinGlass P0",
    source: "COINGLASS",
    category: "derivatives",
    status: "DEGRADED",
    lastUpdatedAt: now,
    disabledReason: "Mock entitlement probe has two disabled P1 endpoints",
    message: "Core OI/funding/taker data available"
  },
  {
    key: "macro_news",
    displayName: "Macro News",
    source: "GDELT",
    category: "macro",
    status: "UNKNOWN",
    lastUpdatedAt: now,
    message: "Deferred until Phase 3"
  }
];

const btcNearResistance: RiskFlag = {
  type: "BTC_NEAR_RESISTANCE",
  severity: "MEDIUM",
  penalty: 8,
  reason: "BTC is compressing below a 4H resistance band."
};

const fundingHot: RiskFlag = {
  type: "FUNDING_HOT",
  severity: "HIGH",
  penalty: 22,
  reason: "Funding is elevated and long/short ratio is crowded long.",
  sourceMetrics: { fundingRatePct: 0.047, globalLongShortRatio: 1.91 }
};

const unlockNear: RiskFlag = {
  type: "UNLOCK_NEAR",
  severity: "MEDIUM",
  penalty: 10,
  reason: "A token unlock window is approaching within the configured lookahead."
};

const manipulationContexts: Record<"LINKUSDT" | "INJUSDT" | "ARBUSDT", ManipulationRiskContext> = {
  LINKUSDT: {
    riskScore: 34,
    exitLiquidityRiskScore: 29,
    riskLevel: "WATCH",
    phase: "NORMAL",
    phaseConfidence: 0.68,
    pattern: "NONE",
    strengthType: "ORGANIC",
    riskAction: "NORMAL_WATCH",
    floatRisk: "LOW",
    unlockedSupplyPct: 71,
    fdvToMarketCap: 1.4,
    futuresListedAt: "2020-09-01T00:00:00.000Z",
    futuresListingAgeDays: 2071,
    pipelineStage: "FUTURES_LISTED",
    oiChange1hPct: 2.4,
    depthThinnessScore: 22,
    depthChange1hPct: 4,
    liquidationCascadeRisk: 38,
    xHypeScore: 45,
    priceExtensionAtr: 1.2,
    abnormalityRadar: {
      oiAbnormality: 46,
      fundingHeat: 24,
      liquidationStress: 36,
      orderbookThinness: 22,
      priceExtension: 34,
      volumeSpike: 58,
      xHype: 45,
      lowFloatRisk: 18
    },
    reasons: ["Relative strength is supported by liquidity and neutral funding.", "Orderbook depth is not thin enough to classify as a low-float pump."],
    riskReductionConditions: ["Retest holds above the breakout zone.", "Funding remains neutral.", "CVD keeps confirming spot-led accumulation."]
  },
  INJUSDT: {
    riskScore: 78,
    exitLiquidityRiskScore: 84,
    riskLevel: "HIGH",
    phase: "DISTRIBUTION_RISK",
    phaseConfidence: 0.74,
    pattern: "LOW_FLOAT_LEVERAGE_PUMP",
    strengthType: "SUSPICIOUS_PUMP",
    riskAction: "DO_NOT_CHASE",
    floatRisk: "MEDIUM",
    unlockedSupplyPct: 31,
    fdvToMarketCap: 2.9,
    nextUnlock: { date: "2026-05-18", pctSupply: 2.8 },
    futuresListedAt: "2023-10-24T00:00:00.000Z",
    futuresListingAgeDays: 923,
    pipelineStage: "PUMP_ACTIVE",
    oiChange1hPct: 6.8,
    depthThinnessScore: 72,
    depthChange1hPct: -26,
    liquidationCascadeRisk: 82,
    xHypeScore: 66,
    priceExtensionAtr: 3.8,
    abnormalityRadar: {
      oiAbnormality: 86,
      fundingHeat: 91,
      liquidationStress: 82,
      orderbookThinness: 72,
      priceExtension: 84,
      volumeSpike: 79,
      xHype: 66,
      lowFloatRisk: 58
    },
    reasons: ["Price is extended while OI and funding are hot.", "Depth below price is thinning, increasing long-trap risk.", "CVD confirmation is weaker than the price impulse."],
    riskReductionConditions: ["Funding cools below hot-positive state.", "OI stabilizes without price collapse.", "Bid depth below price improves and CVD confirms accumulation."]
  },
  ARBUSDT: {
    riskScore: 56,
    exitLiquidityRiskScore: 53,
    riskLevel: "SUSPICIOUS",
    phase: "OI_BUILD",
    phaseConfidence: 0.62,
    pattern: "SLOW_TRAP_SQUEEZE",
    strengthType: "NARRATIVE_LED",
    riskAction: "LOW_FLOAT_PUMP_WATCH",
    floatRisk: "HIGH",
    unlockedSupplyPct: 23,
    fdvToMarketCap: 4.1,
    nextUnlock: { date: "2026-05-10", pctSupply: 3.2 },
    futuresListedAt: "2023-03-23T00:00:00.000Z",
    futuresListingAgeDays: 1137,
    pipelineStage: "OI_BUILDING",
    oiChange1hPct: 2.9,
    depthThinnessScore: 54,
    depthChange1hPct: -11,
    liquidationCascadeRisk: 58,
    xHypeScore: 61,
    priceExtensionAtr: 1.6,
    abnormalityRadar: {
      oiAbnormality: 58,
      fundingHeat: 36,
      liquidationStress: 52,
      orderbookThinness: 54,
      priceExtension: 38,
      volumeSpike: 55,
      xHype: 61,
      lowFloatRisk: 76
    },
    reasons: ["Float risk and upcoming unlock keep this in watch-only territory.", "OI is building while funding remains controlled.", "Catalyst reaction is still weak."],
    riskReductionConditions: ["Unlock pressure is absorbed.", "Funding stays neutral.", "Breakout retest holds with deeper bid support."]
  }
};

const tradeabilityContexts: Record<"LINKUSDT" | "INJUSDT" | "ARBUSDT", TradeabilityContext> = {
  LINKUSDT: {
    opportunityScore: 82,
    tradeabilityScore: 74,
    entryQuality: "B_ACCEPTABLE",
    entryQualityReason: "Retest zone is near current price and invalidation is clear, but BTC dominance is rising so this should not be chased.",
    entryZone: "18.20-18.45",
    invalidation: 17.7,
    riskRewardEstimate: 2.4,
    noTradeReasons: [{ type: "BTC_DOMINANCE_RISING", severity: "MEDIUM", reason: "BTC dominance is rising, so action is downgraded from buy watch to wait retest." }],
    contradictionScore: 22,
    contradictionLevel: "LOW",
    contradictions: ["Minor regime contradiction: BTC dominance is rising while LINK is outperforming."],
    pumpQuality: "HEALTHY",
    pumpQualityReasons: ["Funding is neutral.", "Liquidity is decent.", "CVD confirms the move.", "Sector support is improving."],
    liquidityTrapRisk: "LOW",
    liquidityTrapReasons: ["Bid depth is stable and spread remains tight."],
    catalystTiming: "CONFIRMATION",
    catalystTimingReason: "The official roadmap catalyst appeared around the breakout confirmation, not after a vertical move.",
    postPumpState: "HEALTHY_CONSOLIDATION",
    postPumpStateReason: "Price is holding above breakout zone while OI remains controlled.",
    marketPlaybookImpact: "Good in Altcoin Rotation, acceptable in a Low-Float Pump Cycle only after retest confirmation.",
    originalAction: "BUY_WATCH",
    finalAction: "WAIT_RETEST",
    downgradeReasons: ["Market regime is YELLOW.", "BTC dominance is rising.", "Entry should be closer to invalidation."],
    similarPatterns: [
      { label: "Clean Breakout Retest", similarityPct: 76, typicalRisk: "Retest failure if BTC rejects resistance." },
      { label: "Sector Rotation Continuation", similarityPct: 68, typicalRisk: "Leadership fades if breadth narrows." }
    ],
    humanWorkflow: { market: "YELLOW", candidate: "Strong", entry: "Acceptable after retest", finalDecision: "WAIT_RETEST" }
  },
  INJUSDT: {
    opportunityScore: 86,
    tradeabilityScore: 32,
    entryQuality: "F_DO_NOT_CHASE",
    entryQualityReason: "Price is far from a clean invalidation, funding is hot, OI expanded too quickly, and depth below price is thinning.",
    entryZone: null,
    invalidation: null,
    riskRewardEstimate: null,
    noTradeReasons: [
      { type: "FUNDING_OVERHEATED", severity: "HIGH", reason: "Funding is hot and crowded long risk is active." },
      { type: "PRICE_TOO_EXTENDED", severity: "HIGH", reason: "Price is extended from EMA20 and current invalidation is too far." },
      { type: "ORDERBOOK_DEPTH_COLLAPSED", severity: "HIGH", reason: "Bid depth below price dropped while ask depth increased." },
      { type: "EXIT_LIQUIDITY_RISK", severity: "HIGH", reason: "Low tradeability plus late hype creates exit-liquidity risk." }
    ],
    contradictionScore: 81,
    contradictionLevel: "HIGH",
    contradictions: ["Price is rising while CVD confirmation is weaker.", "Funding is hot without clean continuation.", "X attention increased after the move."],
    pumpQuality: "DANGEROUS",
    pumpQualityReasons: ["Funding is hot.", "OI spike is too fast.", "Orderbook depth is thin.", "Price is extended."],
    liquidityTrapRisk: "HIGH",
    liquidityTrapReasons: ["Bid depth below current price dropped 26% in 1H.", "Ask wall appeared above price.", "Slippage estimate increased."],
    catalystTiming: "LATE_HYPE",
    catalystTimingReason: "Attention and project posts are arriving after the pump, not before the move.",
    postPumpState: "DISTRIBUTION_RISK",
    postPumpStateReason: "Price is holding high while CVD weakens, funding stays hot, and ask depth increases.",
    marketPlaybookImpact: "Dangerous in Low-Float Pump Cycle; treat as do-not-chase until funding cools and depth recovers.",
    originalAction: "BUY_WATCH",
    finalAction: "AVOID_EXIT_LIQUIDITY_RISK",
    downgradeReasons: ["Entry quality is F.", "Funding is hot.", "Orderbook depth is thin.", "Exit-liquidity risk is high."],
    similarPatterns: [
      { label: "Fast Low-Float Listing Pump", similarityPct: 82, typicalRisk: "Sharp retrace after OI peak." },
      { label: "Short Squeeze Continuation", similarityPct: 67, typicalRisk: "High volatility and late entries punished." }
    ],
    humanWorkflow: { market: "YELLOW", candidate: "Hot but suspicious", entry: "Do not chase", finalDecision: "AVOID_EXIT_LIQUIDITY_RISK" }
  },
  ARBUSDT: {
    opportunityScore: 70,
    tradeabilityScore: 58,
    entryQuality: "C_LATE",
    entryQualityReason: "Setup is valid only above breakout and retest. Unlock risk and weak catalyst reaction keep current entry late.",
    entryZone: "1.31 breakout then retest",
    invalidation: 1.17,
    riskRewardEstimate: 1.6,
    noTradeReasons: [{ type: "TOKEN_UNLOCK_NEAR", severity: "MEDIUM", reason: "Upcoming unlock can pressure the setup and should cap action quality." }],
    contradictionScore: 46,
    contradictionLevel: "MEDIUM",
    contradictions: ["OI is building but catalyst reaction is weak.", "Sector breadth is mixed while ARB attempts breakout."],
    pumpQuality: "MIXED",
    pumpQualityReasons: ["Funding is neutral.", "OI is building.", "Unlock risk prevents a clean classification."],
    liquidityTrapRisk: "MEDIUM",
    liquidityTrapReasons: ["Depth is acceptable, but orderbook support needs to improve after breakout."],
    catalystTiming: "CONFIRMATION",
    catalystTimingReason: "Upgrade post arrived near setup development but has weak market reaction.",
    postPumpState: "SHORT_SQUEEZE_CONTINUATION",
    postPumpStateReason: "Compression plus controlled funding can support continuation if breakout confirms.",
    marketPlaybookImpact: "Better in Altcoin Rotation than in Low-Float Pump Cycle because unlock risk needs absorption.",
    originalAction: "WAIT_BREAKOUT",
    finalAction: "WAIT_BREAKOUT",
    downgradeReasons: ["No downgrade from original action; still requires breakout confirmation."],
    similarPatterns: [
      { label: "Slow Trap Squeeze", similarityPct: 64, typicalRisk: "Failed breakout if OI builds without spot demand." },
      { label: "Unlock Absorption Setup", similarityPct: 59, typicalRisk: "Supply pressure overwhelms technical setup." }
    ],
    humanWorkflow: { market: "YELLOW", candidate: "Watchlist", entry: "Late until breakout retest", finalDecision: "WAIT_BREAKOUT" }
  }
};

function market(symbol: string, price: number, change: number, volume: number, spread: number): MarketSnapshot {
  return {
    symbol,
    exchange: "BINANCE",
    price,
    priceChange24hPct: change,
    quoteVolume24h: volume,
    volume24h: Math.round(volume / price),
    bid: price * (1 - spread / 200),
    ask: price * (1 + spread / 200),
    spreadPct: spread,
    depth1PctBid: volume * 0.0025,
    depth1PctAsk: volume * 0.0023,
    updatedAt: now,
    sourceStatus: sourceStatuses[0]
  };
}

export const scannerRows: ScannerRow[] = [
  {
    rank: 1,
    symbol: "LINKUSDT",
    baseAsset: "LINK",
    sector: "Oracle",
    action: "WAIT_RETEST",
    marketPermission: "WATCH_ONLY",
    market: market("LINKUSDT", 18.42, 5.7, 386_000_000, 0.04),
    relativeStrength: { rsBtc4hPct: 2.1, rsBtc24hPct: 4.8, rsEth24hPct: 2.4, rankPercentile: 92 },
    technical: {
      trendState: "BULLISH",
      setupType: "BREAKOUT_RETEST",
      supportLevel: 17.7,
      resistanceLevel: 19.1,
      entryZone: "18.20-18.45",
      invalidation: 17.7,
      rsi14: 61,
      atrPct: 3.8,
      extensionRisk: 0.42
    },
    derivatives: {
      openInterestChange4hPct: 8.2,
      openInterestChange24hPct: 19.4,
      fundingRatePct: 0.012,
      fundingState: "NEUTRAL",
      globalLongShortRatio: 1.18,
      takerBuySellRatio: 1.24,
      cvdSlope: 0.68,
      liquidationBias: "SHORT_SQUEEZE"
    },
    riskFlags: [btcNearResistance],
    macroRisk: "MEDIUM",
    manipulation: manipulationContexts.LINKUSDT,
    tradeability: tradeabilityContexts.LINKUSDT,
    xCatalyst: {
      type: "ROADMAP",
      title: "Official roadmap implementation update",
      engagementZScore: 2.4,
      marketConfirmed: "CONFIRMED"
    },
    score: {
      relativeStrength: 86,
      technical: 80,
      derivatives: 83,
      liquidity: 88,
      liquidation: 70,
      xCatalyst: 45,
      macro: 60,
      riskPenalty: 8,
      finalScore: 82
    },
    updatedAt: now,
    explanation: {
      positiveReasons: [
        "Relative strength is positive versus BTC on 4H and 24H.",
        "OI increased with price while funding remains neutral.",
        "Official catalyst has market confirmation."
      ],
      negativeReasons: ["Market permission is WATCH_ONLY because BTC is near resistance."],
      topRisks: ["BTC_NEAR_RESISTANCE"],
      recommendedWaitCondition: "Wait for retest confirmation above 18.20 before upgrading action."
    }
  },
  {
    rank: 2,
    symbol: "INJUSDT",
    baseAsset: "INJ",
    sector: "DeFi",
    action: "AVOID_EXIT_LIQUIDITY_RISK",
    marketPermission: "WATCH_ONLY",
    market: market("INJUSDT", 31.14, 9.2, 274_000_000, 0.06),
    relativeStrength: { rsBtc4hPct: 3.7, rsBtc24hPct: 7.9, rsEth24hPct: 4.9, rankPercentile: 95 },
    technical: {
      trendState: "BULLISH",
      setupType: "TREND_CONTINUATION",
      supportLevel: 29.4,
      resistanceLevel: 32.8,
      entryZone: "29.80-30.40",
      invalidation: 28.9,
      rsi14: 74,
      atrPct: 5.1,
      extensionRisk: 0.78
    },
    derivatives: {
      openInterestChange4hPct: 14.6,
      openInterestChange24hPct: 32.1,
      fundingRatePct: 0.047,
      fundingState: "HOT_POSITIVE",
      globalLongShortRatio: 1.91,
      takerBuySellRatio: 1.31,
      cvdSlope: 0.52,
      liquidationBias: "LONG_SQUEEZE_RISK"
    },
    riskFlags: [
      fundingHot,
      { type: "PRICE_EXTENDED", severity: "MEDIUM", penalty: 12, reason: "Price is extended from EMA20." },
      { type: "EXIT_LIQUIDITY_RISK", severity: "HIGH", penalty: 24, reason: "Tradeability is poor while funding, OI, depth thinness, and late hype cluster together." },
      { type: "NO_CLEAN_ENTRY", severity: "HIGH", penalty: 18, reason: "No clean entry zone is close enough to a clear invalidation." }
    ],
    macroRisk: "MEDIUM",
    manipulation: manipulationContexts.INJUSDT,
    tradeability: tradeabilityContexts.INJUSDT,
    score: {
      relativeStrength: 92,
      technical: 76,
      derivatives: 64,
      liquidity: 82,
      liquidation: 55,
      xCatalyst: 20,
      macro: 60,
      riskPenalty: 58,
      finalScore: 52
    },
    updatedAt: now,
    explanation: {
      positiveReasons: ["Relative strength is high and trend remains constructive."],
      negativeReasons: ["Funding is hot, price is extended, and tradeability is poor enough to classify this as exit-liquidity risk."],
      topRisks: ["FUNDING_HOT", "PRICE_EXTENDED", "EXIT_LIQUIDITY_RISK", "NO_CLEAN_ENTRY"],
      recommendedWaitCondition: "Do not chase. Wait for funding reset, depth recovery, and a new structure with clear invalidation."
    }
  },
  {
    rank: 3,
    symbol: "ARBUSDT",
    baseAsset: "ARB",
    sector: "Layer 2",
    action: "WAIT_BREAKOUT",
    marketPermission: "WATCH_ONLY",
    market: market("ARBUSDT", 1.26, 3.1, 421_000_000, 0.03),
    relativeStrength: { rsBtc4hPct: 1.2, rsBtc24hPct: 2.6, rsEth24hPct: 0.8, rankPercentile: 78 },
    technical: {
      trendState: "NEUTRAL",
      setupType: "VOLATILITY_COMPRESSION_BREAKOUT",
      supportLevel: 1.18,
      resistanceLevel: 1.31,
      entryZone: "1.31 breakout then retest",
      invalidation: 1.17,
      rsi14: 54,
      atrPct: 3.2,
      extensionRisk: 0.21
    },
    derivatives: {
      openInterestChange4hPct: 5.3,
      openInterestChange24hPct: 12.4,
      fundingRatePct: 0.008,
      fundingState: "NEUTRAL",
      globalLongShortRatio: 1.09,
      takerBuySellRatio: 1.11,
      cvdSlope: 0.34,
      liquidationBias: "BALANCED"
    },
    riskFlags: [unlockNear],
    macroRisk: "MEDIUM",
    manipulation: manipulationContexts.ARBUSDT,
    tradeability: tradeabilityContexts.ARBUSDT,
    xCatalyst: {
      type: "UPGRADE",
      title: "Sequencer roadmap post",
      engagementZScore: 1.8,
      marketConfirmed: "WEAK_REACTION"
    },
    score: {
      relativeStrength: 76,
      technical: 74,
      derivatives: 75,
      liquidity: 91,
      liquidation: 62,
      xCatalyst: 38,
      macro: 60,
      riskPenalty: 10,
      finalScore: 70
    },
    updatedAt: now,
    explanation: {
      positiveReasons: ["Compression setup is visible and derivatives are not overheated."],
      negativeReasons: ["Unlock risk and weak catalyst reaction keep it below BUY WATCH."],
      topRisks: ["UNLOCK_NEAR"],
      recommendedWaitCondition: "Wait for a clean break and retest above 1.31."
    }
  }
];

export const marketManipulationRisk: MarketManipulationRisk = {
  riskLevel: "SUSPICIOUS",
  riskScore: 63,
  mainWarning: "Several low-float or leverage-led names are showing OI build, thin depth, and late X hype. Treat suspicious pumps separately from clean opportunities.",
  lowFloatPumpCount: 6,
  newFuturesListingCount: 3,
  oiSpikeThinBookCount: 4,
  fundingHotCount: 8,
  cvdDivergenceCount: 5,
  xHypeSpikeCount: 5,
  exitLiquidityRiskCount: 3,
  lowFloatPumpWatch: [
    { symbol: "COAI", project: "AI infrastructure", floatRisk: "EXTREME", futuresAge: "NEW", oiState: "HOT", fundingState: "NEUTRAL", depthState: "THIN", xHypeState: "HIGH", exitRisk: "EXTREME", phase: "PUMP_EXPANSION", score: 91 },
    { symbol: "MYX", project: "Perps protocol", floatRisk: "EXTREME", futuresAge: "RECENT", oiState: "HOT", fundingState: "HOT", depthState: "THIN", xHypeState: "MEDIUM", exitRisk: "EXTREME", phase: "SQUEEZE_RISK", score: 88 },
    { symbol: "PIPPIN", project: "Meme / AI agent", floatRisk: "MEDIUM", futuresAge: "RECENT", oiState: "BUILDING", fundingState: "HOT", depthState: "THIN", xHypeState: "HIGH", exitRisk: "HIGH", phase: "DISTRIBUTION_RISK", score: 79 },
    { symbol: "INJ", project: "DeFi", floatRisk: "MEDIUM", futuresAge: "OLD", oiState: "HOT", fundingState: "HOT", depthState: "THIN", xHypeState: "MEDIUM", exitRisk: "HIGH", phase: "DISTRIBUTION_RISK", score: 78 }
  ],
  listingPipeline: [
    { symbol: "TOKENA", stage: "FUTURES_LISTED", stageLabel: "Moved to Futures", daysInStage: 2, floatRisk: "HIGH", oiTrend: "RISING", note: "New futures access; watch OI and depth every 60s." },
    { symbol: "TOKENB", stage: "OI_BUILDING", stageLabel: "OI Building", daysInStage: 5, floatRisk: "HIGH", oiTrend: "HOT", note: "OI rising faster than spot liquidity." },
    { symbol: "TOKENC", stage: "BINANCE_ALPHA", stageLabel: "Alpha only", daysInStage: 1, floatRisk: "MEDIUM", oiTrend: "FLAT", note: "No futures yet; monitor listing transition." },
    { symbol: "INJ", stage: "PUMP_ACTIVE", stageLabel: "Pump active", daysInStage: 4, floatRisk: "MEDIUM", oiTrend: "HOT", note: "Price is extended with funding heat." }
  ],
  pumpPhaseDistribution: [
    { phase: "NORMAL", count: 210 },
    { phase: "NEW_LISTING_WATCH", count: 9 },
    { phase: "OI_BUILD", count: 12 },
    { phase: "PUMP_EXPANSION", count: 6 },
    { phase: "SQUEEZE_RISK", count: 4 },
    { phase: "DISTRIBUTION_RISK", count: 7 },
    { phase: "POST_DUMP", count: 3 }
  ],
  abnormalityRadar: {
    oiAbnormality: 72,
    fundingHeat: 66,
    liquidationStress: 61,
    orderbookThinness: 74,
    priceExtension: 69,
    volumeSpike: 71,
    xHype: 64,
    lowFloatRisk: 78
  }
};

export const marketQualitySnapshot: MarketQualitySnapshot = {
  playbook: {
    type: "LOW_FLOAT_PUMP_CYCLE",
    label: "Low-Float Pump Cycle",
    confidence: 78,
    reasons: [
      "9 coins have abnormal OI spikes.",
      "5 low-float names are overextended.",
      "Funding is hot in multiple recent futures listings.",
      "Altcoin breadth is not broad."
    ],
    scannerRule: "Prefer tradeability over raw opportunity. Strong coins without clean entry should be downgraded to wait, watch only, or avoid.",
    activeSession: {
      label: "US_SESSION",
      risk: "ELEVATED",
      reason: "US session volatility is elevated because macro headlines are active and BTC volatility is increasing."
    }
  },
  topNoTradeReasons: [
    { type: "FUNDING_OVERHEATED", label: "Funding hot", count: 12, severity: "HIGH" },
    { type: "PRICE_TOO_EXTENDED", label: "Price extended", count: 18, severity: "HIGH" },
    { type: "BTC_DOMINANCE_RISING", label: "BTC dominance rising", count: 1, severity: "MEDIUM" },
    { type: "OI_TRAP_DETECTED", label: "OI trap", count: 7, severity: "HIGH" },
    { type: "LOW_LIQUIDITY", label: "Low liquidity", count: 24, severity: "MEDIUM" }
  ],
  contradictionCount: 14,
  liquidityTrapWatch: {
    depthCollapseCount: 6,
    askWallCount: 4,
    spreadWideningCount: 9,
    warning: "Several hot names have thin bid depth, new ask walls, or widening spread. Treat them as liquidity trap candidates."
  },
  sessionMode: {
    label: "US_SESSION",
    risk: "ELEVATED",
    reason: "Macro headlines are active and BTC volatility is increasing during the US session."
  },
  scannerQuality: {
    buyWatchAverageMfePct: 4.8,
    waitRetestSuccessRatePct: 62,
    avoidWarningAccuracyPct: 71,
    exitRiskDrawdownAvoidedPct: 18,
    fundingHotWarningPerformance: "Funding Hot + CVD divergence is the strongest danger combo in the current journal sample.",
    cvdDivergenceWarningPerformance: "High contradiction signals had worse 24H MAE than clean retest signals."
  }
};

export const dashboardSnapshot: DashboardSnapshot = {
  generatedAt: now,
  marketRegime: "YELLOW",
  marketPermission: "WATCH_ONLY",
  regimeSummary: "Altcoin hunting is allowed only with confirmation. BTC is strong but near resistance.",
  btcContext: {
    price: 68420,
    trend: "4H sideways near resistance",
    volatility: "MEDIUM",
    dominancePct: 53.2
  },
  ethContext: {
    price: 3560,
    ethBtcTrend: "Neutral with slight relative weakness"
  },
  macroRisk: "MEDIUM",
  eventPressure: "BUILDING",
  topOpportunities: scannerRows,
  majorRisks: [
    { label: "Funding Hot", count: 8, severity: "HIGH" },
    { label: "Unlock Near", count: 4, severity: "MEDIUM" },
    { label: "Macro Events", count: 2, severity: "MEDIUM" }
  ],
  latestCatalysts: [
    { symbol: "LINK", title: "Roadmap implementation update", type: "ROADMAP", detectedAt: now },
    { symbol: "ARB", title: "Sequencer roadmap post", type: "UPGRADE", detectedAt: now }
  ],
  upcomingEvents: [
    { name: "US CPI", scheduledAt: "2026-05-04T12:30:00.000Z", importance: "HIGH" },
    { name: "FOMC speakers", scheduledAt: "2026-05-06T18:00:00.000Z", importance: "MEDIUM" }
  ],
  sourceStatuses,
  manipulationRisk: marketManipulationRisk,
  marketQuality: marketQualitySnapshot
};

export const journalSignals: JournalSignal[] = [
  {
    id: "sig-link-001",
    timestamp: "2026-05-02T19:00:00.000Z",
    symbol: "LINKUSDT",
    signalType: "BREAKOUT_RETEST",
    action: "WAIT_RETEST",
    score: 82,
    marketRegime: "YELLOW",
    macroRisk: "MEDIUM",
    entryPrice: 18.22,
    riskFlags: ["BTC_NEAR_RESISTANCE"],
    mfe1hPct: 1.2,
    mae1hPct: -0.4,
    mfe4hPct: 3.6,
    mae4hPct: -0.8,
    mfe24hPct: 6.1,
    mae24hPct: -1.1,
    outcome: "GOOD",
    notes: "Retest held; derivatives confirmation remained clean."
  },
  {
    id: "sig-inj-001",
    timestamp: "2026-05-02T14:00:00.000Z",
    symbol: "INJUSDT",
    signalType: "TREND_CONTINUATION",
    action: "WAIT_PULLBACK",
    score: 64,
    marketRegime: "YELLOW",
    macroRisk: "MEDIUM",
    entryPrice: 30.88,
    riskFlags: ["FUNDING_HOT", "PRICE_EXTENDED"],
    mfe1hPct: 0.7,
    mae1hPct: -1.4,
    mfe4hPct: 1.1,
    mae4hPct: -3.2,
    mfe24hPct: 2.4,
    mae24hPct: -5.8,
    outcome: "AVOID_WORKED",
    notes: "Funding heat correctly warned against chasing."
  },
  {
    id: "sig-myx-001",
    timestamp: "2026-05-02T08:00:00.000Z",
    symbol: "MYXUSDT",
    signalType: "TREND_CONTINUATION",
    action: "AVOID_EXIT_LIQUIDITY_RISK",
    score: 38,
    marketRegime: "YELLOW",
    macroRisk: "MEDIUM",
    entryPrice: 3.26,
    riskFlags: ["LOW_FLOAT_PUMP", "FUNDING_HOT", "ORDERBOOK_DEPTH_COLLAPSED", "EXIT_LIQUIDITY_RISK"],
    mfe1hPct: 2.8,
    mae1hPct: -4.6,
    mfe4hPct: 5.2,
    mae4hPct: -12.4,
    mfe24hPct: 8.1,
    mae24hPct: -21.8,
    outcome: "AVOID_WORKED",
    notes: "Exit-liquidity warning fired before the largest drawdown window."
  },
  {
    id: "sig-arb-001",
    timestamp: "2026-05-01T23:00:00.000Z",
    symbol: "ARBUSDT",
    signalType: "VOLATILITY_COMPRESSION_BREAKOUT",
    action: "WAIT_BREAKOUT",
    score: 70,
    marketRegime: "YELLOW",
    macroRisk: "MEDIUM",
    entryPrice: 1.26,
    riskFlags: ["UNLOCK_NEAR"],
    mfe1hPct: 0.4,
    mae1hPct: -0.3,
    mfe4hPct: 1.6,
    mae4hPct: -1.1,
    mfe24hPct: 2.2,
    mae24hPct: -2.7,
    outcome: "NEUTRAL",
    notes: "Breakout did not confirm; unlock risk kept the setup in watch-only state."
  },
  {
    id: "sig-wld-001",
    timestamp: "2026-05-01T18:00:00.000Z",
    symbol: "WLDUSDT",
    signalType: "TREND_CONTINUATION",
    action: "AVOID_FUNDING_HOT",
    score: 58,
    marketRegime: "YELLOW",
    macroRisk: "MEDIUM",
    entryPrice: 4.88,
    riskFlags: ["FUNDING_HOT", "CVD_DIVERGENCE", "PRICE_EXTENDED"],
    mfe1hPct: 1.9,
    mae1hPct: -2.8,
    mfe4hPct: 2.6,
    mae4hPct: -6.4,
    mfe24hPct: 4.1,
    mae24hPct: -13.2,
    outcome: "AVOID_WORKED",
    notes: "Funding hot plus CVD divergence correctly marked the move as unhealthy."
  }
];

export const marketLabSnapshot: MarketLabSnapshot = {
  generatedAt: now,
  regime: {
    ...dashboardSnapshot.btcContext,
    stablecoinMarketCapChangePct: 0.8,
    fearGreed: 68,
    coinbasePremiumPct: 0.12
  },
  derivativesLeaders: scannerRows.map((row) => ({
    symbol: row.symbol,
    oiChange4hPct: row.derivatives.openInterestChange4hPct,
    fundingRatePct: row.derivatives.fundingRatePct,
    action: row.action
  })),
  liquidationRisks: [
    { symbol: "INJUSDT", side: "LONG", clusterDistancePct: 2.1, severity: "HIGH" },
    { symbol: "LINKUSDT", side: "SHORT", clusterDistancePct: 3.4, severity: "MEDIUM" }
  ],
  orderbookWalls: [
    { symbol: "LINKUSDT", side: "ASK", distancePct: 3.7, notionalUsd: 4_200_000 },
    { symbol: "ARBUSDT", side: "BID", distancePct: 2.4, notionalUsd: 2_800_000 }
  ],
  macroTopics: [
    { topic: "CPI", risk: "MEDIUM", articleCount1h: 18 },
    { topic: "Treasury yields", risk: "LOW", articleCount1h: 9 }
  ],
  tokenUnlocks: [{ symbol: "ARB", date: "2026-05-10", amountUsd: 48_000_000, severity: "MEDIUM" }],
  manipulationRisk: marketManipulationRisk,
  marketQuality: marketQualitySnapshot
};

export const alerts: AlertRecord[] = [
  {
    id: "alert-001",
    timestamp: now,
    type: "ACTION_CHANGED",
    symbol: "LINKUSDT",
    action: "WAIT_RETEST",
    score: 82,
    reason: "Score crossed 80 but market permission remains WATCH_ONLY.",
    riskFlags: ["BTC_NEAR_RESISTANCE"],
    detailUrl: "/analysis/LINKUSDT",
    category: "Tradeability",
    severity: "MEDIUM",
    trigger: "Opportunity score crossed 80 while BTC remained near resistance.",
    changes: ["Opportunity score improved, but market permission did not upgrade.", "BTC resistance keeps this as a wait-retest setup.", "Entry quality must be confirmed before any stronger action label."],
    recommendedAction: "Open Deep Analysis and wait for retest confirmation before upgrading the label.",
    sourceFreshness: buildDeepSourceFreshness(scannerRows[0])
  },
  {
    id: "alert-002",
    timestamp: now,
    type: "FUNDING_HOT",
    symbol: "INJUSDT",
    action: "WAIT_PULLBACK",
    score: 64,
    reason: "Funding and crowded long risk are elevated.",
    riskFlags: ["FUNDING_HOT"],
    detailUrl: "/analysis/INJUSDT",
    category: "Manipulation",
    severity: "HIGH",
    trigger: "Funding moved from neutral into hot-positive territory after price extension.",
    changes: ["Funding moved from neutral into hot-positive territory.", "Crowded long risk increased.", "Momentum entries should be downgraded to pullback or avoid-chase plans."],
    recommendedAction: "Keep this out of BUY WATCH until funding cools and CVD confirms.",
    sourceFreshness: buildDeepSourceFreshness(scannerRows[1])
  },
  {
    id: "alert-003",
    timestamp: now,
    type: "EXIT_LIQUIDITY_RISK_HIGH",
    symbol: "INJUSDT",
    action: "WAIT_PULLBACK",
    score: 64,
    reason: "Exit-liquidity risk is high because price is extended while OI, funding heat, and orderbook thinness are clustered.",
    riskFlags: ["FUNDING_HOT", "PRICE_EXTENDED"],
    detailUrl: "/analysis/INJUSDT",
    category: "Danger",
    severity: "HIGH",
    trigger: "Exit-liquidity score moved above 80 with clustered leverage and liquidity risks.",
    changes: ["Exit-liquidity score moved above the high-risk threshold.", "Funding, price extension, and orderbook thinness are clustered.", "Action must remain watch-only or avoid until depth recovers."],
    recommendedAction: "Do not chase. Watch for funding reset, depth recovery, and a new consolidation base.",
    sourceFreshness: buildDeepSourceFreshness(scannerRows[1])
  },
  {
    id: "alert-004",
    timestamp: now,
    type: "ORDERBOOK_DEPTH_COLLAPSE",
    symbol: "MYXUSDT",
    action: "AVOID_EXIT_LIQUIDITY_RISK",
    score: 38,
    reason: "Bid depth below price collapsed while OI and price extension stayed elevated.",
    riskFlags: ["LOW_FLOAT_PUMP", "ORDERBOOK_DEPTH_COLLAPSED", "EXIT_LIQUIDITY_RISK"],
    detailUrl: "/analysis/MYXUSDT",
    category: "Liquidity",
    severity: "HIGH",
    trigger: "Depth change crossed the collapse threshold on a low-float futures name.",
    changes: ["Bid depth below current price dropped sharply.", "Ask-side pressure increased above the pump zone.", "The liquidity trap detector upgraded risk to high."],
    recommendedAction: "Classify as suspicious pump. Avoid until bid depth returns and price builds a new base.",
    sourceFreshness: buildDeepSourceFreshness(createMyxScannerRow())
  },
  {
    id: "alert-005",
    timestamp: now,
    type: "PUMP_PHASE_CHANGED",
    symbol: "MYXUSDT",
    action: "AVOID_EXIT_LIQUIDITY_RISK",
    score: 38,
    reason: "Pump classifier moved from OI build into squeeze risk with low float and recent futures access.",
    riskFlags: ["LOW_FLOAT_PUMP", "FUNDING_HOT", "CONTRADICTION_HIGH"],
    detailUrl: "/analysis/MYXUSDT",
    category: "Manipulation",
    severity: "HIGH",
    trigger: "Pump phase changed to squeeze risk.",
    changes: ["OI accelerated faster than clean structure.", "Funding stayed hot while CVD weakened.", "Late hype increased after price expansion."],
    recommendedAction: "Keep in Suspicious Pumps and Do Not Chase buckets.",
    sourceFreshness: buildDeepSourceFreshness(createMyxScannerRow())
  },
  {
    id: "alert-006",
    timestamp: now,
    type: "X_CATALYST_DETECTED",
    symbol: "ARBUSDT",
    action: "WAIT_BREAKOUT",
    score: 70,
    reason: "Official catalyst detected, but market reaction is weak and unlock risk remains active.",
    riskFlags: ["UNLOCK_NEAR"],
    detailUrl: "/analysis/ARBUSDT",
    category: "Catalyst",
    severity: "MEDIUM",
    trigger: "Official project post detected with weak market confirmation.",
    changes: ["Catalyst score improved, but price reaction is not confirmed.", "Unlock risk remains near.", "Action stays wait-breakout, not buy-watch."],
    recommendedAction: "Wait for breakout and retest confirmation above 1.31.",
    sourceFreshness: buildDeepSourceFreshness(scannerRows[2])
  }
];

export const alertWorkflowSnapshot: AlertWorkflowSnapshot = {
  generatedAt: now,
  alerts,
  marketState: {
    regime: dashboardSnapshot.marketRegime,
    permission: dashboardSnapshot.marketPermission,
    playbook: marketQualitySnapshot.playbook.label,
    riskBias: "Danger-first: no-trade and exit-liquidity alerts stay above opportunity alerts."
  },
  templates: [
    { id: "tpl-score-80", label: "Score crosses 80", group: "Opportunity", severity: "MEDIUM", logic: "Candidate score crosses watch threshold while market permission is not RED.", defaultEnabled: true, guardrails: ["Market regime must not be RED.", "Critical risk flags cannot be active."] },
    { id: "tpl-buy-watch", label: "Action becomes BUY WATCH", group: "Opportunity", severity: "MEDIUM", logic: "Action upgrades only when tradeability is clean and no critical risk is active.", defaultEnabled: true, guardrails: ["Entry quality must be A or B.", "Funding must not be hot."] },
    { id: "tpl-entry-zone", label: "Price enters entry zone", group: "Tradeability", severity: "MEDIUM", logic: "Price enters planned zone with invalidation still close enough.", defaultEnabled: true, guardrails: ["Invalidation must be defined.", "Risk/reward must remain acceptable."] },
    { id: "tpl-retest", label: "Retest confirmed", group: "Tradeability", severity: "MEDIUM", logic: "Breakout retest holds while funding stays neutral.", defaultEnabled: true, guardrails: ["CVD cannot diverge.", "BTC permission cannot be RISK_OFF."] },
    { id: "tpl-low-float-oi", label: "OI spike on low-float coin", group: "Manipulation", severity: "HIGH", logic: "Low float, futures access, and abnormal OI expansion cluster together.", defaultEnabled: true, guardrails: ["Classify as watch-only or avoid until liquidity improves."] },
    { id: "tpl-funding-pump", label: "Funding hot after pump", group: "Manipulation", severity: "HIGH", logic: "Funding turns hot after price extension, increasing late chase risk.", defaultEnabled: true, guardrails: ["Never upgrade to BUY WATCH while funding is hot."] },
    { id: "tpl-depth-collapse", label: "Orderbook depth collapse", group: "Liquidity", severity: "HIGH", logic: "Bid depth below price drops while spread or ask wall pressure rises.", defaultEnabled: true, guardrails: ["Require depth recovery before action can improve."] },
    { id: "tpl-exit-risk", label: "Exit-Liquidity Risk > 80", group: "Danger", severity: "HIGH", logic: "Tradeability is poor while extension, OI, funding, and depth risk are clustered.", defaultEnabled: true, guardrails: ["Force avoid/watch-only labels."] },
    { id: "tpl-phase-change", label: "Pump phase changed", group: "Manipulation", severity: "HIGH", logic: "Classifier moves from OI build or pump expansion into distribution risk.", defaultEnabled: true, guardrails: ["Require human review before any opportunity alert."] },
    { id: "tpl-late-hype", label: "X hype after price pump", group: "Catalyst", severity: "MEDIUM", logic: "Catalyst attention arrives after the move and should increase chase risk.", defaultEnabled: true, guardrails: ["Increase exit-liquidity risk when price is extended."] }
  ],
  watchlists: [
    { id: "clean-opportunities", label: "Clean Opportunities", count: 4, symbols: ["LINK", "SOL", "NEAR"], tone: "green", note: "High score with acceptable tradeability." },
    { id: "early-heat", label: "Early Heat", count: 6, symbols: ["ARB", "OP", "TIA"], tone: "blue", note: "Improving before obvious top ranking." },
    { id: "squeeze-watch", label: "Squeeze Watch", count: 5, symbols: ["LINK", "ARB", "INJ"], tone: "amber", note: "OI build or liquidation pressure needs confirmation." },
    { id: "suspicious-pumps", label: "Suspicious Pumps", count: 7, symbols: ["COAI", "MYX", "INJ"], tone: "red", note: "Low float, hot OI, or thin depth." },
    { id: "do-not-chase", label: "Do Not Chase", count: 9, symbols: ["INJ", "WLD", "MYX"], tone: "red", note: "No clean entry or high exit-liquidity risk." },
    { id: "post-dump-watch", label: "Post-Dump Watch", count: 3, symbols: ["PIPPIN", "TOKENB"], tone: "neutral", note: "Wait for survival pattern after flush." }
  ],
  suspiciousPumps: [
    { symbol: "COAI", riskScore: 91, phase: "PUMP_EXPANSION", futuresAge: "NEW", floatRisk: "EXTREME", oi4hPct: 38, fundingState: "NEUTRAL", depthState: "THIN", action: "Do not chase", detailUrl: "/analysis/COAIUSDT" },
    { symbol: "MYX", riskScore: 88, phase: "SQUEEZE_RISK", futuresAge: "RECENT", floatRisk: "EXTREME", oi4hPct: 31, fundingState: "HOT", depthState: "THIN", action: "Watch only", detailUrl: "/analysis/MYXUSDT" },
    { symbol: "INJ", riskScore: 78, phase: "DISTRIBUTION_RISK", futuresAge: "OLD", floatRisk: "MEDIUM", oi4hPct: 14.6, fundingState: "HOT", depthState: "THIN", action: "Avoid chase", detailUrl: "/analysis/INJUSDT" }
  ],
  sourceFreshness: buildDeepSourceFreshness(scannerRows[0])
};

export const journalWorkflowSnapshot: JournalWorkflowSnapshot = {
  generatedAt: now,
  signals: journalSignals,
  headlineMetrics: [
    { id: "avoided-traps", label: "Avoided Trap Count", value: "7", detail: "Avoid alerts that later dumped", tone: "green" },
    { id: "false-positive-risk", label: "False Positive Risk Alert", value: "2", detail: "Risk fired but coin held", tone: "amber" },
    { id: "missed-pump", label: "Missed Pump", value: "3", detail: "Pump started before alert", tone: "red" },
    { id: "caught-early-pump", label: "Caught Early Pump", value: "4", detail: "OI build caught pre-expansion", tone: "blue" },
    { id: "exit-risk-mae", label: "Avg Drawdown After Exit Risk", value: "-18%", detail: "24H MAE when risk > 80", tone: "red" }
  ],
  replayFrames: [
    { label: "T-24H", price: 42, openInterest: 35, funding: 28, depth: 71, note: "Normal watch" },
    { label: "T-12H", price: 48, openInterest: 44, funding: 31, depth: 68, note: "OI starts building" },
    { label: "T-4H", price: 63, openInterest: 72, funding: 58, depth: 53, note: "Pump expansion" },
    { label: "Event", price: 86, openInterest: 88, funding: 81, depth: 36, note: "Exit risk fired" },
    { label: "T+4H", price: 69, openInterest: 76, funding: 74, depth: 41, note: "Distribution risk" },
    { label: "T+24H", price: 54, openInterest: 49, funding: 42, depth: 58, note: "Risk alert worked" }
  ],
  patternCases: [
    { id: "fast-low-float", label: "Fast Low-Float Listing Pump", similarityPct: 82, outcome: "Sharp retrace after OI peak", risk: "Extreme", lesson: "Do not chase late hype after futures access and thin depth." },
    { id: "myx-slow-squeeze", label: "MYX-Style Slow Trap Squeeze", similarityPct: 74, outcome: "Squeeze after long consolidation", risk: "High", lesson: "OI build during flat price can be squeeze loading, not clean demand." },
    { id: "clean-retest", label: "Clean Breakout Retest", similarityPct: 76, outcome: "Continuation after held retest", risk: "Medium", lesson: "Neutral funding plus CVD confirmation gives better tradeability." },
    { id: "post-dump-bounce", label: "Post-Dump Dead Cat Bounce", similarityPct: 61, outcome: "Bounce failed after weak depth recovery", risk: "High", lesson: "Depth recovery must confirm before post-dump watch becomes viable." }
  ],
  quality: {
    ...marketQualitySnapshot.scannerQuality,
    falsePositiveRatePct: 18,
    missedPumpCount: 3,
    caughtEarlyPumpCount: 4
  },
  actionPerformance: [
    { label: "WAIT RETEST", valuePct: 62, tone: "green", detail: "Retest plans resolved cleanly" },
    { label: "BUY WATCH", valuePct: 48, tone: "green", detail: "Average MFE remains positive when entry quality is A/B" },
    { label: "WAIT BREAKOUT", valuePct: 41, tone: "amber", detail: "Needs more confirmation under YELLOW regime" },
    { label: "DO NOT CHASE", valuePct: 71, tone: "red", detail: "Avoid warnings prevented poor follow-through" },
    { label: "EXIT RISK > 80", valuePct: 82, tone: "red", detail: "Strong drawdown-avoidance signal" }
  ],
  riskFlagPerformance: [
    { label: "Funding Hot + CVD Divergence", scorePct: 91, tone: "red", note: "Strongest danger combo in current samples." },
    { label: "Exit Risk > 80", scorePct: 82, tone: "red", note: "Best drawdown-avoidance alert." },
    { label: "No Clean Entry", scorePct: 73, tone: "amber", note: "Useful when paired with extension or hot funding." },
    { label: "Orderbook Depth Collapse", scorePct: 64, tone: "amber", note: "Needs live 60s snapshots to improve precision." },
    { label: "BTC Dominance Rising", scorePct: 55, tone: "amber", note: "Works best as a downgrade factor, not standalone avoid." }
  ]
};

export const tradeThesis: TradeThesis = {
  symbol: "LINKUSDT",
  stance: "WAIT_RETEST",
  confidence: 0.72,
  bullCase: [
    "Relative strength remains positive across 4H and 24H windows.",
    "OI is rising with price while funding remains neutral.",
    "Official roadmap catalyst has market confirmation."
  ],
  bearCase: ["BTC is near resistance.", "A downside liquidation cluster sits below local support."],
  confirmationNeeded: ["Retest holds above 18.20.", "CVD continues rising.", "Funding remains neutral."],
  mainRisk: "BTC_NEAR_RESISTANCE",
  humanDecisionRequired: true,
  generatedAt: now,
  agentInsights: [
    {
      agentName: "risk-gatekeeper",
      version: "0.1.0",
      generatedAt: now,
      confidence: 0.77,
      summary: "Setup is constructive but should not be chased while BTC is pinned below resistance.",
      findings: ["Derivatives are supportive.", "Liquidity is deep enough for default watch size."],
      risks: ["Market permission is WATCH_ONLY."],
      sourceFreshness: sourceStatuses
    }
  ]
};

export function getCoinDetail(symbol: string): CoinDetail {
  return buildCoinDetail(resolveCoinRow(symbol));
}

export function getTokenDeepAnalysis(symbol: string): TokenDeepAnalysis {
  const row = resolveCoinRow(symbol);
  const detail = buildCoinDetail(row);
  const tradeability = row.tradeability ?? tradeabilityContexts.LINKUSDT;
  const manipulation = row.manipulation ?? manipulationContexts.LINKUSDT;
  return {
    generatedAt: new Date().toISOString(),
    symbol: row.symbol,
    baseAsset: row.baseAsset,
    sector: row.sector,
    header: {
      ...detail.header,
      opportunityScore: tradeability.opportunityScore,
      tradeabilityScore: tradeability.tradeabilityScore,
      entryQuality: tradeability.entryQuality,
      manipulationRiskScore: manipulation.riskScore
    },
    decisionStack: {
      market: tradeability.humanWorkflow.market,
      candidate: tradeability.humanWorkflow.candidate,
      entry: tradeability.humanWorkflow.entry,
      danger: manipulation.riskAction.replaceAll("_", " "),
      finalDecision: tradeability.humanWorkflow.finalDecision
    },
    coinDetail: detail,
    chartStack: buildDeepChartStack(row),
    eventReplay: buildTokenEventReplay(row),
    peerComparison: buildTokenPeerComparison(row),
    sourceFreshness: buildDeepSourceFreshness(row)
  };
}

export function getBtcDeepAnalysis(): BtcDeepAnalysis {
  const price = dashboardSnapshot.btcContext.price;
  return {
    generatedAt: new Date().toISOString(),
    symbol: "BTCUSDT",
    price,
    regime: dashboardSnapshot.marketRegime,
    marketPermission: "SELECTIVE_WATCH",
    confidence: 68,
    summary: "BTC structure is constructive, but dominance is rising and breadth is mixed. Altcoin exposure should remain selective until BTC clears resistance or breadth expands.",
    btcContext: dashboardSnapshot.btcContext,
    macroRisk: dashboardSnapshot.macroRisk,
    dominance: {
      btcDominancePct: dashboardSnapshot.btcContext.dominancePct,
      dominanceState: "Rising dominance pressure",
      ethBtcState: dashboardSnapshot.ethContext.ethBtcTrend,
      altPressure: "BTC_DOMINANT"
    },
    derivatives: {
      openInterestChange4hPct: 4.8,
      openInterestChange24hPct: 11.6,
      fundingRatePct: 0.018,
      fundingState: "MILD_POSITIVE",
      globalLongShortRatio: 1.34,
      takerBuySellRatio: 1.08,
      cvdSlope: 0.41,
      liquidationBias: "BALANCED"
    },
    chartStack: buildBtcDeepChartStack(price),
    scenarios: [
      {
        label: "Bullish Continuation",
        probabilityPct: 34,
        triggers: ["4H close above $69,900", "BTC.D stops rising", "ETH/BTC turns up", "Breadth expands above EMA20"],
        scannerImpact: "Allow clean BUY WATCH candidates only when tradeability is A/B.",
        risk: "Failed breakout keeps altcoin entries vulnerable."
      },
      {
        label: "Selective Chop",
        probabilityPct: 46,
        triggers: ["BTC holds range", "BTC.D remains firm", "Breadth mixed", "Funding heat isolated"],
        scannerImpact: "Default scanner actions stay WAIT_RETEST, WAIT_PULLBACK, and WATCH_ONLY.",
        risk: "Chasing extended alts becomes low quality."
      },
      {
        label: "Risk-Off Breakdown",
        probabilityPct: 20,
        triggers: ["BTC loses $66,000", "Alt breadth collapses", "Long liquidations accelerate", "Macro risk rises"],
        scannerImpact: "Suppress BUY WATCH and downgrade bullish labels to WATCH_ONLY or AVOID.",
        risk: "High-score alts can fail if BTC breaks support."
      }
    ],
    marketImpactRules: [
      { condition: "BTC breaks resistance", scannerRule: "Allow stronger watch labels", allowedAction: "BUY WATCH / WAIT RETEST", downgrade: "None if tradeability is clean" },
      { condition: "BTC near resistance", scannerRule: "Require retest or pullback", allowedAction: "WAIT RETEST", downgrade: "BUY WATCH -> WAIT RETEST" },
      { condition: "BTC.D rising", scannerRule: "Suppress broad alt chasing", allowedAction: "WATCH ONLY", downgrade: "BUY WATCH -> WATCH ONLY" },
      { condition: "BTC loses support", scannerRule: "Risk-off scanner", allowedAction: "AVOID / WATCH ONLY", downgrade: "All bullish labels -> AVOID/WATCH ONLY" }
    ],
    eventReplay: [
      { label: "T-24H", priceMovePct: -0.6, oiMovePct: 1.2, fundingState: "NEUTRAL", depthState: "HEALTHY", event: "Range hold", interpretation: "BTC held support but did not improve alt permission." },
      { label: "T-12H", priceMovePct: 0.8, oiMovePct: 2.8, fundingState: "NEUTRAL", depthState: "HEALTHY", event: "OI build", interpretation: "Leverage started building without stress." },
      { label: "T-4H", priceMovePct: 1.4, oiMovePct: 4.8, fundingState: "MILD_POSITIVE", depthState: "HEALTHY", event: "Resistance approach", interpretation: "BTC moved toward resistance; scanner should require retests." },
      { label: "Now", priceMovePct: 1.9, oiMovePct: 5.2, fundingState: "MILD_POSITIVE", depthState: "THIN", event: "Dominance pressure", interpretation: "BTC is constructive but alt pressure remains selective." }
    ],
    sourceFreshness: buildDeepSourceFreshness(scannerRows[0])
  };
}

function buildCoinDetail(row: ScannerRow): CoinDetail {
  return {
    symbol: row.symbol,
    header: {
      symbol: row.symbol,
      sector: row.sector,
      action: row.action,
      marketPermission: row.marketPermission,
      riskFlags: row.riskFlags,
      updatedAt: row.updatedAt,
      score: row.score,
      price: row.market.price
    },
    decisionSummary: {
      reason: row.explanation.positiveReasons.join(" "),
      risk: row.explanation.negativeReasons.join(" "),
      plan: row.explanation.recommendedWaitCondition
    },
    market: row.market,
    technical: row.technical,
    derivatives: row.derivatives,
    manipulation: row.manipulation,
    tradeability: row.tradeability,
    score: row.score,
    explanation: row.explanation,
    chart: Array.from({ length: 36 }).map((_, index) => ({
      time: `${index}:00`,
      close: Number((row.market.price * (0.94 + index * 0.003 + Math.sin(index / 2) * 0.01)).toFixed(4)),
      volume: Math.round(800_000 + Math.sin(index) * 120_000 + index * 8_000)
    })),
    tabs: {
      liquidation: [
        { level: row.market.price * 0.96, side: "LONG", notionalUsd: 3_200_000 },
        { level: row.market.price * 1.04, side: "SHORT", notionalUsd: 4_900_000 }
      ],
      orderbook: Array.from({ length: 8 }).map((_, index) => ({
        price: Number((row.market.price * (0.98 + index * 0.006)).toFixed(4)),
        bidSize: Math.round(1_000_000 + index * 130_000),
        askSize: Math.round(1_140_000 + (7 - index) * 125_000)
      })),
      xPosts: row.xCatalyst
        ? [
            {
              id: `${row.symbol}-x-1`,
              title: row.xCatalyst.title,
              type: row.xCatalyst.type,
              postedAt: now,
              reaction: row.xCatalyst.marketConfirmed
            }
          ]
        : [],
      unlocks: row.riskFlags.some((flag) => flag.type === "UNLOCK_NEAR")
        ? [{ date: "2026-05-10", amountUsd: 48_000_000, severity: "MEDIUM" }]
        : [],
      journal: journalSignals.filter((signal) => signal.symbol === row.symbol)
    }
  };
}

function resolveCoinRow(symbol: string): ScannerRow {
  const normalized = symbol.toUpperCase().replace("/", "");
  const withUsdt = normalized.endsWith("USDT") ? normalized : `${normalized}USDT`;
  if (withUsdt === "MYXUSDT") return createMyxScannerRow();
  return scannerRows.find((item) => item.symbol === withUsdt || item.baseAsset === normalized) ?? scannerRows[0];
}

function createMyxScannerRow(): ScannerRow {
  const base = scannerRows[1];
  const manipulation: ManipulationRiskContext = {
    ...manipulationContexts.INJUSDT,
    riskScore: 92,
    exitLiquidityRiskScore: 94,
    riskLevel: "EXTREME",
    phase: "SQUEEZE_RISK",
    phaseConfidence: 0.81,
    pattern: "SLOW_TRAP_SQUEEZE",
    strengthType: "LOW_FLOAT_SQUEEZE",
    floatRisk: "EXTREME",
    unlockedSupplyPct: 9.21,
    fdvToMarketCap: 10.8,
    futuresListedAt: "2026-04-29T00:00:00.000Z",
    futuresListingAgeDays: 4,
    pipelineStage: "PUMP_ACTIVE",
    oiChange1hPct: 14.2,
    depthThinnessScore: 91,
    depthChange1hPct: -42,
    liquidationCascadeRisk: 93,
    xHypeScore: 88,
    priceExtensionAtr: 5.4,
    reasons: ["Low float and recent futures access create leverage-pump risk.", "OI is expanding faster than clean structure.", "Bid depth below price collapsed while late hype increased."],
    riskReductionConditions: ["Funding cools materially.", "Price consolidates above the pump base.", "Bid depth returns below current price.", "CVD confirms real demand instead of leverage-only flow."]
  };
  const tradeability: TradeabilityContext = {
    ...tradeabilityContexts.INJUSDT,
    opportunityScore: 88,
    tradeabilityScore: 24,
    entryQuality: "F_DO_NOT_CHASE",
    entryQualityReason: "Price is vertical, funding is hot, depth is thin, and there is no clean invalidation close enough to support a controlled entry.",
    noTradeReasons: [
      { type: "LOW_FLOAT_PUMP", severity: "HIGH", reason: "Unlocked supply is low and futures access is recent." },
      { type: "EXIT_LIQUIDITY_RISK", severity: "HIGH", reason: "OI, funding, thin depth, price extension, and late hype are clustered." },
      { type: "NO_CLEAN_INVALIDATION", severity: "HIGH", reason: "Nearest invalidation is too far from current price." }
    ],
    contradictionScore: 88,
    contradictionLevel: "HIGH",
    pumpQuality: "DANGEROUS",
    liquidityTrapRisk: "HIGH",
    catalystTiming: "LATE_HYPE",
    marketPlaybookImpact: "Highly dangerous in Low-Float Pump Cycle; classify as suspicious hot and do not chase.",
    finalAction: "AVOID_EXIT_LIQUIDITY_RISK",
    similarPatterns: [
      { label: "MYX-Style Slow Trap Squeeze", similarityPct: 86, typicalRisk: "Late longs get trapped after squeeze exhaustion." },
      { label: "Fast Low-Float Listing Pump", similarityPct: 79, typicalRisk: "Sharp retrace after OI peak." }
    ],
    humanWorkflow: { market: "YELLOW", candidate: "Suspicious hot", entry: "Do not chase", finalDecision: "AVOID_EXIT_LIQUIDITY_RISK" }
  };
  return {
    ...base,
    rank: 4,
    symbol: "MYXUSDT",
    baseAsset: "MYX",
    sector: "Perps",
    action: "AVOID_EXIT_LIQUIDITY_RISK",
    market: market("MYXUSDT", 3.42, 42.6, 188_000_000, 0.18),
    relativeStrength: { rsBtc4hPct: 9.4, rsBtc24hPct: 38.2, rsEth24hPct: 31.4, rankPercentile: 99 },
    technical: {
      trendState: "BULLISH",
      setupType: "TREND_CONTINUATION",
      supportLevel: 2.28,
      resistanceLevel: 3.74,
      entryZone: "None - wait for reset",
      invalidation: 2.18,
      rsi14: 84,
      atrPct: 12.4,
      extensionRisk: 0.94
    },
    derivatives: {
      openInterestChange4hPct: 38.4,
      openInterestChange24hPct: 116.2,
      fundingRatePct: 0.082,
      fundingState: "HOT_POSITIVE",
      globalLongShortRatio: 2.42,
      takerBuySellRatio: 1.62,
      cvdSlope: -0.18,
      liquidationBias: "LONG_SQUEEZE_RISK"
    },
    riskFlags: [
      fundingHot,
      { type: "LOW_FLOAT_PUMP", severity: "HIGH", penalty: 22, reason: "Low float plus recent futures listing can amplify leverage pumps." },
      { type: "ORDERBOOK_DEPTH_COLLAPSED", severity: "HIGH", penalty: 24, reason: "Bid depth below price dropped sharply during the move." },
      { type: "EXIT_LIQUIDITY_RISK", severity: "HIGH", penalty: 28, reason: "Late hype after a vertical move increases exit-liquidity risk." },
      { type: "CONTRADICTION_HIGH", severity: "HIGH", penalty: 20, reason: "Price expansion conflicts with CVD and liquidity quality." }
    ],
    manipulation,
    tradeability,
    score: {
      relativeStrength: 96,
      technical: 68,
      derivatives: 38,
      liquidity: 42,
      liquidation: 36,
      xCatalyst: 72,
      macro: 58,
      riskPenalty: 94,
      finalScore: 38
    },
    explanation: {
      positiveReasons: ["Momentum and relative strength are extreme."],
      negativeReasons: ["Tradeability is poor, funding is hot, depth is thin, and exit-liquidity risk is extreme."],
      topRisks: ["LOW_FLOAT_PUMP", "FUNDING_HOT", "ORDERBOOK_DEPTH_COLLAPSED", "EXIT_LIQUIDITY_RISK"],
      recommendedWaitCondition: "Do not chase. Wait for funding reset, depth recovery, and a fresh consolidation base."
    }
  };
}

function buildDeepChartStack(row: ScannerRow): DeepAnalysisChartPoint[] {
  const manipulation = row.manipulation ?? manipulationContexts.LINKUSDT;
  return Array.from({ length: 36 }).map((_, index) => {
    const phase = index / 35;
    const wave = Math.sin(index / 2.6);
    const price = row.market.price * (0.88 + phase * 0.18 + wave * 0.012);
    const riskBoost = manipulation.riskScore / 100;
    return {
      time: `${index}:00`,
      price: Number(price.toFixed(4)),
      volume: Math.round(row.market.quoteVolume24h * (0.008 + phase * 0.004 + Math.abs(wave) * 0.002)),
      openInterest: Math.round(18_000_000 + index * 420_000 * (1 + riskBoost)),
      fundingRatePct: Number((row.derivatives.fundingRatePct * (0.55 + phase * 0.7)).toFixed(4)),
      cvd: Number((index * 1.2 - manipulation.exitLiquidityRiskScore * 0.08 + wave * 8).toFixed(2)),
      bidDepth: Math.round(row.market.depth1PctBid * (1 - phase * riskBoost * 0.55)),
      askDepth: Math.round(row.market.depth1PctAsk * (1 + phase * riskBoost * 0.45)),
      longLiquidationUsd: Math.round(260_000 + phase * manipulation.liquidationCascadeRisk * 42_000),
      shortLiquidationUsd: Math.round(220_000 + (1 - phase) * row.score.liquidation * 28_000)
    };
  });
}

function buildBtcDeepChartStack(price: number): DeepAnalysisChartPoint[] {
  return Array.from({ length: 40 }).map((_, index) => {
    const phase = index / 39;
    const wave = Math.sin(index / 3);
    return {
      time: `${index}:00`,
      price: Number((price * (0.965 + phase * 0.045 + wave * 0.004)).toFixed(2)),
      volume: Math.round(6_800_000_000 * (0.006 + Math.abs(wave) * 0.0015)),
      openInterest: Math.round(11_200_000_000 + index * 58_000_000),
      fundingRatePct: Number((0.006 + phase * 0.016).toFixed(4)),
      cvd: Number((42 + index * 1.1 + wave * 7).toFixed(2)),
      bidDepth: Math.round(84_000_000 * (1 - phase * 0.12)),
      askDepth: Math.round(79_000_000 * (1 + phase * 0.1)),
      longLiquidationUsd: Math.round(12_000_000 + phase * 28_000_000),
      shortLiquidationUsd: Math.round(16_000_000 + (1 - phase) * 22_000_000)
    };
  });
}

function buildTokenEventReplay(row: ScannerRow): TokenEventReplay[] {
  const manipulation = row.manipulation ?? manipulationContexts.LINKUSDT;
  return [
    { label: "T-24H", priceMovePct: -1.1, oiMovePct: 1.8, fundingState: "NEUTRAL", depthState: "HEALTHY", event: "Base context", interpretation: "Signal was still background watch, not a current entry." },
    { label: "T-12H", priceMovePct: 1.7, oiMovePct: row.derivatives.openInterestChange4hPct * 0.35, fundingState: row.derivatives.fundingState, depthState: manipulation.depthThinnessScore >= 70 ? "THIN" : "HEALTHY", event: "OI starts changing", interpretation: "Derivatives started leading the next decision point." },
    { label: "T-4H", priceMovePct: row.market.priceChange24hPct * 0.45, oiMovePct: row.derivatives.openInterestChange4hPct, fundingState: row.derivatives.fundingState, depthState: manipulation.depthChange1hPct < -20 ? "COLLAPSING" : "HEALTHY", event: "Scanner signal", interpretation: row.explanation.recommendedWaitCondition },
    { label: "Now", priceMovePct: row.market.priceChange24hPct, oiMovePct: row.derivatives.openInterestChange24hPct, fundingState: row.derivatives.fundingState, depthState: manipulation.depthThinnessScore >= 70 ? "THIN" : "HEALTHY", event: manipulation.riskAction.replaceAll("_", " "), interpretation: manipulation.reasons[0] ?? "Current token state requires review." }
  ];
}

function buildTokenPeerComparison(row: ScannerRow): TokenPeerComparison[] {
  const peers = [...scannerRows, row].filter((item, index, list) => list.findIndex((candidate) => candidate.symbol === item.symbol) === index);
  return peers.slice(0, 5).map((peer) => ({
    symbol: peer.symbol,
    sector: peer.sector,
    opportunityScore: peer.tradeability?.opportunityScore ?? peer.score.finalScore,
    tradeabilityScore: peer.tradeability?.tradeabilityScore ?? peer.score.finalScore,
    rsBtc4hPct: peer.relativeStrength.rsBtc4hPct,
    oiChange4hPct: peer.derivatives.openInterestChange4hPct,
    fundingState: peer.derivatives.fundingState,
    liquidityScore: peer.score.liquidity,
    risk: peer.riskFlags[0]?.type.replaceAll("_", " ") ?? "None"
  }));
}

function buildDeepSourceFreshness(row: ScannerRow): DeepSourceFreshness[] {
  return [
    { label: "Price / OHLCV", source: "BINANCE", status: row.market.sourceStatus.status, lastUpdatedAt: row.market.updatedAt, message: "Primary market data for token chart and scanner state." },
    { label: "Derivatives", source: "COINGLASS", status: "DEGRADED", lastUpdatedAt: now, message: "OI, funding, CVD, liquidation, and orderbook modules use available P0 data with degraded endpoint notes." },
    { label: "Fallback exchange", source: "MEXC", status: "ONLINE", lastUpdatedAt: now, message: "Fallback stream is warm if Binance source becomes stale." },
    { label: "AI thesis", source: "SYSTEM", status: "ONLINE", lastUpdatedAt: now, message: "Research-only thesis is schema validated and cannot execute trades." }
  ];
}

export function createDashboardSnapshot(): DashboardSnapshot {
  return { ...dashboardSnapshot, generatedAt: new Date().toISOString() };
}
