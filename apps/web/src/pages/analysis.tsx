import type {
  BtcDeepAnalysis,
  DeepAnalysisChartPoint,
  TokenDeepAnalysis,
  TokenPeerComparison
} from "@altintel/core";
import { Badge, Button, TabBar, TabButton, cn } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { Search, ShieldAlert } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import {
  BtcLightweightChart,
  CompactMatrix,
  LinePanel,
  TerminalMetric,
  TerminalPanel
} from "../components/dashboard-visuals";
import { actionLabel, formatPct, formatUsd, timeAgo } from "../lib/format";
import { actionTone, permissionTone, severityTone } from "../lib/tone";

const analysisTabs = ["Overview", "Technical", "Market Context", "Derivatives", "Liquidity / Orderbook", "Risk", "Events", "Journal"] as const;
type AnalysisTab = (typeof analysisTabs)[number];
type AnalysisMode = "BTC_CONTROL" | "TOKEN_ANALYSIS";

export function AnalysisHomePage() {
  return <Navigate to="/analysis/BTCUSDT" replace />;
}

export function AnalysisPage() {
  const { symbol = "BTCUSDT" } = useParams();
  const normalized = normalizeSymbol(symbol);
  if (symbol.toUpperCase() !== normalized) return <Navigate to={`/analysis/${normalized}`} replace />;
  const mode: AnalysisMode = normalized === "BTCUSDT" ? "BTC_CONTROL" : "TOKEN_ANALYSIS";
  const [activeTab, setActiveTab] = useState<AnalysisTab>("Overview");
  const [search, setSearch] = useState(normalized);
  const navigate = useNavigate();

  const btcQuery = useQuery({ queryKey: ["analysis-btc"], queryFn: api.deepBtc, enabled: mode === "BTC_CONTROL" });
  const tokenQuery = useQuery({ queryKey: ["analysis-token", normalized], queryFn: () => api.deepToken(normalized), enabled: mode === "TOKEN_ANALYSIS" });

  useEffect(() => {
    setSearch(normalized);
    setActiveTab("Overview");
  }, [normalized]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(`/analysis/${normalizeSymbol(search)}`);
  }

  const data = mode === "BTC_CONTROL" ? btcQuery.data : tokenQuery.data;
  if (!data) return null;

  return (
    <div className="deep-analysis-page flex flex-col gap-4">
      <DeepAnalysisTopBar symbol={normalized} mode={mode} search={search} onSearchChange={setSearch} onSubmit={submit} />
      {mode === "BTC_CONTROL" ? <BtcAnalysisShell data={data as BtcDeepAnalysis} activeTab={activeTab} onTabChange={setActiveTab} /> : <TokenAnalysisShell data={data as TokenDeepAnalysis} activeTab={activeTab} onTabChange={setActiveTab} />}
    </div>
  );
}

function DeepAnalysisTopBar({
  symbol,
  mode,
  search,
  onSearchChange,
  onSubmit
}: {
  symbol: string;
  mode: AnalysisMode;
  search: string;
  onSearchChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="rounded-[8px] border border-border bg-panel p-4 shadow-panel">
      <div className="grid gap-4 xl:grid-cols-[1fr_390px] xl:items-end">
        <div>
          <h1 className="mt-1 text-2xl font-semibold uppercase text-foreground">Deep Analysis: {symbol}</h1>
          <div className="mt-1 text-xs uppercase text-muted">{mode.replaceAll("_", " ")}</div>
        </div>
        <form onSubmit={onSubmit} className="flex min-w-0 items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
            placeholder="Open BTC, SOL, LINK, WLD..."
          />
          <Button type="submit" className="h-8 px-3 text-xs">Open</Button>
        </form>
      </div>
    </section>
  );
}

function TokenAnalysisShell({
  data,
  activeTab,
  onTabChange
}: {
  data: TokenDeepAnalysis;
  activeTab: AnalysisTab;
  onTabChange: (tab: AnalysisTab) => void;
}) {
  return (
    <>
      <TokenAnalysisHeader data={data} />
      <TokenDecisionGrid data={data} />
      <MainChartWorkspace mode="TOKEN_ANALYSIS" symbol={data.symbol} price={data.header.price} chartStack={data.chartStack} />
      <ContextSnapshotGrid mode="TOKEN_ANALYSIS" token={data} />
      <DeepAnalysisTabBar activeTab={activeTab} onTabChange={onTabChange} />
      <AdaptiveTabWorkspace mode="TOKEN_ANALYSIS" tab={activeTab} token={data} />
      <FinalDecisionBox mode="TOKEN_ANALYSIS" token={data} />
    </>
  );
}

function BtcAnalysisShell({
  data,
  activeTab,
  onTabChange
}: {
  data: BtcDeepAnalysis;
  activeTab: AnalysisTab;
  onTabChange: (tab: AnalysisTab) => void;
}) {
  return (
    <>
      <BtcAnalysisHeader data={data} />
      <BtcDecisionGrid data={data} />
      <MainChartWorkspace mode="BTC_CONTROL" symbol={data.symbol} price={data.price} chartStack={data.chartStack} />
      <ContextSnapshotGrid mode="BTC_CONTROL" btc={data} />
      <DeepAnalysisTabBar activeTab={activeTab} onTabChange={onTabChange} />
      <AdaptiveTabWorkspace mode="BTC_CONTROL" tab={activeTab} btc={data} />
      <FinalDecisionBox mode="BTC_CONTROL" btc={data} />
    </>
  );
}

