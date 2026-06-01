import type { MarketLabSnapshot, MarketManipulationRisk, RiskSeverity } from "@altintel/core";
import { Badge, Button, SourceStatusPill, cn } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, Database, Filter, Search, Zap } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { api } from "../api/client";
import {
  BarPanel,
  BtcLightweightChart,
  BubbleChart,
  CompactMatrix,
  DistributionHistogram,
  Heatmap,
  LinePanel,
  RadialGauge,
  TerminalMetric,
  TerminalPanel,
  Treemap,
  type BubblePoint,
  type HeatmapRow,
  type TreemapItem
} from "../components/dashboard-visuals";
import { formatPct, formatUsd, timeAgo } from "../lib/format";
import { severityTone } from "../lib/tone";

const marketTabs = [
  "Overview",
  "Regime",
  "Breadth",
  "Sectors",
  "Derivatives",
  "Liquidation",
  "Orderbook",
  "ETF & Options",
  "Macro",
  "X Catalysts",
  "Unlocks",
  "Anomalies"
] as const;

type MarketTab = (typeof marketTabs)[number];
type BadgeTone = "neutral" | "green" | "amber" | "red" | "blue";

interface MarketLabVisuals {
  dominanceSeries: number[];
  ethBtcSeries: number[];
  altBasketSeries: number[];
  regimeTimeline: number[];
  emaBreadthSeries: number[];
  advanceDeclineSeries: number[];
  newHighLowValues: number[];
  breadthHeatmap: HeatmapRow[];
  strengthDistribution: Array<{ label: string; value: number; tone?: "green" | "amber" | "red" }>;
  breadthBySector: Array<{ label: string; values: number[] }>;
  sectorTreemap: TreemapItem[];
  sectorBubbles: BubblePoint[];
  sectorTimeline: number[];
  sectorMatrix: Array<{ label: string; values: number[] }>;
  oiHeatmap: HeatmapRow[];
  fundingHeatmap: HeatmapRow[];
  derivativesBubbles: BubblePoint[];
  derivativesRiskRows: Array<{ symbol: string; pattern: string; oi4h: number; funding: string; cvd: string; risk: string; action: string }>;
  liquidationHeatmap: HeatmapRow[];
  liquidationEvents: Array<{ time: string; symbol: string; side: string; amountUsd: number; severity: RiskSeverity; reaction: string }>;
  orderbookMatrix: Array<{ label: string; values: number[] }>;
  macroPulse: number[];
  macroTopics: Array<{ label: string; value: number; tone?: "green" | "amber" | "red" }>;
  xHeatmap: HeatmapRow[];
  catalystBubbles: BubblePoint[];
  unlockMatrix: Array<{ label: string; values: number[] }>;
  anomalyMatrix: Array<{ label: string; values: number[] }>;
  anomalyTimeline: number[];
  anomalyEvents: Array<{ time: string; scope: string; type: string; severity: RiskSeverity; reason: string; tab: MarketTab }>;
}

export function MarketLabPage() {
  const { data } = useQuery({ queryKey: ["market-lab"], queryFn: api.marketLab });
  const [activeTab, setActiveTab] = useState<MarketTab>("Overview");
  const [timeframe, setTimeframe] = useState("4H");
  const [scope, setScope] = useState("Both");
  const [universe, setUniverse] = useState("All Binance USDT");
  const [query, setQuery] = useState("");
  const visuals = useMemo(() => (data ? buildMarketLabVisuals(data) : null), [data]);

  if (!data || !visuals) return null;

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTab = tabFromQuery(query);
    if (nextTab) setActiveTab(nextTab);
  }

  return (
    <div className="flex flex-col gap-4">
      <MarketTopBar
        query={query}
        onQueryChange={setQuery}
        onSubmit={handleSearch}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        scope={scope}
        onScopeChange={setScope}
        universe={universe}
        onUniverseChange={setUniverse}
        updatedAt={data.generatedAt}
      />

      <MarketContextStrip data={data} />

      <MarketTabs activeTab={activeTab} onChange={setActiveTab} />

      <div className="grid min-w-0 gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
        <MarketLeftSidebar data={data} timeframe={timeframe} scope={scope} universe={universe} activeTab={activeTab} />
        <main className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-panel px-4 py-3">
            <div>
              <div className="text-[10px] uppercase text-muted">Active tab workspace</div>
              <h1 className="text-sm font-semibold uppercase text-foreground">{activeTab}</h1>
            </div>
            <span className="font-mono text-xs uppercase text-muted">{timeframe} · {scope}</span>
          </div>
          <ActiveTabWorkspace tab={activeTab} data={data} visuals={visuals} onTabChange={setActiveTab} />
        </main>
      </div>
    </div>
  );
}

function MarketTopBar({
  query,
  onQueryChange,
  onSubmit,
  timeframe,
  onTimeframeChange,
  scope,
  onScopeChange,
  universe,
  onUniverseChange,
  updatedAt
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  timeframe: string;
  onTimeframeChange: (value: string) => void;
  scope: string;
  onScopeChange: (value: string) => void;
  universe: string;
  onUniverseChange: (value: string) => void;
  updatedAt: string;
}) {
  return (
    <section className="rounded-[8px] border border-border bg-panel shadow-panel">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <div className="text-[10px] uppercase text-muted">AltIntel Market Lab</div>
            <h1 className="text-xl font-semibold uppercase text-foreground">Market Intelligence</h1>
          </div>
          <span className="font-mono text-xs text-muted">{timeAgo(updatedAt)}</span>
        </div>

        <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr_0.85fr_1fr]">
          <form onSubmit={onSubmit} className="flex min-w-0 items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
              placeholder="Search BTC, SOL, sector, event..."
            />
          </form>
          <SegmentedControl label="Timeframe" value={timeframe} options={["15m", "1H", "4H", "1D"]} onChange={onTimeframeChange} />
          <SegmentedControl label="Market" value={scope} options={["Spot", "Futures", "Both"]} onChange={onScopeChange} />
          <SelectControl
            label="Universe"
            value={universe}
            options={["All Binance USDT", "Top 100 by volume", "Top 200 by volume", "Futures only", "Watchlist only"]}
            onChange={onUniverseChange}
          />
        </div>
      </div>
    </section>
  );
}

function MarketContextStrip({ data }: { data: MarketLabSnapshot }) {
  const riskTone = data.manipulationRisk && data.manipulationRisk.riskScore >= 70 ? "red" : data.manipulationRisk && data.manipulationRisk.riskScore >= 55 ? "amber" : "green";
  return (
    <section className="rounded-[8px] border border-amber/35 bg-amber/10 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="text-[10px] uppercase text-muted">Market context</div>
          <h2 className="text-lg font-semibold uppercase text-foreground">Regime: Yellow</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="amber">Selective Watch</Badge>
          <Badge tone="green">BTC Mild Bullish</Badge>
          <Badge tone="amber">BTC.D Rising</Badge>
          <Badge tone="blue">Breadth Mixed</Badge>
          <Badge tone={riskTone}>Manipulation {data.manipulationRisk?.riskLevel ?? "Unknown"}</Badge>
          {data.marketQuality ? <Badge tone="blue">{data.marketQuality.playbook.label}</Badge> : null}
        </div>
      </div>
      <p className="mt-3 max-w-5xl text-sm leading-6 text-muted">
        {data.marketQuality?.playbook.scannerRule ?? "BTC dominance is rising while alt breadth remains narrow."}
      </p>
    </section>
  );
}

function MarketTabs({ activeTab, onChange }: { activeTab: MarketTab; onChange: (tab: MarketTab) => void }) {
  return (
    <nav className="overflow-x-auto rounded-[8px] border border-border bg-panel p-2">
      <div className="flex min-w-max gap-2">
        {marketTabs.map((tab) => (
          <Button
            key={tab}
            onClick={() => onChange(tab)}
            className={cn("h-9 shrink-0 px-3 text-xs uppercase", activeTab === tab && "border-border-strong bg-panel-strong text-green")}
          >
            {tab}
          </Button>
        ))}
      </div>
    </nav>
  );
}