function TokenAnalysisHeader({ data }: { data: TokenDeepAnalysis }) {
  const highRisk = data.coinDetail.header.riskFlags.find((risk) => risk.severity === "HIGH" || risk.severity === "CRITICAL");
  return (
    <section className="rounded-[8px] border border-border bg-background/95 p-3 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{data.symbol}</Badge>
          <span className="font-mono text-xl font-semibold">{formatUsd(data.header.price, false)}</span>
          <Badge tone="blue">Sector {data.sector}</Badge>
          <Badge tone={actionTone(data.header.action)}>{actionLabel(data.header.action)}</Badge>
          <Badge tone="blue">Opportunity {data.header.opportunityScore}</Badge>
          <Badge tone={scoreTone(data.header.tradeabilityScore)}>Tradeability {data.header.tradeabilityScore}</Badge>
          <Badge tone={entryTone(data.header.entryQuality)}>Entry {formatLabel(data.header.entryQuality)}</Badge>
          <Badge tone={data.header.manipulationRiskScore >= 70 ? "red" : data.header.manipulationRiskScore >= 50 ? "amber" : "green"}>Manipulation {data.header.manipulationRiskScore}</Badge>
          {highRisk ? <Badge tone="red"><ShieldAlert className="mr-1 h-3 w-3" />{highRisk.type.replaceAll("_", " ")}</Badge> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="amber">Regime {data.decisionStack.market}</Badge>
          <Badge tone="neutral">Updated {timeAgo(data.generatedAt)}</Badge>
        </div>
      </div>
    </section>
  );
}

function BtcAnalysisHeader({ data }: { data: BtcDeepAnalysis }) {
  return (
    <section className="rounded-[8px] border border-amber/35 bg-amber/10 p-3 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">BTCUSDT</Badge>
          <span className="font-mono text-xl font-semibold">{formatUsd(data.price, false)}</span>
          <Badge tone="amber">BTC Control</Badge>
          <Badge tone={data.regime === "GREEN" ? "green" : data.regime === "YELLOW" ? "amber" : "red"}>Regime {data.regime}</Badge>
          <Badge tone={permissionTone(data.marketPermission)}>{data.marketPermission.replaceAll("_", " ")}</Badge>
          <Badge tone="blue">Confidence {data.confidence}%</Badge>
          <Badge tone="amber">BTC.D {data.dominance.btcDominancePct}%</Badge>
          <Badge tone="blue">ETH/BTC {data.dominance.ethBtcState}</Badge>
          <Badge tone={data.macroRisk === "HIGH" ? "red" : data.macroRisk === "MEDIUM" ? "amber" : "green"}>Macro {data.macroRisk}</Badge>
        </div>
        <span className="text-sm leading-6 text-muted">Derivatives stress: {data.derivatives.fundingState.replaceAll("_", " ")}</span>
      </div>
    </section>
  );
}

function TokenDecisionGrid({ data }: { data: TokenDeepAnalysis }) {
  const tradeability = data.coinDetail.tradeability;
  return (
    <div className="decision-grid grid gap-4 xl:grid-cols-[1.1fr_1fr]">
      <TerminalPanel title="Decision Summary" eyebrow="Direct token decision output">
        <div className="grid gap-3 md:grid-cols-2">
          <SummaryLine label="Action" value={actionLabel(data.decisionStack.finalDecision)} />
          <SummaryLine label="Entry Quality" value={formatLabel(data.header.entryQuality)} />
          <SummaryLine label="Setup" value={formatLabel(data.coinDetail.technical.setupType)} />
          <SummaryLine label="Best Condition" value={tradeability?.entryZone ? `Wait for price to retest ${tradeability.entryZone} and hold.` : "No clean entry zone. Do not chase."} />
          <SummaryLine label="Invalidation" value={tradeability?.invalidation ? formatUsd(tradeability.invalidation, false) : "None"} />
          <SummaryLine label="R:R Estimate" value={tradeability?.riskRewardEstimate ? String(tradeability.riskRewardEstimate) : "Unavailable"} />
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <SummaryLine label="Reason" value={data.coinDetail.decisionSummary.reason} />
          <SummaryLine label="Risk" value={data.coinDetail.decisionSummary.risk} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Score / Risk Breakdown" eyebrow="Opportunity, tradeability, danger, and penalty">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="Opportunity Score" value={`${data.header.opportunityScore}`} tone="blue" />
          <TerminalMetric label="Tradeability Score" value={`${data.header.tradeabilityScore}`} tone={scoreTone(data.header.tradeabilityScore)} />
          <TerminalMetric label="Manipulation Risk" value={`${data.header.manipulationRiskScore}`} tone={data.header.manipulationRiskScore >= 70 ? "red" : "amber"} />
          <TerminalMetric label="Exit-Liquidity Risk" value={`${data.coinDetail.manipulation?.exitLiquidityRiskScore ?? 0}`} tone={(data.coinDetail.manipulation?.exitLiquidityRiskScore ?? 0) >= 70 ? "red" : "green"} />
          <TerminalMetric label="RS / Technical" value={`${data.coinDetail.score.relativeStrength} / ${data.coinDetail.score.technical}`} detail="Signal quality" tone="green" />
          <TerminalMetric label="Derivatives / Liquidity" value={`${data.coinDetail.score.derivatives} / ${data.coinDetail.score.liquidity}`} detail={`Risk penalty ${data.coinDetail.score.riskPenalty}`} tone="amber" />
        </div>
      </TerminalPanel>
    </div>
  );
}

function BtcDecisionGrid({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="decision-grid grid gap-4 xl:grid-cols-[1.1fr_1fr]">
      <TerminalPanel title="Decision Summary" eyebrow="BTC market-control output">
        <div className="grid gap-3 md:grid-cols-2">
          <SummaryLine label="BTC State" value={data.btcContext.trend} />
          <SummaryLine label="Altcoin Permission" value={data.marketPermission.replaceAll("_", " ")} />
          <SummaryLine label="Main Risk" value="BTC dominance is rising while altcoin breadth remains mixed." />
          <SummaryLine label="Current Best Environment" value="Clean altcoin retests only. Avoid chasing extended altcoins." />
          <SummaryLine label="Support" value={formatUsd(data.price * 0.966, false)} />
          <SummaryLine label="Resistance" value={formatUsd(data.price * 1.018, false)} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Regime / Risk Breakdown" eyebrow="Why BTC controls scanner permissions">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="Market Regime Score" value={`${data.confidence}`} detail={`Final regime ${data.regime}`} tone={data.regime === "GREEN" ? "green" : data.regime === "YELLOW" ? "amber" : "red"} />
          <TerminalMetric label="Alt Permission" value={data.marketPermission.replaceAll("_", " ")} tone={permissionTone(data.marketPermission)} />
          <TerminalMetric label="BTC Trend Score" value="+22" tone="green" />
          <TerminalMetric label="Dominance Score" value="-12" detail={data.dominance.dominanceState} tone="red" />
          <TerminalMetric label="Alt Breadth Score" value="-8" detail="Mixed breadth" tone="amber" />
          <TerminalMetric label="Macro / ETF / Options" value="-5 / +4 / -3" detail="External pressure" tone="amber" />
        </div>
      </TerminalPanel>
    </div>
  );
}

function MainChartWorkspace({
  mode,
  symbol,
  price,
  chartStack
}: {
  mode: AnalysisMode;
  symbol: string;
  price: number;
  chartStack: DeepAnalysisChartPoint[];
}) {
  const markers =
    mode === "BTC_CONTROL"
      ? ["OI spike", "Funding hot", "Liquidation burst", "CVD divergence", "CPI", "FOMC", "ETF flow spike", "Options expiry", "BTC.D breakout"]
      : ["OI spike", "Funding hot", "Liquidation burst", "CVD divergence", "Depth collapse", "X catalyst", "Unlock", "Futures listing", "Retest"];
  return (
    <TerminalPanel title="Main Chart Workspace" eyebrow={`${symbol} TradingView-style chart with event overlays`}>
      <div className="mb-3 flex flex-wrap gap-2">
        {markers.map((marker) => <Badge key={marker} tone={marker.includes("hot") || marker.includes("collapse") || marker.includes("Unlock") ? "red" : marker.includes("ETF") || marker.includes("Retest") ? "green" : "amber"}>{marker}</Badge>)}
      </div>
      <BtcLightweightChart price={price} />
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <TerminalMetric label="Volume Context" value={formatUsd(chartStack.at(-1)?.volume ?? 0)} detail="Latest chart-stack volume" tone="blue" />
        <TerminalMetric label="Open Interest" value={formatUsd(chartStack.at(-1)?.openInterest ?? 0)} detail="Latest OI panel value" tone="amber" />
        <TerminalMetric label="Depth Balance" value={formatUsd((chartStack.at(-1)?.bidDepth ?? 0) - (chartStack.at(-1)?.askDepth ?? 0))} detail="Bid minus ask depth" tone="green" />
      </div>
    </TerminalPanel>
  );
}

function ContextSnapshotGrid({ mode, token, btc }: { mode: AnalysisMode; token?: TokenDeepAnalysis; btc?: BtcDeepAnalysis }) {
  const cards =
    mode === "BTC_CONTROL" && btc
      ? [
          { label: "BTC Structure", value: btc.btcContext.trend, detail: `Volatility ${btc.btcContext.volatility}`, tone: "green" as const },
          { label: "Dominance", value: btc.dominance.dominanceState, detail: btc.dominance.altPressure.replaceAll("_", " "), tone: "amber" as const },
          { label: "Alt Breadth", value: "Mixed", detail: "41% above EMA50", tone: "amber" as const },
          { label: "Derivatives", value: formatPct(btc.derivatives.openInterestChange4hPct), detail: btc.derivatives.fundingState.replaceAll("_", " "), tone: "amber" as const },
          { label: "ETF / Options", value: "Neutral", detail: "Max pain nearby", tone: "blue" as const },
          { label: "Macro Risk", value: btc.macroRisk, detail: "CPI window in focus", tone: btc.macroRisk === "HIGH" ? "red" as const : "amber" as const },
          { label: "Stablecoin", value: "Supportive", detail: "Liquidity steady", tone: "green" as const }
        ]
      : token
        ? [
            { label: "Technical State", value: token.coinDetail.technical.trendState, detail: formatLabel(token.coinDetail.technical.setupType), tone: token.coinDetail.technical.trendState === "BULLISH" ? "green" as const : "amber" as const },
            { label: "Relative Strength", value: `${token.coinDetail.score.relativeStrength}`, detail: "RS score", tone: "green" as const },
            { label: "Market Context", value: token.decisionStack.market, detail: token.coinDetail.tradeability?.marketPlaybookImpact ?? "Market context unavailable", tone: "amber" as const },
            { label: "Derivatives", value: formatPct(token.coinDetail.derivatives.openInterestChange4hPct), detail: token.coinDetail.derivatives.fundingState.replaceAll("_", " "), tone: token.coinDetail.derivatives.fundingState === "HOT_POSITIVE" ? "red" as const : "green" as const },
            { label: "Liquidity", value: formatPct(token.coinDetail.market.spreadPct, 2), detail: `Bid depth ${formatUsd(token.coinDetail.market.depth1PctBid)}`, tone: token.coinDetail.market.spreadPct > 0.12 ? "red" as const : "green" as const },
            { label: "Risk State", value: token.coinDetail.tradeability?.contradictionLevel ?? "LOW", detail: token.coinDetail.tradeability?.noTradeReasons[0]?.reason ?? "No critical no-trade reason", tone: token.coinDetail.tradeability?.contradictionLevel === "HIGH" ? "red" as const : "amber" as const },
            { label: "Catalyst", value: token.coinDetail.tradeability ? formatLabel(token.coinDetail.tradeability.catalystTiming) : "None", detail: token.coinDetail.tradeability?.catalystTimingReason ?? "No catalyst timing data", tone: token.coinDetail.tradeability?.catalystTiming === "LATE_HYPE" ? "red" as const : "blue" as const },
            { label: "Supply / Unlock", value: token.coinDetail.manipulation?.floatRisk ?? "LOW", detail: token.coinDetail.manipulation?.nextUnlock ? `Unlock ${token.coinDetail.manipulation.nextUnlock.pctSupply}% supply` : "No near unlock", tone: token.coinDetail.manipulation?.floatRisk === "HIGH" || token.coinDetail.manipulation?.floatRisk === "EXTREME" ? "red" as const : "green" as const }
          ]
        : [];
  return (
    <TerminalPanel title="Context Snapshot Grid" eyebrow={mode === "BTC_CONTROL" ? "BTC structure, dominance, macro, and alt impact" : "Technical, market, derivatives, liquidity, risk, catalyst, and supply"}>
      <div className="context-snapshot-grid grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => <TerminalMetric key={card.label} label={card.label} value={card.value} detail={card.detail} tone={card.tone} />)}
      </div>
    </TerminalPanel>
  );
}

function DeepAnalysisTabBar({ activeTab, onTabChange }: { activeTab: AnalysisTab; onTabChange: (tab: AnalysisTab) => void }) {
  return (
    <TabBar>
      {analysisTabs.map((tab) => (
        <TabButton key={tab} active={activeTab === tab} onClick={() => onTabChange(tab)}>
          {tab}
        </TabButton>
      ))}
    </TabBar>
  );
}

function AdaptiveTabWorkspace({ mode, tab, token, btc }: { mode: AnalysisMode; tab: AnalysisTab; token?: TokenDeepAnalysis; btc?: BtcDeepAnalysis }) {
  if (mode === "BTC_CONTROL" && btc) return <BtcAdaptiveTab tab={tab} data={btc} />;
  if (token) return <TokenAdaptiveTab tab={tab} data={token} />;
  return null;
}

function TokenAdaptiveTab({ tab, data }: { tab: AnalysisTab; data: TokenDeepAnalysis }) {
  if (tab === "Overview") return <TokenOverview data={data} />;
  if (tab === "Technical") return <TokenTechnicalAnalysis data={data} />;
  if (tab === "Market Context") return <TokenMarketContextAnalysis data={data} />;
  if (tab === "Derivatives") return <DerivativesDeep data={data} />;
  if (tab === "Liquidity / Orderbook") return <OrderbookDeep data={data} />;
  if (tab === "Risk") return <TokenRiskAnalysis data={data} />;
  if (tab === "Events") return <TokenEventsAnalysis data={data} />;
  return <AnalysisJournal data={data} />;
}

function BtcAdaptiveTab({ tab, data }: { tab: AnalysisTab; data: BtcDeepAnalysis }) {
  if (tab === "Overview") return <BtcOverview data={data} />;
  if (tab === "Technical") return <BtcTechnicalAnalysis data={data} />;
  if (tab === "Market Context") return <BtcMarketContextAnalysis data={data} />;
  if (tab === "Derivatives") return <BtcDerivatives data={data} />;
  if (tab === "Liquidity / Orderbook") return <BtcOrderbook data={data} />;
  if (tab === "Risk") return <BtcRiskAnalysis data={data} />;
  if (tab === "Events") return <BtcEventsAnalysis data={data} />;
  return <AnalysisJournal btc={data} />;
}

function TokenTechnicalAnalysis({ data }: { data: TokenDeepAnalysis }) {
  const t = data.coinDetail.technical;
  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <TerminalPanel title="Technical Analysis" eyebrow="Trend, setup, levels, extension, and invalidation">
        <div className="grid gap-3 md:grid-cols-3">
          <TerminalMetric label="15m / 1H / 4H" value={`${t.trendState} / ${t.trendState} / ${t.trendState}`} detail="Mock multi-timeframe state" tone={t.trendState === "BULLISH" ? "green" : "amber"} />
          <TerminalMetric label="Setup" value={formatLabel(t.setupType)} detail="Current setup detector" tone="blue" />
          <TerminalMetric label="ATR%" value={`${t.atrPct.toFixed(2)}%`} detail={`Extension risk ${t.extensionRisk}`} tone={t.extensionRisk > 70 ? "red" : "amber"} />
          <TerminalMetric label="Support" value={formatUsd(t.supportLevel, false)} tone="green" />
          <TerminalMetric label="Resistance" value={formatUsd(t.resistanceLevel, false)} tone="red" />
          <TerminalMetric label="RSI" value={`${t.rsi14}`} detail="Momentum state" tone={t.rsi14 > 75 ? "red" : "green"} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Entry Quality Engine" eyebrow="Can this be traded now?">
        <WorkflowStrip data={data} vertical />
      </TerminalPanel>
    </div>
  );
}