function MarketLeftSidebar({
  data,
  timeframe,
  scope,
  universe,
  activeTab
}: {
  data: MarketLabSnapshot;
  timeframe: string;
  scope: string;
  universe: string;
  activeTab: MarketTab;
}) {
  return (
    <aside className="flex min-w-0 flex-col gap-3">
      <SidebarBlock title="Market Snapshot" icon={<Activity className="h-4 w-4 text-green" />}>
        <SidebarLine label="Regime" value="YELLOW" tone="amber" />
        <SidebarLine label="Confidence" value="68" />
        <SidebarLine label="Permission" value="Selective Watch" tone="amber" />
      </SidebarBlock>
      <SidebarBlock title="BTC Snapshot" icon={<Zap className="h-4 w-4 text-amber" />}>
        <SidebarLine label="Trend" value="Mild Bullish" tone="green" />
        <SidebarLine label="Support" value={formatUsd(data.regime.price * 0.966, false)} />
        <SidebarLine label="Resistance" value={formatUsd(data.regime.price * 1.018, false)} />
        <SidebarLine label="ATR" value="2.4%" />
      </SidebarBlock>
      <SidebarBlock title="Alt Snapshot" icon={<Filter className="h-4 w-4 text-blue" />}>
        <SidebarLine label="Breadth" value="Mixed" tone="blue" />
        <SidebarLine label="EMA20 Above" value="52%" />
        <SidebarLine label="EMA50 Above" value="41%" />
        <SidebarLine label="Leading Sector" value="AI" tone="green" />
      </SidebarBlock>
      <SidebarBlock title="Risk Snapshot" icon={<AlertTriangle className="h-4 w-4 text-red" />}>
        <SidebarLine label="Macro" value="Medium" tone="amber" />
        <SidebarLine label="Funding Hot" value={String(data.manipulationRisk?.fundingHotCount ?? 0)} tone="amber" />
        <SidebarLine label="OI Spike" value={String(data.manipulationRisk?.oiSpikeThinBookCount ?? 0)} tone="red" />
        <SidebarLine label="Unlock Near" value={String(data.tokenUnlocks.length)} />
      </SidebarBlock>
      {data.marketQuality ? (
        <SidebarBlock title="Playbook Snapshot" icon={<AlertTriangle className="h-4 w-4 text-amber" />}>
          <SidebarLine label="Playbook" value={data.marketQuality.playbook.label} tone="blue" />
          <SidebarLine label="Confidence" value={`${data.marketQuality.playbook.confidence}%`} tone="amber" />
          <SidebarLine label="Contradictions" value={String(data.marketQuality.contradictionCount)} tone="red" />
          <SidebarLine label="Session" value={formatQualityLabel(data.marketQuality.sessionMode.label)} tone={sessionTone(data.marketQuality.sessionMode.risk)} />
        </SidebarBlock>
      ) : null}
      <SidebarBlock title="Quick Filters" icon={<Database className="h-4 w-4 text-muted" />}>
        <SidebarLine label="Tab" value={activeTab} tone="blue" />
        <SidebarLine label="Timeframe" value={timeframe} />
        <SidebarLine label="Market" value={scope} />
        <SidebarLine label="Universe" value={universe.replace("All ", "")} />
      </SidebarBlock>
    </aside>
  );
}

function ActiveTabWorkspace({
  tab,
  data,
  visuals,
  onTabChange
}: {
  tab: MarketTab;
  data: MarketLabSnapshot;
  visuals: MarketLabVisuals;
  onTabChange: (tab: MarketTab) => void;
}) {
  if (tab === "Overview") return <OverviewTab data={data} visuals={visuals} onTabChange={onTabChange} />;
  if (tab === "Regime") return <RegimeTab data={data} visuals={visuals} />;
  if (tab === "Breadth") return <BreadthTab visuals={visuals} />;
  if (tab === "Sectors") return <SectorsTab visuals={visuals} />;
  if (tab === "Derivatives") return <DerivativesTab data={data} visuals={visuals} />;
  if (tab === "Liquidation") return <LiquidationTab data={data} visuals={visuals} />;
  if (tab === "Orderbook") return <OrderbookTab data={data} visuals={visuals} />;
  if (tab === "ETF & Options") return <EtfOptionsTab />;
  if (tab === "Macro") return <MacroTab data={data} visuals={visuals} />;
  if (tab === "X Catalysts") return <XCatalystsTab visuals={visuals} />;
  if (tab === "Unlocks") return <UnlocksTab data={data} visuals={visuals} />;
  return <AnomaliesTab data={data} visuals={visuals} onTabChange={onTabChange} />;
}

function OverviewTab({ data, visuals, onTabChange }: { data: MarketLabSnapshot; visuals: MarketLabVisuals; onTabChange: (tab: MarketTab) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <TerminalPanel title="BTC Structure" eyebrow="Regime input" action={<OpenTabButton tab="Regime" onTabChange={onTabChange} />}>
          <div className="flex flex-col gap-3">
            <BtcLightweightChart price={data.regime.price} />
            <div className="grid gap-3 sm:grid-cols-3">
              <TerminalMetric label="Trend" value="Mild Bullish" tone="green" />
              <TerminalMetric label="Support" value={formatUsd(data.regime.price * 0.966, false)} />
              <TerminalMetric label="Resistance" value={formatUsd(data.regime.price * 1.018, false)} tone="amber" />
            </div>
          </div>
        </TerminalPanel>

        <TerminalPanel title="BTC Dominance / Alt Pressure" eyebrow="Relative pressure" action={<OpenTabButton tab="Regime" onTabChange={onTabChange} />}>
          <div className="grid gap-3">
            <LinePanel series={visuals.dominanceSeries} tone="amber" />
            <LinePanel series={visuals.ethBtcSeries} tone="blue" />
            <div className="grid gap-3 sm:grid-cols-2">
              <TerminalMetric label="BTC.D" value={`${data.regime.dominancePct}%`} detail="Rising pressure" tone="amber" />
              <TerminalMetric label="Alt Pressure" value="BTC-Dominant" detail="Alt basket lagging" tone="red" />
            </div>
          </div>
        </TerminalPanel>

        <TerminalPanel title="Altcoin Breadth" eyebrow="Participation" action={<OpenTabButton tab="Breadth" onTabChange={onTabChange} />}>
          <div className="grid gap-3 md:grid-cols-[0.9fr_1.1fr]">
            <RadialGauge value={47} label="Mixed" detail="Breadth is not broad enough for aggressive altcoin exposure." />
            <div className="grid gap-3">
              <LinePanel series={visuals.emaBreadthSeries} tone="green" />
              <Heatmap rows={visuals.breadthHeatmap.slice(0, 3)} />
            </div>
          </div>
        </TerminalPanel>

        <TerminalPanel title="Sector Rotation" eyebrow="Narrative leadership" action={<OpenTabButton tab="Sectors" onTabChange={onTabChange} />}>
          <div className="grid gap-3">
            <Treemap items={visuals.sectorTreemap} />
            <BubbleChart points={visuals.sectorBubbles} xLabel="Avg RS vs BTC" yLabel="Avg OI change" />
          </div>
        </TerminalPanel>

        <TerminalPanel title="Derivatives Stress" eyebrow="Leverage context" action={<OpenTabButton tab="Derivatives" onTabChange={onTabChange} />}>
          <div className="grid gap-3">
            <Heatmap rows={visuals.oiHeatmap} />
            <Heatmap rows={visuals.fundingHeatmap} />
          </div>
        </TerminalPanel>

        <TerminalPanel title="Liquidation / Orderbook Pressure" eyebrow="Liquidity risk" action={<OpenTabButton tab="Liquidation" onTabChange={onTabChange} />}>
          <div className="grid gap-3">
            <CompactMatrix rows={visuals.orderbookMatrix} columns={["Spread", "Depth", "Bid wall", "Ask wall", "Slippage", "Risk"]} />
            <EventList events={visuals.liquidationEvents.slice(0, 3)} />
          </div>
        </TerminalPanel>

        <TerminalPanel title="Macro / ETF / Options" eyebrow="External risk" action={<OpenTabButton tab="Macro" onTabChange={onTabChange} />}>
          <div className="grid gap-3 md:grid-cols-2">
            <RadialGauge value={58} label="Macro Medium" detail="CPI is the next major risk event. ETF flow is supportive but not decisive." />
            <div className="flex flex-col gap-3">
              <LinePanel series={visuals.macroPulse} tone="amber" />
              <DistributionHistogram buckets={visuals.macroTopics} />
            </div>
          </div>
        </TerminalPanel>

        <TerminalPanel title="X Catalysts / Unlocks" eyebrow="Project events" action={<OpenTabButton tab="X Catalysts" onTabChange={onTabChange} />}>
          <div className="grid gap-3">
            <Heatmap rows={visuals.xHeatmap} />
            <CompactMatrix rows={visuals.unlockMatrix} columns={["Days", "Supply", "USD", "Volume", "Severity", "Penalty"]} />
          </div>
        </TerminalPanel>
      </div>

      {data.marketQuality ? <MarketQualityOverview data={data.marketQuality} /> : null}

      <TerminalPanel title="Market Anomaly Feed" eyebrow="Latest abnormal events">
        <AnomalyFeed events={visuals.anomalyEvents} onTabChange={onTabChange} />
      </TerminalPanel>
    </div>
  );
}

function MarketQualityOverview({ data }: { data: NonNullable<MarketLabSnapshot["marketQuality"]> }) {
  return (
    <TerminalPanel title="Market Playbook / Tradeability Guard" eyebrow="Opportunity, tradeability, danger">
      <div className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs uppercase text-muted">Current Market Playbook</div>
              <div className="mt-1 text-sm font-semibold uppercase text-foreground">{data.playbook.label}</div>
            </div>
            <Badge tone="blue">Confidence {data.playbook.confidence}%</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{data.playbook.scannerRule}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.playbook.reasons.map((reason) => (
              <Badge key={reason} tone="neutral">{reason}</Badge>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <TerminalMetric label="Contradictions" value={String(data.contradictionCount)} detail="Active market conflicts" tone={data.contradictionCount >= 10 ? "red" : "amber"} />
          <TerminalMetric label="Session Risk" value={data.sessionMode.risk} detail={formatQualityLabel(data.sessionMode.label)} tone={sessionTone(data.sessionMode.risk)} />
          <TerminalMetric label="Depth Collapse" value={String(data.liquidityTrapWatch.depthCollapseCount)} detail="Liquidity trap watch" tone="red" />
          <TerminalMetric label="Avoid Accuracy" value={`${data.scannerQuality.avoidWarningAccuracyPct}%`} detail="Journal feedback" tone="green" />
        </div>
      </div>
    </TerminalPanel>
  );
}

function RegimeTab({ data, visuals }: { data: MarketLabSnapshot; visuals: MarketLabVisuals }) {
  const btcDecisionStack = [
    { label: "Market Permission", value: "Selective Watch", detail: "Altcoin trades require clean retest or pullback.", tone: "amber" as const },
    { label: "BTC Structure", value: "Mild Bullish", detail: "HH/HL remains intact but price is close to resistance.", tone: "green" as const },
    { label: "Dominance Pressure", value: "Rising", detail: "BTC.D is pressuring broad altcoin participation.", tone: "amber" as const },
    { label: "Entry Climate", value: "Do Not Chase", detail: "Prefer retests because breadth is mixed and session risk is elevated.", tone: "red" as const }
  ];

  return (
    <div className="flex flex-col gap-4">
      <TerminalPanel title="BTC Regime Lab" eyebrow="Market permission, BTC structure, dominance, and altcoin operating mode">
        <div className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="amber">Yellow</Badge>
              <Badge tone="green">BTC Mild Bullish</Badge>
              <Badge tone="amber">BTC.D Rising</Badge>
              <Badge tone="blue">ETH/BTC Neutral</Badge>
              <Badge tone={sessionTone(data.marketQuality?.sessionMode.risk ?? "NORMAL")}>{formatQualityLabel(data.marketQuality?.sessionMode.label ?? "US_SESSION")}</Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">Selective watch only. Favor clean retests with liquidity and neutral funding.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {btcDecisionStack.map((item) => (
              <TerminalMetric key={item.label} label={item.label} value={item.value} detail={item.detail} tone={item.tone} />
            ))}
          </div>
        </div>
      </TerminalPanel>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <TerminalPanel title="BTC Candlestick Chart" eyebrow="Candles + EMA20 + EMA50 + volume + key levels">
          <BtcLightweightChart price={data.regime.price} />
        </TerminalPanel>
        <TerminalPanel title="Regime Score Breakdown" eyebrow="Why regime is yellow">
          <ScoreBreakdown
            rows={[
              ["BTC Trend", 22, "green"],
              ["Volatility", 8, "green"],
              ["BTC Dominance", -12, "red"],
              ["ETH/BTC", 0, "blue"],
              ["Breadth", -8, "amber"],
              ["Derivatives", -4, "amber"],
              ["Macro", -5, "amber"]
            ]}
            footer="Final Regime: YELLOW"
          />
        </TerminalPanel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TerminalPanel title="BTC Trend Metrics" eyebrow="Structure">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <TerminalMetric label="Price" value={formatUsd(data.regime.price, false)} />
            <TerminalMetric label="Trend" value="Mild Bullish" tone="green" />
            <TerminalMetric label="Volatility" value={data.regime.volatility} tone="amber" />
            <TerminalMetric label="Coinbase Premium" value={formatPct(data.regime.coinbasePremiumPct, 2)} tone="green" />
          </div>
        </TerminalPanel>

        <TerminalPanel title="BTC Key Levels And Invalidation" eyebrow="Regime map">
          <div className="grid gap-3 sm:grid-cols-2">
            <TerminalMetric label="Support" value="$66,094" detail="Losing this weakens altcoin permission." tone="green" />
            <TerminalMetric label="Resistance" value="$69,652" detail="Rejection here keeps scanner conservative." tone="amber" />
            <TerminalMetric label="Bullish Trigger" value="$69,900+" detail="4H close above resistance improves breadth permission." tone="green" />
            <TerminalMetric label="Risk Trigger" value="$66,000-" detail="Breakdown suppresses BUY WATCH labels." tone="red" />
          </div>
        </TerminalPanel>

        <TerminalPanel title="BTC Dominance + ETH/BTC" eyebrow="Alt pressure">
          <div className="grid gap-3 md:grid-cols-2">
            <LinePanel series={visuals.dominanceSeries} tone="amber" />
            <LinePanel series={visuals.ethBtcSeries} tone="blue" />
          </div>
        </TerminalPanel>

        <TerminalPanel title="BTC Volatility Panel" eyebrow="ATR and extension">
          <div className="grid gap-3 sm:grid-cols-3">
            <TerminalMetric label="ATR" value="2.4%" detail="Medium volatility" tone="amber" />
            <TerminalMetric label="EMA20 Distance" value="+1.6%" detail="Not overheated" />
            <TerminalMetric label="Structure" value="HH/HL" detail="Constructive but near resistance" tone="green" />
          </div>
        </TerminalPanel>

        <TerminalPanel title="BTC vs Alt Basket Relative Chart" eyebrow="Return index">
          <LinePanel series={visuals.altBasketSeries} tone="green" />
        </TerminalPanel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <TerminalPanel title="Regime Timeline" eyebrow="Green / yellow / red history">
          <BarPanel values={visuals.regimeTimeline} positiveColor="#7bd88f" negativeColor="#ff6b5f" />
        </TerminalPanel>

        <TerminalPanel title="Regime-Specific Scanner Rules" eyebrow="How BTC controls scanner actions">
          <DataTable
            headers={["Condition", "Scanner Rule", "Allowed Action", "Downgrade"]}
            rows={[
              ["BTC breaks resistance", "Allow stronger watch labels", "BUY WATCH / WAIT RETEST", "None if tradeability is clean"],
              ["BTC near resistance", "Require retest or pullback", "WAIT RETEST", "BUY WATCH -> WAIT RETEST"],
              ["BTC.D rising", "Suppress broad alt chasing", "WATCH ONLY", "BUY WATCH -> WATCH ONLY"],
              ["BTC loses support", "Risk-off scanner", "AVOID / WATCH ONLY", "All bullish labels downgraded"]
            ]}
          />
        </TerminalPanel>
      </div>

      <TerminalPanel title="BTC Scenario Board" eyebrow="What changes the next decision state">
        <div className="grid gap-3 md:grid-cols-3">
          <ScenarioCard
            title="Bullish Continuation"
            tone="green"
            triggers={["BTC closes above $69,900", "BTC.D stops rising", "ETH/BTC turns up", "Breadth expands above EMA20"]}
            result="Scanner can allow clean BUY WATCH candidates if tradeability is A/B."
          />
          <ScenarioCard
            title="Selective Chop"
            tone="amber"
            triggers={["BTC holds range", "BTC.D remains firm", "Breadth mixed", "Funding heat isolated"]}
            result="Default remains WAIT_RETEST, WAIT_PULLBACK, and no-chase alerts."
          />
          <ScenarioCard
            title="Risk-Off Breakdown"
            tone="red"
            triggers={["BTC loses $66,000", "Alt breadth collapses", "Long liquidations accelerate", "Macro risk rises"]}
            result="Suppress BUY WATCH and downgrade scanner actions to WATCH_ONLY or AVOID."
          />
        </div>
      </TerminalPanel>
    </div>
  );
}

function BreadthTab({ visuals }: { visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-4">
        <TerminalPanel title="Breadth Gauge" eyebrow="Participation">
          <RadialGauge value={47} label="Mixed" detail="Strength exists, but participation is not broad." />
        </TerminalPanel>
        <TerminalPanel title="% Above EMA20 / EMA50" eyebrow="Expansion">
          <LinePanel series={visuals.emaBreadthSeries} tone="green" />
        </TerminalPanel>
        <TerminalPanel title="Advance / Decline Line" eyebrow="Internal health">
          <LinePanel series={visuals.advanceDeclineSeries} tone="blue" />
        </TerminalPanel>
        <TerminalPanel title="New High / New Low" eyebrow="Breadth quality">
          <BarPanel values={visuals.newHighLowValues} />
        </TerminalPanel>
      </div>

      <TerminalPanel title="Multi-Timeframe Breadth Heatmap" eyebrow="Rows: 15m / 1H / 4H / 1D">
        <Heatmap rows={visuals.breadthHeatmap} />
      </TerminalPanel>

      <div className="grid gap-4 lg:grid-cols-2">
        <TerminalPanel title="Altcoin Strength Distribution" eyebrow="Market participation buckets">
          <DistributionHistogram buckets={visuals.strengthDistribution} />
        </TerminalPanel>
        <TerminalPanel title="Breadth by Sector" eyebrow="Sector-level internal health">
          <CompactMatrix rows={visuals.breadthBySector} columns={["Breadth", "Avg RS", "Avg OI", "Funding", "Risk", "Catalyst"]} />
        </TerminalPanel>
      </div>
    </div>
  );
}