function TokenMarketContextAnalysis({ data }: { data: TokenDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
      <TerminalPanel title="Relative Strength / Sector Context" eyebrow="Token vs BTC, ETH, sector, and market playbook">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="RS Score" value={`${data.coinDetail.score.relativeStrength}`} detail="Relative strength vs BTC/ETH basket" tone="green" />
          <TerminalMetric label="Sector Rank" value={`${data.peerComparison.findIndex((peer) => peer.symbol === data.symbol) + 1 || 1}`} detail={`${data.sector} peer group`} tone="blue" />
          <TerminalMetric label="BTC Impact" value={data.decisionStack.market} detail={data.coinDetail.tradeability?.marketPlaybookImpact} tone="amber" />
          <TerminalMetric label="Sector" value={data.sector} detail="Rotation context enabled" tone="blue" />
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <LinePanel series={data.chartStack.map((point, index) => point.price / data.chartStack[0].price * 100 - index * 0.12)} tone="green" />
          <LinePanel series={data.chartStack.map((_point, index) => 100 + Math.sin(index / 2) * 2 + index * 0.2)} tone="blue" />
        </div>
      </TerminalPanel>
      <PeerCompare peers={data.peerComparison} />
    </div>
  );
}

function TokenRiskAnalysis({ data }: { data: TokenDeepAnalysis }) {
  const tradeability = data.coinDetail.tradeability;
  return (
    <div className="grid gap-4">
      <ManipulationDeep data={data} />
      <TerminalPanel title="Risk Flags / Contradictions" eyebrow="No-trade reasons, contradictions, abnormality timeline">
        <div className="flex flex-wrap gap-2">
          {data.header.riskFlags.map((flag) => <Badge key={flag.type} tone={severityTone(flag.severity)}>{flag.type.replaceAll("_", " ")}</Badge>)}
        </div>
        <ReasonGrid
          groups={[
            { title: "No-Trade Reasons", tone: "red", items: tradeability?.noTradeReasons.map((reason) => reason.reason) ?? ["No no-trade layer available."] },
            { title: "Contradictions", tone: tradeability?.contradictionLevel === "HIGH" ? "red" : "amber", items: tradeability?.contradictions ?? ["No major contradictions detected."] },
            { title: "Pump Quality", tone: tradeability?.pumpQuality === "DANGEROUS" ? "red" : "green", items: tradeability?.pumpQualityReasons ?? ["Pump quality unavailable."] },
            { title: "Risk Reduces If", tone: "green", items: data.coinDetail.manipulation?.riskReductionConditions ?? ["Wait for funding, OI, and liquidity to normalize."] }
          ]}
        />
      </TerminalPanel>
    </div>
  );
}