function ScenarioCard({ title, tone, triggers, result }: { title: string; tone: BadgeTone; triggers: string[]; result: string }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-4">
      <Badge tone={tone}>{title}</Badge>
      <div className="mt-3 space-y-2">
        {triggers.map((trigger) => (
          <div key={trigger} className="rounded-[6px] border border-border bg-panel px-3 py-2 text-xs leading-5 text-muted">
            {trigger}
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm leading-6 text-foreground">{result}</p>
    </div>
  );
}

function SectorsTab({ visuals }: { visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Sector Treemap" eyebrow="Tile size: volume, color: rotation">
          <Treemap items={visuals.sectorTreemap} />
        </TerminalPanel>
        <TerminalPanel title="Sector Bubble Chart" eyebrow="RS vs OI">
          <BubbleChart points={visuals.sectorBubbles} xLabel="Average RS vs BTC" yLabel="Average OI change" />
        </TerminalPanel>
        <TerminalPanel title="Sector Rotation Timeline" eyebrow="Leadership over time">
          <LinePanel series={visuals.sectorTimeline} tone="green" height={180} />
        </TerminalPanel>
        <TerminalPanel title="Sector Breadth Heatmap" eyebrow="Breadth / RS / OI / funding / risk">
          <CompactMatrix rows={visuals.sectorMatrix} columns={["Breadth", "RS", "OI", "Funding", "Volume", "Risk", "Catalyst"]} />
        </TerminalPanel>
      </div>

      <TerminalPanel title="Sector Leadership Table" eyebrow="Leading, improving, mixed, fading, weak">
        <DataTable
          headers={["Sector", "Rotation", "State", "Breadth", "Avg RS", "Avg OI", "Funding", "Leader", "Risk"]}
          rows={[
            ["AI", "84", "Leading", "58%", "+3.2%", "+8.1%", "Neutral", "NEAR", "Hype concentration"],
            ["Oracle", "79", "Improving", "62%", "+2.4%", "+6.8%", "Neutral", "LINK", "BTC near resistance"],
            ["L1", "74", "Mixed", "54%", "+1.8%", "+5.6%", "Neutral", "SOL", "Narrow leadership"],
            ["Meme", "41", "Weak", "28%", "-1.4%", "+11.2%", "Hot", "PIPPIN", "Exit risk"]
          ]}
        />
      </TerminalPanel>

      <TerminalPanel title="Selected Sector Detail" eyebrow="AI sector context">
        <div className="grid gap-3 lg:grid-cols-4">
          <TerminalMetric label="Summary" value="Leading" detail="Leadership exists but suspicious pumps are concentrated here." tone="green" />
          <TerminalMetric label="Top Leaders" value="NEAR / RNDR" detail="Relative strength leaders" />
          <TerminalMetric label="Top Risk" value="COAI" detail="Low float + futures access" tone="red" />
          <TerminalMetric label="Shortcut" value="Scanner" detail="Filter scanner by sector AI" tone="blue" />
        </div>
      </TerminalPanel>
    </div>
  );
}

function DerivativesTab({ data, visuals }: { data: MarketLabSnapshot; visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="OI Heatmap" eyebrow="Where leverage is building">
          <Heatmap rows={visuals.oiHeatmap} />
        </TerminalPanel>
        <TerminalPanel title="Funding Heatmap" eyebrow="Crowding state">
          <Heatmap rows={visuals.fundingHeatmap} />
        </TerminalPanel>
        <TerminalPanel title="Long / Short Positioning" eyebrow="Global and top-trader positioning">
          <div className="grid gap-3 sm:grid-cols-3">
            <TerminalMetric label="Global L/S" value="1.36" detail="Long skew building" tone="amber" />
            <TerminalMetric label="Top Trader L/S" value="1.71" detail="Crowding risk" tone="red" />
            <TerminalMetric label="Top Position Ratio" value="1.44" detail="Elevated but not extreme" tone="amber" />
          </div>
        </TerminalPanel>
        <TerminalPanel title="Taker Buy / Sell Pressure" eyebrow="Aggressive flow">
          <BarPanel values={[18, 24, -9, 31, 42, 15, -12, 28, 34, -6, 21, 38]} />
        </TerminalPanel>
        <TerminalPanel title="CVD Divergence Monitor" eyebrow="Price vs CVD confirmation">
          <BubbleChart points={visuals.derivativesBubbles} xLabel="Price change" yLabel="CVD divergence" />
        </TerminalPanel>
        <TerminalPanel title="OI Pattern Classifier" eyebrow="Price and OI relationship">
          <ClassificationList
            rows={[
              ["Price up + OI up", "Long Build-up", "Constructive only if funding stays neutral"],
              ["Price up + OI down", "Short Covering", "Move may fade without new demand"],
              ["Price down + OI up", "Short Build-up / Trapped Longs", "Watch liquidation cascade risk"],
              ["Price flat + OI up", "Squeeze Loading", "Requires range break confirmation"]
            ]}
          />
        </TerminalPanel>
      </div>

      <TerminalPanel title="Derivatives Risk Table" eyebrow="Symbol-level risk and action">
        <DataTable
          headers={["Symbol", "OI Pattern", "OI 4H", "Funding", "L/S", "Taker B/S", "CVD", "Risk", "Action"]}
          rows={visuals.derivativesRiskRows.map((row) => [
            row.symbol,
            row.pattern,
            formatPct(row.oi4h),
            row.funding,
            "1.36",
            "1.24",
            row.cvd,
            row.risk,
            row.action
          ])}
        />
      </TerminalPanel>

      <TerminalPanel title="Derivative Leaders From API" eyebrow="Current contract snapshot">
        <div className="grid gap-3 md:grid-cols-3">
          {data.derivativesLeaders.map((item) => (
            <TerminalMetric key={item.symbol} label={item.symbol} value={formatPct(item.oiChange4hPct)} detail={`Funding ${item.fundingRatePct.toFixed(3)}%`} tone={item.fundingRatePct > 0.03 ? "red" : "amber"} />
          ))}
        </div>
      </TerminalPanel>
    </div>
  );
}

function LiquidationTab({ data, visuals }: { data: MarketLabSnapshot; visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Market Liquidation Overview" eyebrow="Long vs short pressure">
          <div className="grid gap-3 sm:grid-cols-3">
            <TerminalMetric label="Long Liquidation" value="$82M" tone="red" />
            <TerminalMetric label="Short Liquidation" value="$61M" tone="green" />
            <TerminalMetric label="Imbalance" value="Long risk" tone="amber" />
          </div>
        </TerminalPanel>
        <TerminalPanel title="Liquidation Heatmap" eyebrow="Expected cluster zones">
          <Heatmap rows={visuals.liquidationHeatmap} />
        </TerminalPanel>
        <TerminalPanel title="Liquidation Map" eyebrow="Distance from current price">
          <CompactMatrix
            rows={data.liquidationRisks.map((item) => ({
              label: item.symbol,
              values: [item.side === "LONG" ? 72 : 48, Math.round(item.clusterDistancePct * 20), item.severity === "HIGH" ? 86 : 58, 64, 52, 70]
            }))}
            columns={["Long cluster", "Distance", "Severity", "Reaction", "Depth", "Risk"]}
          />
        </TerminalPanel>
        <TerminalPanel title="Max Pain Zones" eyebrow="Likely pressure zones">
          <LinePanel series={[42, 44, 49, 55, 63, 71, 68, 74, 82, 76, 70, 66]} tone="red" />
        </TerminalPanel>
        <TerminalPanel title="Long vs Short Liquidation" eyebrow="Imbalance bar chart">
          <BarPanel values={[-34, -22, 14, 28, -42, 36, 45, -18, 24, 31, -16, 29]} />
        </TerminalPanel>
        <TerminalPanel title="Squeeze Candidates" eyebrow="Current classifications">
          <ClassificationList
            rows={[
              ["LINKUSDT", "Short Squeeze Watch", "Short cluster above resistance; funding neutral"],
              ["INJUSDT", "Long Squeeze Risk", "Crowded long and bid depth thinning"],
              ["ARBUSDT", "Squeeze Loading", "OI rising while price compresses"],
              ["PIPPIN", "Post-Flush Recovery", "Needs depth recovery before watch"]
            ]}
          />
        </TerminalPanel>
      </div>

      <TerminalPanel title="Liquidation Event Feed" eyebrow="Recent abnormal liquidation events">
        <EventList events={visuals.liquidationEvents} />
      </TerminalPanel>
    </div>
  );
}

function OrderbookTab({ data, visuals }: { data: MarketLabSnapshot; visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Orderbook Heatmap" eyebrow="Liquidity changes over time">
          <CompactMatrix rows={visuals.orderbookMatrix} columns={["Spread", "Depth", "Bid wall", "Ask wall", "Slippage", "Risk"]} />
        </TerminalPanel>
        <TerminalPanel title="Large Limit Orders" eyebrow="Walls near price">
          <DataTable
            headers={["Symbol", "Side", "Distance", "Size", "Risk"]}
            rows={data.orderbookWalls.map((item) => [item.symbol, item.side, formatPct(item.distancePct), formatUsd(item.notionalUsd), item.side === "ASK" ? "Resistance wall" : "Support wall"])}
          />
        </TerminalPanel>
        <TerminalPanel title="Depth Imbalance" eyebrow="Bid depth vs ask depth">
          <BarPanel values={[22, 16, -18, -24, 31, 42, -35, 26, 19, -14, 33, -28]} />
        </TerminalPanel>
        <TerminalPanel title="Liquidity Walls" eyebrow="Wall above / wall below">
          <ClassificationList
            rows={[
              ["LINKUSDT", "Ask wall above", "$4.2M at 3.7% distance"],
              ["ARBUSDT", "Bid wall below", "$2.8M at 2.4% distance"],
              ["INJUSDT", "Bid depth thin", "Depth below price dropped 26% in 1H"],
              ["MYXUSDT", "Ask wall appeared", "Distribution risk after squeeze"]
            ]}
          />
        </TerminalPanel>
        <TerminalPanel title="Spot vs Futures Depth" eyebrow="Depth quality comparison">
          <LinePanel series={[52, 54, 57, 61, 60, 58, 64, 62, 67, 70, 68, 65]} tone="blue" />
        </TerminalPanel>
        <TerminalPanel title="Slippage Monitor" eyebrow="Estimated market order impact">
          <div className="grid gap-3 sm:grid-cols-4">
            <TerminalMetric label="$1K" value="0.02%" tone="green" />
            <TerminalMetric label="$5K" value="0.05%" tone="green" />
            <TerminalMetric label="$10K" value="0.11%" tone="amber" />
            <TerminalMetric label="$50K" value="0.42%" tone="red" />
          </div>
        </TerminalPanel>
      </div>

      <TerminalPanel title="Liquidity Risk Table" eyebrow="Spread, depth, walls, slippage">
        <DataTable
          headers={["Symbol", "Spread", "Depth +/-1%", "Wall Above", "Wall Below", "Slippage", "Risk"]}
          rows={[
            ["LINKUSDT", "0.04%", "$1.9M", "$4.2M", "$2.6M", "0.08%", "Low"],
            ["ARBUSDT", "0.03%", "$2.3M", "$1.7M", "$2.8M", "0.06%", "Low"],
            ["INJUSDT", "0.06%", "$1.1M", "$2.2M", "$0.8M", "0.19%", "Medium"],
            ["MYXUSDT", "0.18%", "$0.4M", "$1.9M", "$0.2M", "0.68%", "High"]
          ]}
        />
      </TerminalPanel>
    </div>
  );
}

function EtfOptionsTab() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="BTC ETF Flow" eyebrow="Daily flow and rolling net flow">
          <LinePanel series={[42, 46, 51, 48, 58, 63, 67, 62, 71, 74, 69, 77]} tone="green" />
        </TerminalPanel>
        <TerminalPanel title="ETH ETF Flow" eyebrow="Daily flow and rolling net flow">
          <LinePanel series={[39, 41, 42, 40, 45, 47, 46, 49, 51, 48, 50, 53]} tone="blue" />
        </TerminalPanel>
        <TerminalPanel title="ETF AUM / Net Assets" eyebrow="Institutional risk appetite">
          <div className="grid gap-3 sm:grid-cols-3">
            <TerminalMetric label="BTC AUM" value="$68.4B" tone="green" />
            <TerminalMetric label="ETH AUM" value="$12.8B" tone="blue" />
            <TerminalMetric label="Flow State" value="Supportive" tone="green" />
          </div>
        </TerminalPanel>
        <TerminalPanel title="ETF Premium / Discount" eyebrow="Abnormal deviations">
          <BarPanel values={[2, -1, 4, 3, -2, 1, 5, -3, 2, 4, -1, 3]} />
        </TerminalPanel>
        <TerminalPanel title="Options OI" eyebrow="Calls, puts, put/call ratio">
          <LinePanel series={[51, 54, 59, 61, 58, 64, 69, 73, 70, 76, 74, 79]} tone="amber" />
        </TerminalPanel>
        <TerminalPanel title="Options Volume" eyebrow="Call / put volume spike">
          <BarPanel values={[14, 18, -12, 22, 35, -16, 28, 44, -21, 31, 26, -18]} />
        </TerminalPanel>
      </div>
      <TerminalPanel title="Options Max Pain / Expiry Risk" eyebrow="BTC / ETH / SOL / XRP">
        <DataTable
          headers={["Asset", "Max Pain", "Spot", "Distance", "Expiry", "Risk"]}
          rows={[
            ["BTC", "$67,000", "$68,420", "+2.1%", "May 31", "Medium"],
            ["ETH", "$3,500", "$3,560", "+1.7%", "May 31", "Low"],
            ["SOL", "$142", "$144", "+1.4%", "May 31", "Low"],
            ["XRP", "$0.58", "$0.61", "+5.2%", "May 31", "Medium"]
          ]}
        />
      </TerminalPanel>
    </div>
  );
}