function TokenEventsAnalysis({ data }: { data: TokenDeepAnalysis }) {
  return (
    <div className="grid gap-4">
      <CatalystUnlockDeep data={data} />
      <TerminalPanel title="Event Replay" eyebrow="T-24H to T+24H reaction context">
        <ReplayTimeline events={data.eventReplay} />
      </TerminalPanel>
    </div>
  );
}

function BtcTechnicalAnalysis({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <TerminalPanel title="BTC Technical Control" eyebrow="Structure, volatility, trigger levels, and altcoin impact">
        <BtcLightweightChart price={data.price} />
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <TerminalMetric label="Support" value={formatUsd(data.price * 0.966, false)} detail="Risk-off trigger nearby" tone="green" />
          <TerminalMetric label="Resistance" value={formatUsd(data.price * 1.018, false)} detail="Altcoin chase risk" tone="red" />
          <TerminalMetric label="Volatility" value={data.btcContext.volatility} detail="Disruption risk" tone="amber" />
        </div>
      </TerminalPanel>
      <BtcScenarioBoard data={data} />
    </div>
  );
}

function BtcMarketContextAnalysis({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4">
      <BtcDominance data={data} />
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Altcoin Breadth Impact" eyebrow="BTC vs alt basket and participation">
          <LinePanel series={data.chartStack.map((_point, index) => 48 + Math.sin(index / 3) * 5 - index * 0.1)} tone="amber" />
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <TerminalMetric label="Breadth" value="Mixed" detail="Alt participation is not broad" tone="amber" />
            <TerminalMetric label="Stablecoin Liquidity" value="Supportive" detail="Liquidity steady" tone="green" />
            <TerminalMetric label="Fear & Greed" value="61" detail="Not panic, not extreme" tone="blue" />
          </div>
        </TerminalPanel>
        <BtcMacro data={data} />
      </div>
    </div>
  );
}

function BtcRiskAnalysis({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4">
      <TerminalPanel title="BTC Risk Control" eyebrow="Can BTC disrupt the whole market?">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <TerminalMetric label="Disruption Risk" value="Medium" detail="Near resistance with mixed breadth" tone="amber" />
          <TerminalMetric label="Alt Permission Risk" value={data.marketPermission.replaceAll("_", " ")} detail="Scanner actions are constrained" tone={permissionTone(data.marketPermission)} />
          <TerminalMetric label="Dominance Risk" value={data.dominance.dominanceState} detail="BTC.D is pressuring alts" tone="red" />
          <TerminalMetric label="Macro Event Risk" value={data.macroRisk} detail="CPI window in focus" tone={data.macroRisk === "HIGH" ? "red" : "amber"} />
        </div>
      </TerminalPanel>
      <BtcAltcoinImpact data={data} />
    </div>
  );
}

function BtcEventsAnalysis({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4">
      <BtcMacro data={data} />
      <TerminalPanel title="BTC Event Replay" eyebrow="Macro, ETF, options, dominance, liquidation, and regime changes">
        <ReplayTimeline events={data.eventReplay} />
      </TerminalPanel>
    </div>
  );
}

function AnalysisJournal({ data, btc }: { data?: TokenDeepAnalysis; btc?: BtcDeepAnalysis }) {
  const alertTemplates = btc
    ? ["Market regime changes", "Altcoin permission changes", "BTC dominance breakout", "BTC breaks support", "ETF flow turns negative", "Macro risk turns high", "Options expiry risk active"]
    : ["Price enters entry zone", "Tradeability improves to A/B", "Manipulation risk > 70", "Exit-liquidity risk > 80", "X catalyst detected", "Unlock within N days", "Pump phase changes"];
  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <TerminalPanel title="Journal / Alerts" eyebrow="Research workflow, snapshots, and alert templates">
        <div className="flex flex-wrap gap-2">
          <Button className="h-9 px-3 text-xs">Add to Watchlist</Button>
          <Button className="h-9 bg-surface px-3 text-xs">Create Alert</Button>
          <Button className="h-9 bg-surface px-3 text-xs">Save Setup Snapshot</Button>
        </div>
        <ReasonGrid groups={[{ title: "Alert Templates", tone: "blue", items: alertTemplates }]} />
      </TerminalPanel>
      {data ? <ReplayJournal data={data} /> : btc ? <TerminalPanel title="BTC Scenario Journal" eyebrow="Scenario review and scanner impact"><RuleList rules={btc.marketImpactRules} /></TerminalPanel> : null}
    </div>
  );
}

function FinalDecisionBox({ mode, token, btc }: { mode: AnalysisMode; token?: TokenDeepAnalysis; btc?: BtcDeepAnalysis }) {
  if (mode === "BTC_CONTROL" && btc) {
    return (
      <TerminalPanel title="Final Decision" eyebrow="BTC control decision">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <SummaryLine label="Final Decision" value={btc.marketPermission === "SELECTIVE_WATCH" ? "SELECTIVE ALTCOIN WATCH" : btc.marketPermission.replaceAll("_", " ")} />
          <SummaryLine label="Why" value={btc.summary} />
          <SummaryLine label="Best Plan" value="Use Scanner in Pullback / Retest mode. Avoid chasing extended altcoins." />
          <SummaryLine label="Risk-Off Trigger" value={`BTC loses ${formatUsd(btc.price * 0.966, false)} with volatility expansion.`} />
        </div>
      </TerminalPanel>
    );
  }
  if (!token) return null;
  const tradeability = token.coinDetail.tradeability;
  return (
    <TerminalPanel title="Final Decision" eyebrow="Token analysis decision">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SummaryLine label="Final Decision" value={actionLabel(token.decisionStack.finalDecision)} />
        <SummaryLine label="Why" value={token.coinDetail.decisionSummary.reason} />
        <SummaryLine label="Best Plan" value={token.coinDetail.decisionSummary.plan} />
        <SummaryLine label="Avoid If" value={tradeability?.noTradeReasons[0]?.reason ?? token.coinDetail.decisionSummary.risk} />
      </div>
    </TerminalPanel>
  );
}

function TokenOverview({ data }: { data: TokenDeepAnalysis }) {
  const tradeability = data.coinDetail.tradeability;
  const manipulation = data.coinDetail.manipulation;
  return (
    <div className="grid gap-4 xl:grid-cols-[1.25fr_0.9fr]">
      <TerminalPanel title="Token Control Board" eyebrow="Is this token strong, tradeable, or dangerous?">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <TerminalMetric label="Opportunity" value={`${data.header.opportunityScore}`} detail="Worth watching?" tone="blue" />
          <TerminalMetric label="Tradeability" value={`${data.header.tradeabilityScore}`} detail={tradeability?.entryQualityReason ?? "Tradeability unavailable"} tone={scoreTone(data.header.tradeabilityScore)} />
          <TerminalMetric label="Entry Quality" value={formatLabel(data.header.entryQuality)} detail={tradeability?.entryZone ?? "No clean entry"} tone={entryTone(data.header.entryQuality)} />
          <TerminalMetric label="Danger" value={`${data.header.manipulationRiskScore}`} detail={manipulation?.riskAction.replaceAll("_", " ") ?? "Normal"} tone={data.header.manipulationRiskScore >= 70 ? "red" : "amber"} />
        </div>
        <div className="mt-4">
          <WorkflowStrip data={data} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Current Thesis" eyebrow="Human workflow output">
        <div className="space-y-3">
          <SummaryLine label="Reason" value={data.coinDetail.decisionSummary.reason} />
          <SummaryLine label="Risk" value={data.coinDetail.decisionSummary.risk} />
          <SummaryLine label="Plan" value={data.coinDetail.decisionSummary.plan} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Multi-Panel Snapshot" eyebrow="Price, OI, funding, CVD, depth, liquidation" className="xl:col-span-2">
        <MiniChartGrid data={data.chartStack} />
      </TerminalPanel>
    </div>
  );
}

function DerivativesDeep({ data }: { data: TokenDeepAnalysis }) {
  const d = data.coinDetail.derivatives;
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <TerminalPanel title="Derivatives Deep Dive" eyebrow="OI, funding, taker flow, CVD, long/short">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="OI 4H" value={formatPct(d.openInterestChange4hPct)} tone="amber" />
          <TerminalMetric label="OI 24H" value={formatPct(d.openInterestChange24hPct)} tone="amber" />
          <TerminalMetric label="Funding" value={`${d.fundingRatePct.toFixed(3)}%`} detail={d.fundingState.replaceAll("_", " ")} tone={d.fundingState === "HOT_POSITIVE" ? "red" : "green"} />
          <TerminalMetric label="Taker B/S" value={String(d.takerBuySellRatio)} detail="Aggressive flow" tone="blue" />
          <TerminalMetric label="CVD Slope" value={String(d.cvdSlope)} tone={d.cvdSlope < 0 ? "red" : "green"} />
          <TerminalMetric label="Liquidation Bias" value={d.liquidationBias.replaceAll("_", " ")} tone={d.liquidationBias === "LONG_SQUEEZE_RISK" ? "red" : "amber"} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Derivatives Timeline" eyebrow="Open interest and funding pressure">
        <div className="grid gap-3">
          <LinePanel series={data.chartStack.map((point) => point.openInterest)} tone="amber" />
          <LinePanel series={data.chartStack.map((point) => point.fundingRatePct)} tone={d.fundingState === "HOT_POSITIVE" ? "red" : "green"} />
        </div>
      </TerminalPanel>
    </div>
  );
}