function MacroTab({ data, visuals }: { data: MarketLabSnapshot; visuals: MarketLabVisuals }) {
  const newsItems = data.news?.items.slice(0, 10) ?? [];
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel
          title="Macro Risk Score"
          eyebrow="Economic risk state"
          action={data.news ? <SourceStatusPill status={data.news.sourceStatus} /> : undefined}
        >
          <RadialGauge value={58} label="Medium" detail={data.news ? `Followin event pressure: ${data.news.eventPressure.replaceAll("_", " ")}.` : "Risk is elevated because CPI is approaching and yield headlines are active."} />
        </TerminalPanel>
        <TerminalPanel title="Economic Calendar Timeline" eyebrow="Next events">
          <Timeline
            items={[
              ["US CPI", "18h", "High importance"],
              ["Fed Speech", "2d", "Medium importance"],
              ["NFP", "5d", "High importance"],
              ["Treasury Auction", "6d", "Medium importance"]
            ]}
          />
        </TerminalPanel>
        <TerminalPanel title="Hot Macro Topics" eyebrow="Topic pressure">
          <DistributionHistogram buckets={visuals.macroTopics} />
        </TerminalPanel>
        <TerminalPanel title="Macro News Pulse" eyebrow="News volume + severity">
          <LinePanel series={visuals.macroPulse} tone="amber" height={180} />
        </TerminalPanel>
        <TerminalPanel title="Market Impact Classifier" eyebrow="Risk appetite">
          <div className="grid gap-3 sm:grid-cols-2">
            <TerminalMetric label="Classifier" value="Neutral" detail="No event shock active, but CPI window limits risk appetite." tone="amber" />
            <TerminalMetric label="Crypto Impact" value="Selective" detail="Strong names only; avoid broad chasing." tone="blue" />
          </div>
        </TerminalPanel>
        <TerminalPanel title="Followin Crypto / Macro Feed" eyebrow="Recommended news, events, economy, politics">
          {newsItems.length === 0 ? (
            <div className="rounded-[8px] border border-border bg-surface p-3 text-sm leading-6 text-muted">{data.news?.sourceStatus.message ?? "No Followin worker snapshot yet."}</div>
          ) : (
            <DataTable
              headers={["Severity", "Category", "Symbols", "Headline", "Topics"]}
              rows={newsItems.map((item) => [item.severity, item.category, item.symbols.join(", ") || "-", item.title, item.topics.join(", ") || "-"])}
            />
          )}
        </TerminalPanel>
        <TerminalPanel title="Crypto-Specific Macro Feed" eyebrow="Why it matters">
          <ClassificationList rows={data.macroTopics.map((item) => [item.topic, item.risk, `${item.articleCount1h} articles in 1H; monitor volatility response.`])} />
        </TerminalPanel>
      </div>
    </div>
  );
}