function OrderbookDeep({ data }: { data: TokenDeepAnalysis }) {
  const market = data.coinDetail.market;
  return (
    <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
      <TerminalPanel title="Orderbook / Liquidity" eyebrow="Spread, depth, slippage, wall quality">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="Spread" value={formatPct(market.spreadPct, 2)} tone={market.spreadPct > 0.12 ? "red" : "green"} />
          <TerminalMetric label="Bid Depth ±1%" value={formatUsd(market.depth1PctBid)} tone="green" />
          <TerminalMetric label="Ask Depth ±1%" value={formatUsd(market.depth1PctAsk)} tone="amber" />
          <TerminalMetric label="Depth Imbalance" value={formatPct(((market.depth1PctBid - market.depth1PctAsk) / market.depth1PctAsk) * 100)} tone="blue" />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Depth Deterioration" eyebrow="Liquidity trap monitor">
        <div className="grid gap-3">
          <LinePanel series={data.chartStack.map((point) => point.bidDepth)} tone="green" />
          <LinePanel series={data.chartStack.map((point) => point.askDepth)} tone="red" />
        </div>
      </TerminalPanel>
    </div>
  );
}

function ManipulationDeep({ data }: { data: TokenDeepAnalysis }) {
  const manipulation = data.coinDetail.manipulation;
  const tradeability = data.coinDetail.tradeability;
  if (!manipulation) return <TerminalPanel title="Manipulation Risk" eyebrow="Missing data"><p className="text-sm text-muted">Manipulation risk layer is unavailable.</p></TerminalPanel>;
  return (
    <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
      <TerminalPanel title="Manipulation / Exit-Liquidity Risk" eyebrow="Low float, futures age, pump phase, exit risk">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="Risk Score" value={`${manipulation.riskScore}`} detail={manipulation.riskLevel} tone={manipulation.riskScore >= 70 ? "red" : "amber"} />
          <TerminalMetric label="Exit Risk" value={`${manipulation.exitLiquidityRiskScore}`} detail={manipulation.riskAction.replaceAll("_", " ")} tone={manipulation.exitLiquidityRiskScore >= 70 ? "red" : "amber"} />
          <TerminalMetric label="Pump Phase" value={formatLabel(manipulation.phase)} detail={`Confidence ${(manipulation.phaseConfidence * 100).toFixed(0)}%`} tone="blue" />
          <TerminalMetric label="Float Risk" value={manipulation.floatRisk} detail={`Unlocked ${manipulation.unlockedSupplyPct ?? 0}%`} tone={manipulation.floatRisk === "EXTREME" || manipulation.floatRisk === "HIGH" ? "red" : "green"} />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Healthy vs Unhealthy Pump" eyebrow="Pump quality, catalyst timing, survival state">
        <div className="grid gap-3 md:grid-cols-3">
          <TerminalMetric label="Pump Quality" value={tradeability ? formatLabel(tradeability.pumpQuality) : "Unknown"} tone={tradeability?.pumpQuality === "DANGEROUS" ? "red" : "amber"} />
          <TerminalMetric label="Catalyst Timing" value={tradeability ? formatLabel(tradeability.catalystTiming) : "Unknown"} tone={tradeability?.catalystTiming === "LATE_HYPE" ? "red" : "blue"} />
          <TerminalMetric label="Post-Pump State" value={tradeability ? formatLabel(tradeability.postPumpState) : "Unknown"} tone={tradeability?.postPumpState === "DISTRIBUTION_RISK" ? "red" : "green"} />
        </div>
        <ReasonGrid groups={[{ title: "Risk Reasons", tone: "red", items: manipulation.reasons }, { title: "Risk Reduces If", tone: "green", items: manipulation.riskReductionConditions }]} />
      </TerminalPanel>
    </div>
  );
}

function CatalystUnlockDeep({ data }: { data: TokenDeepAnalysis }) {
  const tradeability = data.coinDetail.tradeability;
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <TerminalPanel title="Catalyst Timing Quality" eyebrow="Pre-move, confirmation, late hype, or none">
        <TerminalMetric label="Timing" value={tradeability ? formatLabel(tradeability.catalystTiming) : "Unknown"} detail={tradeability?.catalystTimingReason} tone={tradeability?.catalystTiming === "LATE_HYPE" ? "red" : "blue"} />
        <div className="mt-3 space-y-2">
          {data.coinDetail.tabs.xPosts.length ? data.coinDetail.tabs.xPosts.map((post) => (
            <div key={post.id} className="rounded-[8px] border border-border bg-surface p-3">
              <Badge tone="blue">{post.type}</Badge>
              <p className="mt-2 text-sm text-foreground">{post.title}</p>
              <p className="mt-1 text-xs text-muted">{post.reaction.replaceAll("_", " ")} · {timeAgo(post.postedAt)}</p>
            </div>
          )) : <p className="text-sm text-muted">No official X catalyst detected for this token.</p>}
        </div>
      </TerminalPanel>
      <TerminalPanel title="Unlock / Supply Risk" eyebrow="Supply pressure against liquidity">
        {data.coinDetail.tabs.unlocks.length ? data.coinDetail.tabs.unlocks.map((unlock) => (
          <div key={unlock.date} className="rounded-[8px] border border-border bg-surface p-3">
            <Badge tone={severityTone(unlock.severity)}>{unlock.severity}</Badge>
            <div className="mt-2 text-sm text-foreground">{unlock.date}</div>
            <div className="mt-1 font-mono text-lg text-amber">{formatUsd(unlock.amountUsd)}</div>
          </div>
        )) : <p className="text-sm text-muted">No near unlock attached to this snapshot.</p>}
      </TerminalPanel>
    </div>
  );
}

function PeerCompare({ peers }: { peers: TokenPeerComparison[] }) {
  return (
    <TerminalPanel title="Sector Peer Comparison" eyebrow="RS, OI, funding, liquidity, and risk compared to peers">
      <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-border text-xs uppercase text-muted">
            <tr>
              {["Symbol", "Sector", "Opportunity", "Tradeability", "RS BTC 4H", "OI 4H", "Funding", "Liquidity", "Risk"].map((head) => <th key={head} className="px-3 py-3">{head}</th>)}
            </tr>
          </thead>
          <tbody>
            {peers.map((peer) => (
              <tr key={peer.symbol} className="border-b border-border last:border-b-0">
                <td className="px-3 py-3 font-mono text-foreground">{peer.symbol}</td>
                <td className="px-3 py-3 text-muted">{peer.sector}</td>
                <td className="px-3 py-3 font-mono">{peer.opportunityScore}</td>
                <td className="px-3 py-3 font-mono">{peer.tradeabilityScore}</td>
                <td className="px-3 py-3 font-mono text-green">{formatPct(peer.rsBtc4hPct)}</td>
                <td className="px-3 py-3 font-mono text-amber">{formatPct(peer.oiChange4hPct)}</td>
                <td className="px-3 py-3"><Badge tone={peer.fundingState === "HOT_POSITIVE" ? "red" : "green"}>{peer.fundingState.replaceAll("_", " ")}</Badge></td>
                <td className="px-3 py-3 font-mono">{peer.liquidityScore}</td>
                <td className="px-3 py-3 text-muted">{peer.risk}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TerminalPanel>
  );
}

function ReplayJournal({ data }: { data: TokenDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <TerminalPanel title="Event Impact Replay" eyebrow="T-24H to now around signal changes">
        <ReplayTimeline events={data.eventReplay} />
      </TerminalPanel>
      <TerminalPanel title="Journal Outcomes" eyebrow="Did the signal work?">
        <div className="space-y-2">
          {data.coinDetail.tabs.journal.length ? data.coinDetail.tabs.journal.map((signal) => (
            <div key={signal.id} className="rounded-[8px] border border-border bg-surface p-3">
              <Badge tone="neutral">{signal.outcome.replaceAll("_", " ")}</Badge>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted">
                <span>4H MFE {formatPct(signal.mfe4hPct)}</span>
                <span>4H MAE {formatPct(signal.mae4hPct)}</span>
              </div>
              <p className="mt-2 text-sm leading-5 text-muted">{signal.notes}</p>
            </div>
          )) : <p className="text-sm text-muted">No stored outcome for this token yet.</p>}
        </div>
      </TerminalPanel>
    </div>
  );
}

function BtcOverview({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1.25fr_0.9fr]">
      <TerminalPanel title="BTC Market Control Layer" eyebrow="Regime, permission, dominance, and macro state">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <TerminalMetric label="Regime" value={data.regime} detail={`${data.confidence}% confidence`} tone={data.regime === "GREEN" ? "green" : data.regime === "YELLOW" ? "amber" : "red"} />
          <TerminalMetric label="Permission" value={data.marketPermission.replaceAll("_", " ")} detail="Scanner operating mode" tone={permissionTone(data.marketPermission)} />
          <TerminalMetric label="BTC.D" value={`${data.dominance.btcDominancePct}%`} detail={data.dominance.dominanceState} tone="amber" />
          <TerminalMetric label="Macro" value={data.macroRisk} detail="External pressure" tone={data.macroRisk === "HIGH" ? "red" : "amber"} />
        </div>
        <p className="mt-4 text-sm leading-6 text-muted">{data.summary}</p>
      </TerminalPanel>
      <TerminalPanel title="Altcoin Impact" eyebrow="BTC controls Scanner actions">
        <RuleList rules={data.marketImpactRules.slice(0, 4)} />
      </TerminalPanel>
      <TerminalPanel title="BTC Candlestick Chart" eyebrow="Candles + EMA20 + EMA50 + volume + key levels" className="xl:col-span-2">
        <BtcLightweightChart price={data.price} />
      </TerminalPanel>
    </div>
  );
}

function BtcDominance({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <TerminalPanel title="BTC Dominance" eyebrow="Alt pressure gauge">
        <LinePanel series={data.chartStack.map((point, index) => data.dominance.btcDominancePct + Math.sin(index / 3) * 0.4 + index * 0.02)} tone="amber" />
        <TerminalMetric label="State" value={data.dominance.dominanceState} tone="amber" />
      </TerminalPanel>
      <TerminalPanel title="ETH/BTC" eyebrow="Alt support signal">
        <LinePanel series={data.chartStack.map((_point, index) => 100 - index * 0.2 + Math.sin(index / 4))} tone="blue" />
        <TerminalMetric label="State" value={data.dominance.ethBtcState} tone="blue" />
      </TerminalPanel>
      <TerminalPanel title="BTC vs Alt Basket" eyebrow="Relative return index">
        <LinePanel series={data.chartStack.map((_point, index) => 100 + index * 0.34 + Math.sin(index / 3))} tone="green" />
        <TerminalMetric label="Alt Pressure" value={data.dominance.altPressure.replaceAll("_", " ")} tone="red" />
      </TerminalPanel>
    </div>
  );
}

function BtcDerivatives({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <TerminalPanel title="BTC Derivatives Stress" eyebrow="OI, funding, CVD, taker flow">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="OI 4H" value={formatPct(data.derivatives.openInterestChange4hPct)} tone="amber" />
          <TerminalMetric label="OI 24H" value={formatPct(data.derivatives.openInterestChange24hPct)} tone="amber" />
          <TerminalMetric label="Funding" value={`${data.derivatives.fundingRatePct.toFixed(3)}%`} detail={data.derivatives.fundingState.replaceAll("_", " ")} tone="amber" />
          <TerminalMetric label="CVD" value={String(data.derivatives.cvdSlope)} detail="Demand pressure" tone="green" />
        </div>
      </TerminalPanel>
      <TerminalPanel title="OI / Funding Timeline" eyebrow="Leverage build quality">
        <MiniChartGrid data={data.chartStack} compact />
      </TerminalPanel>
    </div>
  );
}

function BtcOrderbook({ data }: { data: BtcDeepAnalysis }) {
  return (
    <TerminalPanel title="BTC Orderbook / Liquidity" eyebrow="Depth imbalance, walls, and slippage">
      <div className="grid gap-4 xl:grid-cols-2">
        <LinePanel series={data.chartStack.map((point) => point.bidDepth)} tone="green" />
        <LinePanel series={data.chartStack.map((point) => point.askDepth)} tone="red" />
      </div>
      <div className="mt-4">
        <CompactMatrix rows={[{ label: "BTCUSDT", values: [82, 78, 66, 71, 32, 44] }, { label: "ETHUSDT", values: [76, 72, 58, 63, 38, 49] }]} columns={["Spread", "Depth", "Bid Wall", "Ask Wall", "Slippage", "Risk"]} />
      </div>
    </TerminalPanel>
  );
}

function BtcMacro({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <TerminalPanel title="Macro / ETF / Options" eyebrow="External pressure on BTC">
        <div className="grid gap-3 md:grid-cols-2">
          <TerminalMetric label="Macro Risk" value={data.macroRisk} detail="CPI window in focus" tone={data.macroRisk === "HIGH" ? "red" : "amber"} />
          <TerminalMetric label="ETF Flow" value="Supportive" detail="Rolling net flow positive" tone="green" />
          <TerminalMetric label="Options Max Pain" value="$67,000" detail="Medium expiry risk" tone="amber" />
          <TerminalMetric label="Coinbase Premium" value="+0.12%" detail="Spot demand proxy" tone="green" />
        </div>
      </TerminalPanel>
      <TerminalPanel title="Macro Pulse" eyebrow="News volume and severity">
        <LinePanel series={[42, 44, 48, 51, 58, 62, 59, 64, 71, 68, 65, 70]} tone="amber" />
      </TerminalPanel>
    </div>
  );
}

function BtcAltcoinImpact({ data }: { data: BtcDeepAnalysis }) {
  return (
    <TerminalPanel title="BTC Impact On Scanner" eyebrow="Rules that upgrade or downgrade altcoin actions">
      <RuleList rules={data.marketImpactRules} />
    </TerminalPanel>
  );
}

function BtcScenarioBoard({ data }: { data: BtcDeepAnalysis }) {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {data.scenarios.map((scenario) => (
        <TerminalPanel key={scenario.label} title={scenario.label} eyebrow={`${scenario.probabilityPct}% probability`}>
          <div className="space-y-3">
            <div className="h-2 rounded-full bg-surface"><div className="h-2 rounded-full bg-amber" style={{ width: `${scenario.probabilityPct}%` }} /></div>
            <ReasonBox title="Triggers" items={scenario.triggers} tone="blue" />
            <SummaryLine label="Scanner Impact" value={scenario.scannerImpact} />
            <SummaryLine label="Risk" value={scenario.risk} />
          </div>
        </TerminalPanel>
      ))}
    </div>
  );
}

function MiniChartGrid({ data, large = false, compact = false }: { data: DeepAnalysisChartPoint[]; large?: boolean; compact?: boolean }) {
  const panels = [
    { label: "Price", values: data.map((point) => point.price), tone: "green" as const },
    { label: "Open Interest", values: data.map((point) => point.openInterest), tone: "amber" as const },
    { label: "Funding", values: data.map((point) => point.fundingRatePct), tone: "red" as const },
    { label: "CVD", values: data.map((point) => point.cvd), tone: "blue" as const },
    { label: "Bid Depth", values: data.map((point) => point.bidDepth), tone: "green" as const },
    { label: "Liquidation", values: data.map((point) => point.longLiquidationUsd + point.shortLiquidationUsd), tone: "red" as const }
  ];
  const visible = compact ? panels.slice(1, 3) : panels;
  return (
    <div className={cn("grid gap-3", large ? "xl:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3")}>
      {visible.map((panel) => (
        <div key={panel.label} className="rounded-[8px] border border-border bg-surface p-3">
          <div className="mb-2 text-[10px] uppercase text-muted">{panel.label}</div>
          <LinePanel series={panel.values} tone={panel.tone} height={large ? 160 : 118} />
        </div>
      ))}
    </div>
  );
}

function WorkflowStrip({ data, vertical = false }: { data: TokenDeepAnalysis; vertical?: boolean }) {
  const steps = [
    { label: "Market", value: data.decisionStack.market, tone: "amber" as const },
    { label: "Candidate", value: data.decisionStack.candidate, tone: "blue" as const },
    { label: "Entry", value: data.decisionStack.entry, tone: entryTone(data.header.entryQuality) },
    { label: "Danger", value: data.decisionStack.danger, tone: data.header.manipulationRiskScore >= 70 ? "red" as const : "amber" as const },
    { label: "Decision", value: actionLabel(data.decisionStack.finalDecision), tone: actionTone(data.decisionStack.finalDecision) }
  ];
  return (
    <div className={cn("grid gap-2", vertical ? "grid-cols-1" : "md:grid-cols-5")}>
      {steps.map((step) => (
        <div key={step.label} className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-[10px] uppercase text-muted">{step.label}</div>
          <div className={cn("mt-2 text-sm font-semibold uppercase leading-5", toneText(step.tone))}>{step.value}</div>
        </div>
      ))}
    </div>
  );
}

function ReplayTimeline({ events }: { events: TokenDeepAnalysis["eventReplay"] | BtcDeepAnalysis["eventReplay"] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {events.map((event) => (
        <div key={event.label} className="rounded-[8px] border border-border bg-surface p-3">
          <Badge tone={event.depthState === "COLLAPSING" ? "red" : event.depthState === "THIN" ? "amber" : "green"}>{event.label}</Badge>
          <div className="mt-3 text-sm font-semibold uppercase text-foreground">{event.event}</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted">
            <span>Price {formatPct(event.priceMovePct)}</span>
            <span>OI {formatPct(event.oiMovePct)}</span>
            <span>{event.fundingState.replaceAll("_", " ")}</span>
            <span>{event.depthState}</span>
          </div>
          <p className="mt-3 text-sm leading-5 text-muted">{event.interpretation}</p>
        </div>
      ))}
    </div>
  );
}

function RuleList({ rules }: { rules: BtcDeepAnalysis["marketImpactRules"] }) {
  return (
    <div className="space-y-2">
      {rules.map((rule) => (
        <div key={rule.condition} className="rounded-[8px] border border-border bg-surface p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{rule.condition}</Badge>
            <Badge tone="amber">{rule.allowedAction}</Badge>
          </div>
          <p className="mt-2 text-sm leading-5 text-muted">{rule.scannerRule}</p>
          <p className="mt-1 font-mono text-xs text-red">{rule.downgrade}</p>
        </div>
      ))}
    </div>
  );
}

function ReasonGrid({ groups }: { groups: Array<{ title: string; tone: "green" | "amber" | "red" | "blue"; items: string[] }> }) {
  return (
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      {groups.map((group) => <ReasonBox key={group.title} {...group} />)}
    </div>
  );
}

function ReasonBox({ title, tone, items }: { title: string; tone: "green" | "amber" | "red" | "blue"; items: string[] }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <Badge tone={tone}>{title}</Badge>
      <ul className="mt-3 space-y-2 text-sm leading-5 text-muted">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <p className="mt-2 text-sm leading-5 text-foreground">{value ?? "No data available."}</p>
    </div>
  );
}

function normalizeSymbol(value: string): string {
  const cleaned = value.trim().toUpperCase().replace("/", "");
  if (!cleaned || cleaned === "BTC" || cleaned === "BTCUSDT") return "BTCUSDT";
  return cleaned.endsWith("USDT") ? cleaned : `${cleaned}USDT`;
}

function formatLabel(value: string): string {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function scoreTone(value: number): "green" | "amber" | "red" {
  if (value >= 70) return "green";
  if (value >= 50) return "amber";
  return "red";
}

function entryTone(value: TokenDeepAnalysis["header"]["entryQuality"]): "green" | "amber" | "red" | "blue" {
  if (value === "A_CLEAN" || value === "B_ACCEPTABLE") return "green";
  if (value === "C_LATE") return "amber";
  if (value === "D_BAD" || value === "F_DO_NOT_CHASE") return "red";
  return "blue";
}

function toneText(tone: "green" | "amber" | "red" | "blue" | "neutral") {
  if (tone === "green") return "text-green";
  if (tone === "amber") return "text-amber";
  if (tone === "red") return "text-red";
  if (tone === "blue") return "text-blue";
  return "text-foreground";
}