function XCatalystsTab({ visuals }: { visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Latest Official Posts" eyebrow="Official project X catalysts">
          <DataTable
            headers={["Symbol", "Project", "Handle", "Type", "Engagement", "Reaction"]}
            rows={[
              ["LINK", "Chainlink", "@chainlink", "Roadmap", "2.4z", "Confirmed"],
              ["ARB", "Arbitrum", "@arbitrum", "Upgrade", "1.8z", "Weak"],
              ["INJ", "Injective", "@injective", "Ecosystem", "2.1z", "Chase risk"],
              ["NEAR", "Near", "@nearprotocol", "AI", "2.7z", "Confirmed"]
            ]}
          />
        </TerminalPanel>
        <TerminalPanel title="X Activity Heatmap" eyebrow="Posts / engagement / sentiment / reaction">
          <Heatmap rows={visuals.xHeatmap} />
        </TerminalPanel>
        <TerminalPanel title="Catalyst Reaction Scatter" eyebrow="Engagement vs price reaction">
          <BubbleChart points={visuals.catalystBubbles} xLabel="Engagement score" yLabel="Price reaction" />
        </TerminalPanel>
        <TerminalPanel title="Catalyst Watchlist" eyebrow="Not fully priced in">
          <ClassificationList
            rows={[
              ["LINK", "Catalyst Watch", "Official roadmap post confirmed by price and OI."],
              ["NEAR", "Catalyst Watch", "AI narrative engagement is above normal without funding heat."],
              ["ARB", "Weak Reaction", "Upgrade post has engagement but market confirmation is weak."],
              ["INJ", "Sell-the-news Risk", "X attention increased after price extension."]
            ]}
          />
        </TerminalPanel>
      </div>

      <TerminalPanel title="Project Post Detail Feed" eyebrow="Post text, link, classification, market reaction">
        <DataTable
          headers={["Symbol", "Preview", "Time", "Engagement", "Classification", "Reaction", "Risk Note"]}
          rows={[
            ["LINK", "Roadmap implementation update", "12m", "High", "Roadmap", "Positive", "BTC near resistance"],
            ["ARB", "Sequencer roadmap post", "38m", "Medium", "Upgrade", "Weak", "Needs price confirmation"],
            ["INJ", "Ecosystem update", "1h", "High", "Ecosystem", "Late", "Do not chase"]
          ]}
        />
      </TerminalPanel>
    </div>
  );
}

function UnlocksTab({ data, visuals }: { data: MarketLabSnapshot; visuals: MarketLabVisuals }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Upcoming Unlock Timeline" eyebrow="Days left and USD value">
          <Timeline items={[["ARB", "7d", "$48M unlock"], ["APT", "12d", "$92M unlock"], ["OP", "18d", "$41M unlock"], ["SUI", "25d", "$67M unlock"]]} />
        </TerminalPanel>
        <TerminalPanel title="Unlock Risk Heatmap" eyebrow="Days / supply / USD / volume / severity">
          <CompactMatrix rows={visuals.unlockMatrix} columns={["Days", "Supply", "USD", "Volume", "Severity", "Penalty"]} />
        </TerminalPanel>
        <TerminalPanel title="Unlock Size Distribution" eyebrow="Risk buckets">
          <DistributionHistogram
            buckets={[
              { label: "<$10M", value: 18, tone: "green" },
              { label: "$10-50M", value: 9, tone: "amber" },
              { label: "$50-100M", value: 5, tone: "amber" },
              { label: "$100M+", value: 2, tone: "red" }
            ]}
          />
        </TerminalPanel>
        <TerminalPanel title="Unlock Impact Watchlist" eyebrow="Scanner penalty candidates">
          <ClassificationList
            rows={[
              ["ARB", "Medium Penalty", "Unlock within configured lookahead; wait for absorption."],
              ["APT", "High Penalty", "Large unlock relative to volume coverage."],
              ["OP", "Medium Penalty", "Risk rises if price is extended before unlock."],
              ["SUI", "Medium Penalty", "Monitor OI and funding into event."]
            ]}
          />
        </TerminalPanel>
      </div>

      <TerminalPanel title="Unlock Detail Table" eyebrow="Durable event risk">
        <DataTable
          headers={["Symbol", "Date", "Days Left", "Unlock Amount", "Unlock USD", "Supply", "Recipient", "Severity", "Scanner Penalty"]}
          rows={[
            ...data.tokenUnlocks.map((item) => [item.symbol, item.date, "7", "32.1M", formatUsd(item.amountUsd), "3.2%", "Investors", item.severity, "-10"]),
            ["APT", "2026-05-15", "12", "11.3M", "$92M", "4.6%", "Team", "HIGH", "-18"],
            ["OP", "2026-05-21", "18", "24.2M", "$41M", "2.1%", "Ecosystem", "MEDIUM", "-8"]
          ]}
        />
      </TerminalPanel>
    </div>
  );
}

function AnomaliesTab({ data, visuals, onTabChange }: { data: MarketLabSnapshot; visuals: MarketLabVisuals; onTabChange: (tab: MarketTab) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <TerminalPanel title="Anomaly Summary" eyebrow="Active abnormal market behavior">
          <div className="grid gap-3 sm:grid-cols-2">
            <TerminalMetric label="Active anomalies" value="48" tone="amber" />
            <TerminalMetric label="High severity" value="9" tone="red" />
            <TerminalMetric label="Top sector" value="AI" detail="Concentration in suspicious pumps" tone="amber" />
            <TerminalMetric label="Manipulation risk" value={data.manipulationRisk?.riskLevel ?? "Unknown"} tone={manipulationTone(data.manipulationRisk)} />
          </div>
        </TerminalPanel>
        <TerminalPanel title="Anomaly Scatter Matrix" eyebrow="Price change vs anomaly score">
          <BubbleChart
            points={[
              { label: "INJ", x: 0.78, y: 0.84, size: 0.5, tone: "red" },
              { label: "LINK", x: 0.64, y: 0.42, size: 0.35, tone: "green" },
              { label: "ARB", x: 0.52, y: 0.56, size: 0.35, tone: "amber" },
              { label: "MYX", x: 0.9, y: 0.91, size: 0.7, tone: "red" }
            ]}
            xLabel="Price change"
            yLabel="Anomaly score"
          />
        </TerminalPanel>
        <TerminalPanel title="Anomaly Heatmap" eyebrow="OI / funding / CVD / liquidation / macro / X / unlock">
          <CompactMatrix rows={visuals.anomalyMatrix} columns={["OI", "Funding", "CVD", "Liq", "Volume", "Macro", "X", "Unlock"]} />
        </TerminalPanel>
        <TerminalPanel title="Severity Timeline" eyebrow="Events over time">
          <BarPanel values={visuals.anomalyTimeline} positiveColor="#e9c46a" negativeColor="#ff6b5f" />
        </TerminalPanel>
      </div>

      {data.marketQuality ? <TradeabilityAnomalyLab data={data.marketQuality} /> : null}

      <TerminalPanel title="Anomaly Event Feed" eyebrow="Suggested investigation links">
        <AnomalyFeed events={visuals.anomalyEvents} onTabChange={onTabChange} />
      </TerminalPanel>
    </div>
  );
}

function TradeabilityAnomalyLab({ data }: { data: NonNullable<MarketLabSnapshot["marketQuality"]> }) {
  return (
    <TerminalPanel title="Tradeability / Contradiction Lab" eyebrow="Why hot names may still be no-trade">
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Top No-Trade Reasons</div>
          <div className="mt-3 flex flex-col gap-2">
            {data.topNoTradeReasons.map((item) => (
              <div key={item.type} className="flex items-center justify-between gap-3 rounded-[6px] border border-border bg-panel px-3 py-2">
                <span className="text-sm text-foreground">{item.label}</span>
                <div className="flex items-center gap-2">
                  <Badge tone={severityTone(item.severity)}>{item.severity}</Badge>
                  <span className="font-mono text-sm text-muted">{item.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Liquidity Trap Detector</div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <TerminalMetric label="Depth Collapse" value={String(data.liquidityTrapWatch.depthCollapseCount)} tone="red" />
            <TerminalMetric label="Ask Wall" value={String(data.liquidityTrapWatch.askWallCount)} tone="amber" />
            <TerminalMetric label="Spread Wide" value={String(data.liquidityTrapWatch.spreadWideningCount)} tone="amber" />
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{data.liquidityTrapWatch.warning}</p>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Scanner Quality Dashboard</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <TerminalMetric label="BUY WATCH MFE" value={`${data.scannerQuality.buyWatchAverageMfePct}%`} tone="green" />
            <TerminalMetric label="WAIT RETEST" value={`${data.scannerQuality.waitRetestSuccessRatePct}%`} tone="green" />
            <TerminalMetric label="AVOID Accuracy" value={`${data.scannerQuality.avoidWarningAccuracyPct}%`} tone="green" />
            <TerminalMetric label="Exit Risk MAE" value={`-${data.scannerQuality.exitRiskDrawdownAvoidedPct}%`} tone="red" />
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{data.scannerQuality.fundingHotWarningPerformance} {data.scannerQuality.cvdDivergenceWarningPerformance}</p>
        </div>
      </div>
    </TerminalPanel>
  );
}

function SegmentedControl({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className="flex min-w-0 overflow-x-auto rounded-[8px] border border-border bg-surface p-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={cn(
              "min-h-8 shrink-0 rounded-[6px] px-3 text-xs text-muted transition hover:bg-panel hover:text-foreground",
              option === value && "bg-panel-strong text-foreground"
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

function SelectControl({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[10px] uppercase text-muted">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 min-w-0 rounded-[8px] border border-border bg-surface px-3 text-sm text-foreground outline-none">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function SidebarBlock({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[8px] border border-border bg-panel p-3">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h2 className="text-xs font-semibold uppercase text-foreground">{title}</h2>
      </div>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

function SidebarLine({ label, value, tone = "neutral" }: { label: string; value: string; tone?: BadgeTone }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 rounded-[6px] border border-border bg-surface px-3 py-2">
      <span className="truncate text-xs text-muted">{label}</span>
      <Badge tone={tone} className="max-w-[150px] truncate">
        {value}
      </Badge>
    </div>
  );
}

function OpenTabButton({ tab, onTabChange }: { tab: MarketTab; onTabChange: (tab: MarketTab) => void }) {
  return (
    <Button className="h-8 px-2 text-xs" onClick={() => onTabChange(tab)}>
      Open {tab}
    </Button>
  );
}

function ScoreBreakdown({
  rows,
  footer
}: {
  rows: Array<[label: string, value: number, tone: "green" | "amber" | "red" | "blue"]>;
  footer: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      {rows.map(([label, value, tone]) => (
        <div key={label} className="grid grid-cols-[128px_1fr_48px] items-center gap-3">
          <span className="text-xs text-muted">{label}</span>
          <div className="h-2 rounded-full bg-surface">
            <div className={cn("h-2 rounded-full", scoreBarTone(tone))} style={{ width: `${Math.min(100, Math.abs(value) * 3)}%` }} />
          </div>
          <span className={cn("font-mono text-xs tabular-nums", value < 0 ? "text-red" : "text-foreground")}>{value > 0 ? `+${value}` : value}</span>
        </div>
      ))}
      <div className="rounded-[8px] border border-border bg-surface p-3 text-sm font-semibold uppercase text-amber">{footer}</div>
    </div>
  );
}

function ClassificationList({ rows }: { rows: Array<[string, string, string]> }) {
  return (
    <div className="flex flex-col gap-2">
      {rows.map(([label, state, detail]) => (
        <div key={`${label}-${state}`} className="rounded-[8px] border border-border bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm text-foreground">{label}</span>
            <Badge tone={stateTone(state)}>{state}</Badge>
          </div>
          <p className="mt-2 text-sm leading-5 text-muted">{detail}</p>
        </div>
      ))}
    </div>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
      <table className="min-w-[760px] w-full border-collapse text-left text-sm">
        <thead className="border-b border-border text-[10px] uppercase text-muted">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-3 py-2 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={`${row[0]}-${rowIndex}`} className="border-b border-border last:border-b-0">
              {row.map((cell, cellIndex) => (
                <td key={`${row[0]}-${headers[cellIndex]}`} className={cn("px-3 py-3 align-top text-muted", cellIndex === 0 && "font-mono text-foreground")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventList({ events }: { events: Array<{ time: string; symbol: string; side: string; amountUsd: number; severity: RiskSeverity; reaction: string }> }) {
  return (
    <div className="flex flex-col gap-2">
      {events.map((event) => (
        <div key={`${event.time}-${event.symbol}`} className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-surface p-3">
          <div>
            <div className="font-mono text-sm text-foreground">{event.symbol}</div>
            <div className="mt-1 text-xs text-muted">
              {event.time} | {event.side} liquidation | {formatUsd(event.amountUsd)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">{event.reaction}</span>
            <Badge tone={severityTone(event.severity)}>{event.severity}</Badge>
          </div>
        </div>
      ))}
    </div>
  );
}

function Timeline({ items }: { items: Array<[title: string, time: string, detail: string]> }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map(([title, time, detail], index) => (
        <div key={`${title}-${time}`} className="grid grid-cols-[32px_1fr] gap-3 rounded-[8px] border border-border bg-surface p-3">
          <div className="flex size-8 items-center justify-center rounded-[6px] border border-border bg-panel font-mono text-xs text-amber">{index + 1}</div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{title}</span>
              <Badge tone={index === 0 ? "amber" : "neutral"}>{time}</Badge>
            </div>
            <p className="mt-1 text-sm leading-5 text-muted">{detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function AnomalyFeed({ events, onTabChange }: { events: MarketLabVisuals["anomalyEvents"]; onTabChange: (tab: MarketTab) => void }) {
  return (
    <div className="flex flex-col gap-2">
      {events.map((event) => (
        <button
          key={`${event.time}-${event.scope}-${event.type}`}
          type="button"
          onClick={() => onTabChange(event.tab)}
          className="rounded-[8px] border border-border bg-surface p-3 text-left transition hover:border-border-strong hover:bg-panel-strong"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Badge tone={severityTone(event.severity)}>{event.severity}</Badge>
              <span className="font-mono text-sm text-foreground">{event.scope}</span>
              <span className="text-xs uppercase text-muted">{event.type}</span>
            </div>
            <span className="font-mono text-xs text-muted">{event.time}</span>
          </div>
          <p className="mt-2 text-sm leading-5 text-muted">{event.reason}</p>
          <div className="mt-2 text-xs text-blue">Suggested investigation: {event.tab}</div>
        </button>
      ))}
    </div>
  );
}

function buildMarketLabVisuals(data: MarketLabSnapshot): MarketLabVisuals {
  const manipulation = data.manipulationRisk;
  const pumpWatch = manipulation?.lowFloatPumpWatch ?? [];
  const oiRows = heatRows(
    data.derivativesLeaders.map((item) => item.symbol),
    ["15m", "1H", "4H", "24H", "OI/Vol", "State"],
    data.derivativesLeaders.map((item, index) => [44 + index * 8, 56 + index * 7, Math.round(item.oiChange4hPct * 5), 64 + index * 4, 58 + index * 5, item.fundingRatePct > 0.03 ? 88 : 54])
  );

  return {
    dominanceSeries: [52.4, 52.5, 52.7, 52.6, 52.9, 53.1, 53.0, 53.2, 53.4, 53.3, 53.5, 53.7],
    ethBtcSeries: [61, 60, 58, 57, 59, 58, 56, 55, 56, 54, 53, 52],
    altBasketSeries: [44, 46, 49, 52, 50, 53, 57, 55, 58, 61, 60, 62],
    regimeTimeline: [18, 24, 32, -14, 28, 36, 22, -18, 30, 26, 19, -12, 33, 29, 24, 16],
    emaBreadthSeries: [42, 45, 49, 52, 51, 48, 50, 54, 56, 52, 49, 47],
    advanceDeclineSeries: [38, 41, 47, 44, 52, 56, 51, 49, 45, 47, 43, 40],
    newHighLowValues: [21, -37, 24, -34, 29, -31, 22, -41, 26, -28, 31, -25],
    breadthHeatmap: heatRows(
      ["15m", "1H", "4H", "1D"],
      ["EMA20", "EMA50", "RS BTC", "Structure", "OI", "Volume"],
      [
        [56, 48, 51, 44, 61, 66],
        [52, 41, 49, 46, 58, 63],
        [47, 38, 44, 42, 55, 59],
        [42, 36, 39, 40, 49, 52]
      ]
    ),
    strengthDistribution: [
      { label: "Strong Bullish", value: 18, tone: "green" },
      { label: "Bullish", value: 44, tone: "green" },
      { label: "Neutral", value: 71, tone: "amber" },
      { label: "Weak", value: 62, tone: "red" },
      { label: "Strong Weak", value: 29, tone: "red" }
    ],
    breadthBySector: [
      { label: "AI", values: [68, 74, 71, 46, 54, 79] },
      { label: "Oracle", values: [62, 69, 64, 38, 42, 58] },
      { label: "L1", values: [56, 61, 58, 44, 47, 52] },
      { label: "L2", values: [49, 52, 57, 41, 63, 55] },
      { label: "Meme", values: [31, 36, 66, 72, 81, 62] }
    ],
    sectorTreemap: [
      { label: "AI", value: 28, detail: "+4.2%", tone: "green" },
      { label: "L1", value: 24, detail: "+3.1%", tone: "green" },
      { label: "Oracle", value: 17, detail: "+2.6%", tone: "green" },
      { label: "RWA", value: 14, detail: "+1.8%", tone: "amber" },
      { label: "DeFi", value: 12, detail: "+1.2%", tone: "amber" },
      { label: "Meme", value: 9, detail: "-1.8%", tone: "red" }
    ],
    sectorBubbles: [
      { label: "AI", x: 0.78, y: 0.72, size: 0.5, tone: "green" },
      { label: "Oracle", x: 0.7, y: 0.6, size: 0.38, tone: "green" },
      { label: "L1", x: 0.62, y: 0.58, size: 0.45, tone: "blue" },
      { label: "Meme", x: 0.34, y: 0.69, size: 0.32, tone: "red" },
      { label: "RWA", x: 0.58, y: 0.48, size: 0.3, tone: "amber" }
    ],
    sectorTimeline: [48, 51, 55, 59, 64, 62, 69, 72, 76, 73, 79, 84],
    sectorMatrix: [
      { label: "AI", values: [68, 74, 71, 46, 82, 63, 77] },
      { label: "L1", values: [56, 61, 58, 41, 78, 47, 52] },
      { label: "L2", values: [49, 52, 57, 38, 63, 55, 48] },
      { label: "DeFi", values: [44, 48, 62, 58, 57, 66, 39] },
      { label: "Meme", values: [31, 36, 66, 79, 54, 84, 62] }
    ],
    oiHeatmap: oiRows,
    fundingHeatmap: heatRows(
      data.derivativesLeaders.map((item) => item.symbol),
      ["Current", "Z-score", "Trend", "Crowding", "L/S", "Risk"],
      data.derivativesLeaders.map((item, index) => [item.fundingRatePct > 0.03 ? 86 : 44, 42 + index * 12, 48 + index * 10, item.fundingRatePct > 0.03 ? 91 : 38, 54 + index * 11, item.fundingRatePct > 0.03 ? 88 : 45])
    ),
    derivativesBubbles: [
      { label: "INJ", x: 0.82, y: 0.76, size: 0.42, tone: "red" },
      { label: "LINK", x: 0.68, y: 0.52, size: 0.36, tone: "green" },
      { label: "ARB", x: 0.54, y: 0.48, size: 0.3, tone: "amber" },
      { label: "MYX", x: 0.89, y: 0.86, size: 0.6, tone: "red" }
    ],
    derivativesRiskRows: [
      { symbol: "LINKUSDT", pattern: "Long Build-up", oi4h: 8.2, funding: "Neutral", cvd: "Confirming", risk: "BTC resistance", action: "Healthy Build" },
      { symbol: "INJUSDT", pattern: "Crowded Long", oi4h: 14.6, funding: "Hot", cvd: "Diverging", risk: "Distribution", action: "Avoid Chase" },
      { symbol: "ARBUSDT", pattern: "Squeeze Loading", oi4h: 5.3, funding: "Neutral", cvd: "Flat", risk: "Unlock", action: "Wait Breakout" }
    ],
    liquidationHeatmap: heatRows(
      ["BTC", "ETH", "LINK", "INJ"],
      ["-5%", "-3%", "-1%", "+1%", "+3%", "+5%"],
      [
        [38, 42, 58, 64, 74, 68],
        [34, 39, 52, 61, 66, 59],
        [28, 35, 44, 53, 71, 82],
        [72, 85, 76, 58, 44, 39]
      ]
    ),
    liquidationEvents: [
      { time: "12:02", symbol: "INJUSDT", side: "LONG", amountUsd: 3_800_000, severity: "HIGH", reaction: "Bid depth thin" },
      { time: "11:58", symbol: "LINKUSDT", side: "SHORT", amountUsd: 2_100_000, severity: "MEDIUM", reaction: "Retest zone nearby" },
      { time: "11:46", symbol: "MYXUSDT", side: "LONG", amountUsd: 5_400_000, severity: "HIGH", reaction: "Distribution risk" }
    ],
    orderbookMatrix: [
      { label: "LINKUSDT", values: [78, 82, 64, 71, 38, 34] },
      { label: "ARBUSDT", values: [81, 79, 72, 48, 31, 42] },
      { label: "INJUSDT", values: [63, 42, 38, 77, 58, 76] },
      { label: "MYXUSDT", values: [34, 22, 18, 84, 88, 91] }
    ],
    macroPulse: [34, 36, 41, 44, 49, 53, 58, 56, 62, 67, 63, 59],
    macroTopics: data.macroTopics.map((item) => ({ label: item.topic, value: item.articleCount1h, tone: item.risk === "HIGH" ? "red" : item.risk === "MEDIUM" ? "amber" : "green" })),
    xHeatmap: heatRows(
      ["LINK", "ARB", "INJ", "NEAR"],
      ["Posts", "Engage", "Sentiment", "Price", "OI", "Catalyst"],
      [
        [44, 72, 61, 58, 63, 70],
        [38, 56, 52, 41, 46, 49],
        [64, 76, 58, 82, 84, 68],
        [52, 79, 66, 61, 54, 74]
      ]
    ),
    catalystBubbles: [
      { label: "LINK", x: 0.72, y: 0.58, size: 0.38, tone: "green" },
      { label: "ARB", x: 0.56, y: 0.41, size: 0.28, tone: "amber" },
      { label: "INJ", x: 0.78, y: 0.83, size: 0.42, tone: "red" },
      { label: "NEAR", x: 0.82, y: 0.64, size: 0.36, tone: "green" }
    ],
    unlockMatrix: [
      { label: "ARB", values: [72, 64, 58, 44, 57, 49] },
      { label: "APT", values: [61, 76, 82, 68, 79, 74] },
      { label: "OP", values: [48, 55, 52, 58, 51, 44] },
      { label: "SUI", values: [39, 62, 67, 63, 58, 52] }
    ],
    anomalyMatrix: [
      { label: "INJ", values: [86, 91, 74, 82, 79, 43, 66, 34] },
      { label: "LINK", values: [58, 24, 38, 52, 61, 45, 70, 22] },
      { label: "ARB", values: [56, 31, 42, 48, 52, 38, 49, 64] },
      { label: "MYX", values: [92, 87, 81, 78, 84, 29, 73, 76] }
    ],
    anomalyTimeline: [12, 18, 22, 31, 28, 36, 44, 41, 52, 49, 57, 63],
    anomalyEvents: [
      { time: "12:04", scope: "INJUSDT", type: "FUNDING_HOT", severity: "HIGH", reason: "Funding and OI are rising while price is extended. Investigate derivatives and manipulation risk.", tab: "Derivatives" },
      { time: "12:01", scope: "MYXUSDT", type: "LOW_FLOAT_PUMP", severity: "HIGH", reason: "Low-float futures name with thin depth and squeeze risk.", tab: "Anomalies" },
      { time: "11:58", scope: "LINKUSDT", type: "OI_BUILD", severity: "MEDIUM", reason: "OI is building with neutral funding; still watch BTC resistance.", tab: "Derivatives" },
      { time: "11:44", scope: "ARB", type: "UNLOCK_RISK", severity: "MEDIUM", reason: "Unlock is inside the configured watch window and should penalize scanner score.", tab: "Unlocks" },
      { time: "11:36", scope: "CPI", type: "MACRO_NEWS_SPIKE", severity: "MEDIUM", reason: "CPI headlines are increasing before the event window.", tab: "Macro" }
    ]
  };
}

function heatRows(labels: string[], columns: string[], values: number[][]): HeatmapRow[] {
  return labels.map((label, rowIndex) => ({
    label,
    cells: columns.map((column, cellIndex) => ({ label: column, value: values[rowIndex]?.[cellIndex] ?? 0 }))
  }));
}

function tabFromQuery(query: string): MarketTab | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized.includes("btc") || normalized.includes("regime") || normalized.includes("dominance")) return "Regime";
  if (normalized.includes("breadth") || normalized.includes("ema")) return "Breadth";
  if (normalized.includes("sector") || normalized.includes("ai") || normalized.includes("rwa")) return "Sectors";
  if (normalized.includes("funding") || normalized.includes("oi") || normalized.includes("cvd")) return "Derivatives";
  if (normalized.includes("liq")) return "Liquidation";
  if (normalized.includes("book") || normalized.includes("depth") || normalized.includes("wall")) return "Orderbook";
  if (normalized.includes("etf") || normalized.includes("option")) return "ETF & Options";
  if (normalized.includes("macro") || normalized.includes("cpi") || normalized.includes("fed")) return "Macro";
  if (normalized.includes("x") || normalized.includes("catalyst")) return "X Catalysts";
  if (normalized.includes("unlock")) return "Unlocks";
  if (normalized.includes("risk") || normalized.includes("anomal") || normalized.includes("pump")) return "Anomalies";
  return "Overview";
}

function scoreBarTone(tone: "green" | "amber" | "red" | "blue") {
  if (tone === "green") return "bg-green";
  if (tone === "red") return "bg-red";
  if (tone === "blue") return "bg-blue";
  return "bg-amber";
}

function stateTone(value: string): BadgeTone {
  const normalized = value.toLowerCase();
  if (normalized.includes("avoid") || normalized.includes("risk") || normalized.includes("hot") || normalized.includes("weak")) return "red";
  if (normalized.includes("watch") || normalized.includes("medium") || normalized.includes("loading") || normalized.includes("neutral")) return "amber";
  if (normalized.includes("healthy") || normalized.includes("confirmed") || normalized.includes("leading") || normalized.includes("low")) return "green";
  return "blue";
}

function formatQualityLabel(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function sessionTone(value: NonNullable<MarketLabSnapshot["marketQuality"]>["sessionMode"]["risk"]): BadgeTone {
  if (value === "LOW" || value === "NORMAL") return "green";
  if (value === "ELEVATED") return "amber";
  return "red";
}

function manipulationTone(value?: MarketManipulationRisk): BadgeTone {
  if (!value) return "neutral";
  if (value.riskScore >= 75) return "red";
  if (value.riskScore >= 55) return "amber";
  return "green";
}
