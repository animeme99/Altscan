import type { DashboardSnapshot, ScannerRow } from "@altintel/core";
import { Badge, Button, cn, SourceStatusPill } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Filter, RefreshCw, Search, Settings } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import {
  BarPanel,
  BtcLightweightChart,
  BubbleChart,
  CompactMatrix,
  DistributionHistogram,
  Heatmap,
  LinePanel,
  MiniSparkline,
  MomentumStrip,
  RadialGauge,
  TerminalMetric,
  TerminalPanel,
  Treemap,
  type BubblePoint,
  type HeatmapRow,
  type TreemapItem
} from "../components/dashboard-visuals";
import { actionLabel, compactNumber, formatPct, formatUsd, timeAgo } from "../lib/format";
import { actionTone, permissionTone, scoreTone, severityTone } from "../lib/tone";

const timeframes = ["15m", "1H", "4H", "1D"];
const scopes = ["Binance Spot", "Futures", "Both"];
const universes = ["All Binance USDT", "Top 100", "Top 200", "Futures only", "Watchlist"];

export function DashboardPage() {
  const { data } = useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard });
  const [timeframe, setTimeframe] = useState("4H");
  const [scope, setScope] = useState("Both");
  const [universe, setUniverse] = useState("All Binance USDT");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const terminal = useMemo(() => buildTerminalData(data), [data]);

  if (!data) return null;

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim().toUpperCase();
    if (!query) return;
    const matchedCoin = data?.topOpportunities.find((row) => row.symbol.startsWith(query) || row.baseAsset === query);
    if (matchedCoin) {
      navigate(`/analysis/${matchedCoin.symbol}`);
      return;
    }
    if (query.includes("FUNDING") || query.includes("OI") || query.includes("CVD")) document.getElementById("derivatives-heat")?.scrollIntoView({ behavior: "smooth" });
    if (query.includes("MACRO") || query.includes("CPI") || query.includes("FED")) document.getElementById("macro-risk")?.scrollIntoView({ behavior: "smooth" });
    if (query.includes("AI") || query.includes("SECTOR")) document.getElementById("sector-rotation")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-4">
      <TopCommandBar
        timeframe={timeframe}
        scope={scope}
        universe={universe}
        search={search}
        updatedAt={data.generatedAt}
        onSearch={setSearch}
        onSubmit={handleSearch}
        onTimeframe={setTimeframe}
        onScope={setScope}
        onUniverse={setUniverse}
        data={data}
      />

      <MarketRegimeStrip data={data} abnormalityCount={terminal.abnormalities.length} />
      <ManipulationRiskStrip data={data} />
      <MarketPlaybookStrip data={data} />

      <div className="grid gap-4 xl:grid-cols-[1.12fr_1.42fr_0.88fr]">
        <BtcControlPanel data={data} />
        <AltPressurePanel data={data} terminal={terminal} />
        <AbnormalityCenter events={terminal.abnormalities} />
      </div>

      <AltcoinBreadthTerminal terminal={terminal} />

      <div className="grid gap-4 2xl:grid-cols-[1.13fr_1fr]">
        <SectorRotationTerminal terminal={terminal} />
        <HotCoinsTerminal rows={data.topOpportunities} terminal={terminal} />
      </div>

      <ManipulationIntelligenceTerminal data={data} />
      <TradeabilityIntelligenceTerminal data={data} />

      <DerivativesHeatTerminal rows={data.topOpportunities} terminal={terminal} />

      <div className="grid gap-4 2xl:grid-cols-2">
        <MacroRiskTerminal data={data} terminal={terminal} />
        <XCatalystPulse data={data} terminal={terminal} />
      </div>

      <OpportunitiesAvoidBoard rows={data.topOpportunities} />
    </div>
  );
}

function TopCommandBar({
  timeframe,
  scope,
  universe,
  search,
  updatedAt,
  data,
  onSearch,
  onSubmit,
  onTimeframe,
  onScope,
  onUniverse
}: {
  timeframe: string;
  scope: string;
  universe: string;
  search: string;
  updatedAt: string;
  data: DashboardSnapshot;
  onSearch: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onTimeframe: (value: string) => void;
  onScope: (value: string) => void;
  onUniverse: (value: string) => void;
}) {
  return (
    <header className="rounded-[8px] border border-border bg-background/96 p-3 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-[8px] border border-border-strong bg-panel-strong font-mono text-sm font-bold text-green">AI</div>
          <div>
            <div className="text-sm font-semibold uppercase text-foreground">AltIntel Terminal</div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2 xl:max-w-md">
          <Search className="size-4 shrink-0 text-muted" />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search symbol, sector, catalyst..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl values={timeframes} value={timeframe} onChange={onTimeframe} />
          <SelectControl icon={<Filter className="size-3.5" />} values={scopes} value={scope} onChange={onScope} />
          <SelectControl values={universes} value={universe} onChange={onUniverse} />
          <span className="rounded-[6px] border border-border bg-surface px-2.5 py-2 font-mono text-xs text-muted">
            {new Date(updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
          <Button className="size-9 px-0" title="Refresh status">
            <RefreshCw className="size-4" />
          </Button>
          <Button className="size-9 px-0" title="Data health" onClick={() => document.getElementById("data-status-strip")?.scrollIntoView({ behavior: "smooth" })}>
            <Settings className="size-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}

function MarketRegimeStrip({ data, abnormalityCount }: { data: DashboardSnapshot; abnormalityCount: number }) {
  const tone = data.marketRegime === "GREEN" ? "green" : data.marketRegime === "YELLOW" ? "amber" : "red";
  const condition = marketConditionCopy(data.marketRegime);
  const permission = altScanCopy(data.marketPermission);
  const macroTone = data.macroRisk === "LOW" ? "green" : data.macroRisk === "MEDIUM" ? "amber" : "red";
  return (
    <section className={cn("rounded-[10px] border p-4 shadow-panel lg:p-5", regimeStripClass(tone))}>
      <div className="grid gap-4 xl:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.6fr)] xl:items-stretch">
        <div className="flex min-h-44 flex-col justify-between rounded-[8px] border border-border bg-background/35 p-4">
          <div>
            <div className="text-xs uppercase text-muted">Market Condition</div>
            <div className={cn("mt-2 text-3xl font-semibold uppercase leading-tight lg:text-4xl", condition.textClass)}>
              {condition.title}
            </div>
            <p className="mt-3 max-w-xl text-base leading-7 text-foreground">{condition.summary}</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone={tone}>{condition.badge}</Badge>
            <Badge tone={permissionTone(data.marketPermission)}>{permission.badge}</Badge>
            <Badge tone={macroTone}>Macro {data.macroRisk}</Badge>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <DecisionTile
            label="Can scan altcoins?"
            value={permission.title}
            detail={permission.detail}
            tone={permission.tone}
          />
          <DecisionTile
            label="BTC"
            value={shortBtcState(data.btcContext.trend)}
            detail={btcPlainEnglish(data.btcContext.trend)}
            tone={data.marketRegime === "RED" ? "red" : "green"}
          />
          <DecisionTile
            label="BTC dominance"
            value="Rising"
            detail="BTC is taking attention from many altcoins."
            tone="amber"
          />
          <DecisionTile
            label="Alt breadth"
            value="Mixed"
            detail="Some coins are strong, but participation is not broad."
            tone="blue"
          />
          <DecisionTile
            label="News / macro"
            value={macroPlainEnglish(data.macroRisk)}
            detail={macroDetail(data.macroRisk)}
            tone={macroTone}
          />
          <DecisionTile
            label="What to do now"
            value={actionPlainEnglish(data.marketRegime, data.marketPermission)}
            detail={`${abnormalityCount} abnormal events active. Check risk before chasing.`}
            tone={tone}
          />
        </div>
      </div>
    </section>
  );
}

function DecisionTile({
  label,
  value,
  detail,
  tone
}: {
  label: string;
  value: string;
  detail: string;
  tone: "neutral" | "green" | "amber" | "red" | "blue";
}) {
  const toneClass = {
    neutral: "text-foreground",
    green: "text-green",
    amber: "text-amber",
    red: "text-red",
    blue: "text-blue"
  }[tone];

  return (
    <div className="min-h-32 rounded-[8px] border border-border bg-background/45 p-3">
      <div className="text-xs uppercase text-muted">{label}</div>
      <div className={cn("mt-2 text-xl font-semibold leading-snug", toneClass)}>{value}</div>
      <p className="mt-2 text-sm leading-6 text-muted">{detail}</p>
    </div>
  );
}

function ManipulationRiskStrip({ data }: { data: DashboardSnapshot }) {
  const risk = data.manipulationRisk;
  if (!risk) return null;
  const tone = manipulationTone(risk.riskLevel);
  return (
    <section className={cn("rounded-[8px] border p-4 shadow-panel", manipulationStripClass(tone))}>
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={tone}>Manipulation {risk.riskLevel}</Badge>
            <Badge tone="neutral">Score {risk.riskScore}</Badge>
            <Badge tone="red">Exit Risk {risk.exitLiquidityRiskCount}</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-foreground">{risk.mainWarning}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 xl:min-w-[760px]">
          <StripItem label="Low Float Pumps" value={String(risk.lowFloatPumpCount)} />
          <StripItem label="New Futures" value={String(risk.newFuturesListingCount)} />
          <StripItem label="OI + Thin Book" value={String(risk.oiSpikeThinBookCount)} />
          <StripItem label="Funding Hot" value={String(risk.fundingHotCount)} />
          <StripItem label="CVD Divergence" value={String(risk.cvdDivergenceCount)} />
          <StripItem label="X Hype" value={String(risk.xHypeSpikeCount)} />
          <StripItem label="Exit Risk" value={String(risk.exitLiquidityRiskCount)} />
        </div>
      </div>
    </section>
  );
}

function MarketPlaybookStrip({ data }: { data: DashboardSnapshot }) {
  const quality = data.marketQuality;
  if (!quality) return null;
  return (
    <section className="rounded-[8px] border border-blue/35 bg-blue/10 p-4 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">{quality.playbook.label}</Badge>
            <Badge tone="amber">Confidence {quality.playbook.confidence}%</Badge>
            <Badge tone={sessionTone(quality.sessionMode.risk)}>Session {formatQualityLabel(quality.sessionMode.label)}</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-foreground">{quality.playbook.scannerRule}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 xl:min-w-[760px]">
          <StripItem label="Contradictions" value={String(quality.contradictionCount)} />
          <StripItem label="Depth Collapse" value={String(quality.liquidityTrapWatch.depthCollapseCount)} />
          <StripItem label="Ask Walls" value={String(quality.liquidityTrapWatch.askWallCount)} />
          <StripItem label="Spread Widening" value={String(quality.liquidityTrapWatch.spreadWideningCount)} />
        </div>
      </div>
    </section>
  );
}

function BtcControlPanel({ data }: { data: DashboardSnapshot }) {
  return (
    <TerminalPanel title="BTC Control Panel" eyebrow="Direction layer" action={<Badge tone="green">Mild Bullish</Badge>}>
      <div className="flex flex-col gap-3">
        <BtcLightweightChart price={data.btcContext.price} />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
          <TerminalMetric label="BTCUSDT" value={formatUsd(data.btcContext.price, false)} detail="Live regime anchor" />
          <TerminalMetric label="24H" value="+1.8%" detail="Constructive" tone="green" />
          <TerminalMetric label="4H Trend" value="Bullish" detail="HH/HL structure" tone="green" />
          <TerminalMetric label="ATR" value="2.4%" detail="Normal expansion" tone="amber" />
          <TerminalMetric label="Support" value={formatUsd(data.btcContext.price * 0.982, false)} detail="Nearest zone" />
          <TerminalMetric label="Resistance" value={formatUsd(data.btcContext.price * 1.018, false)} detail="Supply band" tone="amber" />
        </div>
        <TrendMeter />
        <div className="flex flex-wrap gap-1.5">
          {["HH/HL", "Range high nearby", "Near resistance", "Volatility normal", "EMA20 above EMA50"].map((tag) => (
            <Badge key={tag} tone={tag.includes("resistance") ? "amber" : "neutral"}>{tag}</Badge>
          ))}
        </div>
      </div>
    </TerminalPanel>
  );
}

function AltPressurePanel({ data, terminal }: { data: DashboardSnapshot; terminal: TerminalData }) {
  return (
    <TerminalPanel title="BTC Dominance / Alt Pressure" eyebrow="Alt permission layer" action={<Badge tone="amber">BTC-DOMINANT</Badge>}>
      <div className="grid gap-3 lg:grid-cols-2">
        <ChartBlock title="BTC.D line chart" subtitle={`Dominance ${data.btcContext.dominancePct}%`}>
          <LinePanel series={terminal.dominanceSeries} tone="amber" />
        </ChartBlock>
        <ChartBlock title="ETH/BTC relative strength" subtitle={data.ethContext.ethBtcTrend}>
          <LinePanel series={terminal.ethBtcSeries} tone="blue" />
        </ChartBlock>
        <RadialGauge value={42} label="Alt Pressure Gauge" detail="BTC dominance is rising while ETH/BTC is neutral, so broad altcoin permission remains selective." />
        <ChartBlock title="BTC vs Alt Basket" subtitle="BTC outperforming">
          <LinePanel series={terminal.altBasketSeries} tone="red" />
        </ChartBlock>
      </div>
    </TerminalPanel>
  );
}

function AbnormalityCenter({ events }: { events: AbnormalityEvent[] }) {
  const high = events.filter((event) => event.severity === "HIGH").length;
  const medium = events.filter((event) => event.severity === "MEDIUM").length;
  const low = events.filter((event) => event.severity === "LOW").length;
  return (
    <TerminalPanel title="Abnormality Center" eyebrow="Now monitor" action={<Badge tone="red">High {high}</Badge>}>
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          <TerminalMetric label="High" value={String(high)} tone="red" />
          <TerminalMetric label="Medium" value={String(medium)} tone="amber" />
          <TerminalMetric label="Low" value={String(low)} tone="green" />
        </div>
        <div className="flex flex-col gap-2">
          {events.map((event) => (
            <Link key={`${event.symbol}-${event.type}-${event.time}`} to={event.href} className="rounded-[8px] border border-border bg-surface p-3 transition hover:border-border-strong">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={event.severity === "HIGH" ? "red" : event.severity === "MEDIUM" ? "amber" : "green"}>{event.type}</Badge>
                    <span className="font-mono text-xs text-foreground">{event.symbol}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-muted">{event.message}</p>
                </div>
                <span className="font-mono text-[10px] text-muted">{event.time}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </TerminalPanel>
  );
}

function AltcoinBreadthTerminal({ terminal }: { terminal: TerminalData }) {
  return (
    <TerminalPanel title="Altcoin Breadth Terminal" eyebrow="Breadth health" action={<Badge tone="amber">Mixed</Badge>}>
      <div className="grid gap-3 xl:grid-cols-4">
        <RadialGauge value={47} label="Breadth Gauge" detail="47% healthy. Advancers are not broad enough for full-scan permission." />
        <ChartBlock title="% Above EMA20 / EMA50" subtitle="EMA20 52% | EMA50 41%">
          <LinePanel series={terminal.emaBreadthSeries} tone="green" />
        </ChartBlock>
        <ChartBlock title="Advance / Decline" subtitle="162 advancing | 218 declining">
          <LinePanel series={terminal.advanceDeclineSeries} tone="blue" />
        </ChartBlock>
        <ChartBlock title="New High / Low" subtitle="Highs 21 | Lows 37">
          <BarPanel values={[21, -37, 26, -31, 33, -28, 18, -42]} />
        </ChartBlock>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_0.8fr]">
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Multi-timeframe breadth heatmap</div>
          <Heatmap rows={terminal.breadthHeatmap} />
        </div>
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Altcoin strength distribution</div>
          <DistributionHistogram buckets={terminal.strengthDistribution} />
        </div>
      </div>
    </TerminalPanel>
  );
}

function SectorRotationTerminal({ terminal }: { terminal: TerminalData }) {
  return (
    <TerminalPanel id="sector-rotation" title="Sector Rotation Terminal" eyebrow="Leadership layer" action={<Badge tone="green">AI leading</Badge>}>
      <div className="grid gap-3 xl:grid-cols-2">
        <ChartBlock title="Sector treemap" subtitle="Tile size = sector volume">
          <Treemap items={terminal.sectorTreemap} />
        </ChartBlock>
        <ChartBlock title="Sector bubble chart" subtitle="RS vs OI">
          <BubbleChart points={terminal.sectorBubbles} xLabel="Avg RS vs BTC" yLabel="Avg OI change" />
        </ChartBlock>
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Sector breadth heatmap</div>
          <CompactMatrix rows={terminal.sectorMatrix} columns={["Breadth", "RS", "OI", "Funding", "Taker", "Anomaly"]} />
        </div>
        <ChartBlock title="Sector rotation timeline" subtitle="Starting / leading / fading">
          <LinePanel series={terminal.sectorTimeline} tone="green" height={180} />
        </ChartBlock>
      </div>
    </TerminalPanel>
  );
}

function HotCoinsTerminal({ rows, terminal }: { rows: ScannerRow[]; terminal: TerminalData }) {
  const healthyRows = rows.filter((row) => !row.manipulation || row.manipulation.strengthType === "ORGANIC" || row.manipulation.exitLiquidityRiskScore < 50);
  const suspiciousRows = rows.filter((row) => row.manipulation && row.manipulation.exitLiquidityRiskScore >= 50);
  return (
    <TerminalPanel title="Hot Coins Terminal" eyebrow="Momentum layer" action={<Badge tone="green">{rows.length} active</Badge>}>
      <div className="grid gap-3 xl:grid-cols-2">
        <HotCoinGroup title="Hot Coins - Healthy" rows={healthyRows} terminal={terminal} tone="green" emptyText="No clean hot candidates in the current mock snapshot." />
        <HotCoinGroup title="Hot Coins - Suspicious" rows={suspiciousRows} terminal={terminal} tone="red" emptyText="No suspicious hot candidates detected." />
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <ChartBlock title="RS vs OI scatter" subtitle="Continuation candidates top-right">
          <BubbleChart points={terminal.hotCoinBubbles} xLabel="RS vs BTC" yLabel="OI change" />
        </ChartBlock>
        <div className="flex flex-col gap-3">
          <MomentumStrip labels={terminal.momentumStrip} />
          <div className="rounded-[8px] border border-border bg-surface p-3">
            <div className="text-xs uppercase text-muted">Emerging coins</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {["NEAR", "TIA", "PYTH", "SEI", "JTO"].map((symbol) => (
                <Badge key={symbol} tone="blue">{symbol}</Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
    </TerminalPanel>
  );
}

function HotCoinGroup({ title, rows, terminal, tone, emptyText }: { title: string; rows: ScannerRow[]; terminal: TerminalData; tone: "green" | "red"; emptyText: string }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs uppercase text-muted">{title}</div>
        <Badge tone={tone}>{rows.length}</Badge>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.length === 0 ? <p className="text-sm leading-6 text-muted">{emptyText}</p> : null}
        {rows.map((row) => (
          <Link key={row.symbol} to={`/analysis/${row.symbol}`} className="rounded-[8px] border border-border bg-panel p-3 transition hover:border-border-strong">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-lg font-semibold text-foreground">{row.symbol}</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone={actionTone(row.action)}>{actionLabel(row.action)}</Badge>
                  <Badge tone={scoreTone(row.score.finalScore)}>{row.score.finalScore}</Badge>
                  {row.manipulation ? <Badge tone={manipulationTone(row.manipulation.riskLevel)}>{row.manipulation.strengthType.replaceAll("_", " ")}</Badge> : null}
                </div>
              </div>
              <MiniSparkline values={terminal.sparklineBySymbol[row.symbol] ?? terminal.hotCoinSparkline} tone={tone === "green" ? "green" : "red"} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <InlineStat label="24H" value={formatPct(row.market.priceChange24hPct)} />
              <InlineStat label="RS BTC" value={formatPct(row.relativeStrength.rsBtc24hPct)} />
              <InlineStat label="OI 4H" value={formatPct(row.derivatives.openInterestChange4hPct)} />
              <InlineStat label="Exit Risk" value={String(row.manipulation?.exitLiquidityRiskScore ?? row.score.riskPenalty)} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone="neutral">{row.manipulation?.phase.replaceAll("_", " ") ?? "Organic"}</Badge>
              <Badge tone={row.manipulation && row.manipulation.floatRisk !== "LOW" ? "amber" : "green"}>{row.manipulation?.floatRisk ?? "LOW"} FLOAT</Badge>
              <Badge tone={row.riskFlags.length ? "amber" : "green"}>{row.riskFlags[0]?.type.replaceAll("_", " ") ?? "Clean"}</Badge>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ManipulationIntelligenceTerminal({ data }: { data: DashboardSnapshot }) {
  const risk = data.manipulationRisk;
  if (!risk) return null;
  return (
    <TerminalPanel title="Manipulation / Exit-Liquidity Risk Intelligence" eyebrow="Low-float leverage layer" action={<Badge tone={manipulationTone(risk.riskLevel)}>{risk.riskLevel}</Badge>}>
      <div className="grid gap-4 2xl:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Low-Float Pump Watch Heatmap</div>
          <CompactMatrix
            rows={risk.lowFloatPumpWatch.map((item) => ({
              label: item.symbol,
              values: [
                floatRiskValue(item.floatRisk),
                item.futuresAge === "NEW" ? 90 : item.futuresAge === "RECENT" ? 72 : item.futuresAge === "OLD" ? 36 : 18,
                item.oiState === "HOT" ? 88 : item.oiState === "BUILDING" ? 62 : 30,
                item.fundingState === "HOT" ? 86 : item.fundingState === "NEGATIVE" ? 55 : 32,
                item.depthState === "COLLAPSING" ? 92 : item.depthState === "THIN" ? 76 : 24,
                item.xHypeState === "HIGH" ? 84 : item.xHypeState === "MEDIUM" ? 58 : 28,
                item.score
              ]
            }))}
            columns={["Float", "Futures", "OI", "Funding", "Depth", "X Hype", "Exit"]}
          />
        </div>

        <div className="grid gap-3">
          <div>
            <div className="mb-2 text-xs uppercase text-muted">Market Abnormality Radar</div>
            <RadarChart values={risk.abnormalityRadar} />
          </div>
          <div>
            <div className="mb-2 text-xs uppercase text-muted">Pump Phase Distribution</div>
            <DistributionHistogram
              buckets={risk.pumpPhaseDistribution.map((item) => ({
                label: item.phase.replaceAll("_", " "),
                value: item.count,
                tone: item.phase === "DISTRIBUTION_RISK" || item.phase === "SQUEEZE_RISK" ? "red" : item.phase === "PUMP_EXPANSION" || item.phase === "OI_BUILD" ? "amber" : "green"
              }))}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Binance Listing Pipeline Watch</div>
          <div className="mt-3 flex flex-col gap-2">
            {risk.listingPipeline.map((item) => (
              <div key={`${item.symbol}-${item.stage}`} className="rounded-[8px] border border-border bg-panel p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-sm font-semibold text-foreground">{item.symbol}</div>
                  <Badge tone={item.oiTrend === "HOT" ? "red" : item.oiTrend === "RISING" ? "amber" : "neutral"}>{item.stageLabel}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={item.floatRisk === "EXTREME" || item.floatRisk === "HIGH" ? "red" : item.floatRisk === "MEDIUM" ? "amber" : "green"}>{item.floatRisk} FLOAT</Badge>
                  <Badge tone="neutral">{item.daysInStage ?? 0}d in stage</Badge>
                  <Badge tone={item.oiTrend === "HOT" ? "red" : item.oiTrend === "RISING" ? "amber" : "neutral"}>OI {item.oiTrend}</Badge>
                </div>
                <p className="mt-2 text-sm leading-5 text-muted">{item.note}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Product Rule</div>
          <p className="mt-3 text-sm leading-6 text-muted">
            Hot coins are now split into healthy strength and suspicious strength. Low-float, new futures access, OI acceleration, thin orderbook depth, funding heat, CVD divergence, and late X hype raise exit-liquidity risk instead of improving opportunity score.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <TerminalMetric label="Healthy Strength" value="Organic" detail="RS + liquidity + neutral funding" tone="green" />
            <TerminalMetric label="Suspicious Strength" value="Leverage-led" detail="Low float + OI + thin book" tone="red" />
          </div>
        </div>
      </div>
    </TerminalPanel>
  );
}

function TradeabilityIntelligenceTerminal({ data }: { data: DashboardSnapshot }) {
  const quality = data.marketQuality;
  const rows = data.topOpportunities.filter((row) => row.tradeability);
  if (!quality || rows.length === 0) return null;

  return (
    <TerminalPanel title="Tradeability / No-Trade Intelligence" eyebrow="Opportunity vs entry quality" action={<Badge tone="amber">Human workflow guard</Badge>}>
      <div className="grid gap-4 2xl:grid-cols-[1.08fr_0.92fr]">
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs uppercase text-muted">Current Market Playbook</div>
              <div className="mt-1 text-sm font-semibold uppercase text-foreground">{quality.playbook.label}</div>
            </div>
            <Badge tone="blue">Confidence {quality.playbook.confidence}%</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{quality.playbook.scannerRule}</p>
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            <TerminalMetric label="Step 1: Market" value="YELLOW" detail="Selective watch only" tone="amber" />
            <TerminalMetric label="Step 2: Candidate" value="Mixed" detail="Strong names need danger split" tone="blue" />
            <TerminalMetric label="Step 3: Entry" value="Late" detail="Tradeability gates action" tone="red" />
          </div>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Top No-Trade Reasons Today</div>
          <div className="mt-3 flex flex-col gap-2">
            {quality.topNoTradeReasons.map((item, index) => (
              <div key={item.type} className="flex items-center justify-between gap-3 rounded-[6px] border border-border bg-panel px-3 py-2">
                <span className="text-sm text-foreground">
                  {index + 1}. {item.label}
                </span>
                <div className="flex items-center gap-2">
                  <Badge tone={severityTone(item.severity)}>{item.severity}</Badge>
                  <span className="font-mono text-sm text-muted">{item.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Contradiction Detector</div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="font-mono text-3xl font-semibold text-foreground">{quality.contradictionCount}</span>
            <Badge tone={quality.contradictionCount >= 10 ? "red" : "amber"}>Active contradictions</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">Price, OI, CVD, funding, catalyst timing, and sector breadth are checked for conflicting signals before a hot coin is promoted.</p>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Liquidity Trap Watch</div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <TerminalMetric label="Depth Collapse" value={String(quality.liquidityTrapWatch.depthCollapseCount)} tone="red" />
            <TerminalMetric label="Ask Walls" value={String(quality.liquidityTrapWatch.askWallCount)} tone="amber" />
            <TerminalMetric label="Spread Wide" value={String(quality.liquidityTrapWatch.spreadWideningCount)} tone="amber" />
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{quality.liquidityTrapWatch.warning}</p>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Session Mode</div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="blue">{formatQualityLabel(quality.sessionMode.label)}</Badge>
            <Badge tone={sessionTone(quality.sessionMode.risk)}>{quality.sessionMode.risk}</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">{quality.sessionMode.reason}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Opportunity / Tradeability / Danger Matrix</div>
          <CompactMatrix
            rows={rows.map((row) => ({
              label: row.baseAsset,
              values: [
                row.tradeability?.opportunityScore ?? row.score.finalScore,
                row.tradeability?.tradeabilityScore ?? row.score.liquidity,
                entryQualityScore(row.tradeability?.entryQuality),
                row.tradeability?.contradictionScore ?? 0,
                pumpQualityScore(row.tradeability?.pumpQuality),
                riskSeverityScore(row.tradeability?.liquidityTrapRisk ?? "LOW")
              ]
            }))}
            columns={["Opportunity", "Tradeable", "Entry", "Contrad", "Pump", "Liquidity"]}
          />
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Explainable Downgrade Feed</div>
          <div className="mt-3 flex flex-col gap-2">
            {rows.map((row) => {
              const tradeability = row.tradeability;
              if (!tradeability) return null;
              return (
                <Link key={row.symbol} to={`/analysis/${row.symbol}`} className="rounded-[8px] border border-border bg-panel p-3 transition hover:border-border-strong">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-foreground">{row.symbol}</span>
                    <Badge tone={tradeabilityTone(tradeability.tradeabilityScore)}>Tradeability {tradeability.tradeabilityScore}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={entryQualityTone(tradeability.entryQuality)}>{formatQualityLabel(tradeability.entryQuality)}</Badge>
                    <Badge tone={contradictionTone(tradeability.contradictionLevel)}>Contradiction {tradeability.contradictionLevel}</Badge>
                    <Badge tone={pumpQualityTone(tradeability.pumpQuality)}>{formatQualityLabel(tradeability.pumpQuality)}</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-5 text-muted">{tradeability.downgradeReasons[0] ?? tradeability.entryQualityReason}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </TerminalPanel>
  );
}

function DerivativesHeatTerminal({ rows, terminal }: { rows: ScannerRow[]; terminal: TerminalData }) {
  return (
    <TerminalPanel id="derivatives-heat" title="Derivatives Heat Terminal" eyebrow="Leverage stress" action={<Badge tone="amber">Selective</Badge>}>
      <div className="grid gap-3 xl:grid-cols-4">
        <ChartBlock title="OI heatmap" subtitle="Symbols / sectors">
          <Heatmap rows={terminal.oiHeatmap} />
        </ChartBlock>
        <ChartBlock title="Funding heatmap" subtitle="Crowding state">
          <Heatmap rows={terminal.fundingHeatmap} />
        </ChartBlock>
        <ChartBlock title="Taker pressure" subtitle="Aggressive buyers/sellers">
          <BarPanel values={[18, 24, -12, 31, 16, -8, 28, 9]} positiveColor="#8ab4f8" />
        </ChartBlock>
        <ChartBlock title="CVD divergence" subtitle="Price vs CVD">
          <BubbleChart points={terminal.cvdBubbles} xLabel="Price impulse" yLabel="CVD confirm" />
        </ChartBlock>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-[0.7fr_0.7fr_1.6fr]">
        <SignalList title="Squeeze Watch" rows={rows.map((row) => ({ symbol: row.symbol, label: row.derivatives.liquidationBias.replaceAll("_", " "), tone: row.derivatives.liquidationBias === "LONG_SQUEEZE_RISK" ? "red" : "amber" }))} />
        <SignalList title="Liquidation Pressure" rows={rows.map((row) => ({ symbol: row.symbol, label: `${formatPct(row.derivatives.openInterestChange4hPct)} OI`, tone: row.derivatives.openInterestChange4hPct > 10 ? "red" : "amber" }))} />
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Derivatives abnormality matrix</div>
          <CompactMatrix rows={terminal.derivativesMatrix} columns={["OI Spike", "Funding", "L/S", "Taker", "CVD", "Liq", "Volume"]} />
        </div>
      </div>
    </TerminalPanel>
  );
}

function MacroRiskTerminal({ data, terminal }: { data: DashboardSnapshot; terminal: TerminalData }) {
  const newsItems = data.news?.items.slice(0, 6) ?? [];
  const topicValues = data.news?.topicSummary.length ? data.news.topicSummary.map((topic) => topic.articleCount1h * 10) : [35, 62, 22, 19, 28, 43, 16];
  return (
    <TerminalPanel
      id="macro-risk"
      title="Macro / Economic Risk Terminal"
      eyebrow="External risk"
      action={
        <div className="flex items-center gap-2">
          {data.news ? <SourceStatusPill status={data.news.sourceStatus} /> : null}
          <Badge tone={data.macroRisk === "HIGH" ? "red" : "amber"}>{data.macroRisk}</Badge>
        </div>
      }
    >
      <div className="grid gap-3 xl:grid-cols-2">
        <div className="rounded-[8px] border border-border bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs uppercase text-muted">Macro Risk Score</div>
              <div className="mt-1 text-2xl font-semibold text-amber">{data.macroRisk}</div>
            </div>
            <AlertTriangle className="size-8 text-amber" />
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">
            {data.news ? `Followin event pressure: ${data.news.eventPressure.replaceAll("_", " ")}. ${data.news.sourceStatus.message}` : "Event risk is building. CPI and FOMC speakers remain the primary volatility inputs."}
          </p>
        </div>
        <SignalList title="Economic Calendar" rows={data.upcomingEvents.map((event) => ({ symbol: event.name, label: new Date(event.scheduledAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }), tone: event.importance === "HIGH" ? "red" : "amber" }))} />
        <ChartBlock title="Hot macro topics" subtitle={data.news?.topicSummary.map((topic) => topic.topic).join(", ") || "Fed, CPI, oil, regulation"}>
          <BarPanel values={topicValues} positiveColor="#e9c46a" />
        </ChartBlock>
        <ChartBlock title="Macro news pulse" subtitle="Volume + severity">
          <LinePanel series={terminal.macroPulse} tone="amber" />
        </ChartBlock>
      </div>
      <div className="mt-3 rounded-[8px] border border-border bg-surface p-3">
        <div className="text-xs uppercase text-muted">Followin macro / crypto news feed</div>
        <div className="mt-3 flex flex-col gap-2">
          {newsItems.length === 0 ? <div className="rounded-[6px] border border-border bg-panel px-3 py-2 text-sm text-muted">{data.news?.sourceStatus.message ?? "No live news snapshot yet."}</div> : null}
          {newsItems.map((item) => (
            <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="rounded-[6px] border border-border bg-panel px-3 py-2 text-sm text-muted transition hover:border-border-strong">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={severityTone(item.severity)}>{item.severity}</Badge>
                <Badge tone="blue">{item.category}</Badge>
                {item.symbols.slice(0, 3).map((symbol) => <Badge key={`${item.id}-${symbol}`} tone="neutral">{symbol}</Badge>)}
              </div>
              <div className="mt-2 text-foreground">{item.title}</div>
            </a>
          ))}
        </div>
      </div>
    </TerminalPanel>
  );
}

function XCatalystPulse({ data, terminal }: { data: DashboardSnapshot; terminal: TerminalData }) {
  return (
    <TerminalPanel title="X Catalyst Pulse" eyebrow="Project catalyst monitor" action={<Badge tone="blue">{data.latestCatalysts.length} posts</Badge>}>
      <div className="grid gap-3 xl:grid-cols-2">
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-xs uppercase text-muted">Latest official project posts</div>
          <div className="mt-3 flex flex-col gap-2">
            {data.latestCatalysts.map((post) => (
              <Link key={`${post.symbol}-${post.type}`} to={`/analysis/${post.symbol}USDT`} className="rounded-[6px] border border-border bg-panel p-3 transition hover:border-border-strong">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{post.symbol}</Badge>
                  <span className="text-[10px] text-muted">{timeAgo(post.detectedAt)}</span>
                </div>
                <div className="mt-2 text-sm text-foreground">{post.title}</div>
                <div className="mt-1 text-xs text-muted">{post.type}</div>
              </Link>
            ))}
          </div>
        </div>
        <ChartBlock title="X activity heatmap" subtitle="Post freq | engagement | reaction">
          <Heatmap rows={terminal.xHeatmap} />
        </ChartBlock>
        <ChartBlock title="Catalyst reaction scatter" subtitle="Engagement vs price reaction">
          <BubbleChart points={terminal.catalystBubbles} xLabel="Engagement score" yLabel="Price reaction" />
        </ChartBlock>
        <SignalList title="Catalyst Watchlist" rows={["LINK Roadmap", "ARB Upgrade", "INJ Ecosystem"].map((item) => ({ symbol: item.split(" ")[0], label: item, tone: "blue" }))} />
      </div>
    </TerminalPanel>
  );
}

function OpportunitiesAvoidBoard({ rows }: { rows: ScannerRow[] }) {
  const opportunities = rows.filter((row) => !row.action.startsWith("AVOID"));
  const avoid = [...rows].sort((a, b) => b.riskFlags.reduce((sum, flag) => sum + flag.penalty, 0) - a.riskFlags.reduce((sum, flag) => sum + flag.penalty, 0));
  return (
    <TerminalPanel title="Opportunities vs Avoid Board" eyebrow="Decision-ready board">
      <div className="grid gap-4 xl:grid-cols-2">
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Top opportunities</div>
          <div className="flex flex-col gap-2">
            {opportunities.map((row) => (
              <BoardRow key={row.symbol} row={row} mode="opportunity" />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs uppercase text-muted">Avoid / high risk</div>
          <div className="flex flex-col gap-2">
            {avoid.map((row) => (
              <BoardRow key={row.symbol} row={row} mode="avoid" />
            ))}
          </div>
        </div>
      </div>
    </TerminalPanel>
  );
}

function BoardRow({ row, mode }: { row: ScannerRow; mode: "opportunity" | "avoid" }) {
  return (
    <Link to={`/analysis/${row.symbol}`} className="grid gap-3 rounded-[8px] border border-border bg-surface p-3 transition hover:border-border-strong md:grid-cols-[120px_72px_1fr] md:items-center">
      <div>
        <div className="font-mono text-sm font-semibold text-foreground">{row.symbol}</div>
        <div className="text-xs text-muted">{row.sector}</div>
      </div>
      <Badge tone={mode === "opportunity" ? scoreTone(row.score.finalScore) : severityTone(row.riskFlags[0]?.severity ?? "LOW")}>{mode === "opportunity" ? row.score.finalScore : row.riskFlags[0]?.severity ?? "LOW"}</Badge>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={actionTone(row.action)}>{actionLabel(row.action)}</Badge>
          {row.riskFlags[0] ? <Badge tone={severityTone(row.riskFlags[0].severity)}>{row.riskFlags[0].type.replaceAll("_", " ")}</Badge> : null}
        </div>
        <p className="mt-2 text-sm leading-5 text-muted">{mode === "opportunity" ? row.explanation.positiveReasons[0] : row.riskFlags[0]?.reason}</p>
      </div>
    </Link>
  );
}

function ChartBlock({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div>
        <div className="text-xs uppercase text-muted">{title}</div>
        {subtitle ? <div className="text-[11px] text-muted">{subtitle}</div> : null}
      </div>
      {children}
    </div>
  );
}

function SignalList({ title, rows }: { title: string; rows: Array<{ symbol: string; label: string; tone: "green" | "amber" | "red" | "blue" }> }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="text-xs uppercase text-muted">{title}</div>
      <div className="mt-3 flex flex-col gap-2">
        {rows.map((row) => (
          <div key={`${title}-${row.symbol}-${row.label}`} className="flex items-center justify-between gap-2 rounded-[6px] border border-border bg-panel px-3 py-2">
            <span className="font-mono text-xs text-foreground">{row.symbol}</span>
            <Badge tone={row.tone}>{row.label}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

function RadarChart({ values }: { values: NonNullable<DashboardSnapshot["manipulationRisk"]>["abnormalityRadar"] }) {
  const entries = Object.entries(values as Record<string, number>).map(([key, value]) => ({
    label: key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()),
    value
  }));
  const center = 110;
  const radius = 82;
  const points = entries.map((entry, index) => {
    const angle = -Math.PI / 2 + (index / entries.length) * Math.PI * 2;
    const distance = radius * (entry.value / 100);
    return {
      x: center + Math.cos(angle) * distance,
      y: center + Math.sin(angle) * distance,
      labelX: center + Math.cos(angle) * (radius + 24),
      labelY: center + Math.sin(angle) * (radius + 24),
      ...entry
    };
  });
  const polygon = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 220 220" className="h-64 w-full rounded-[8px] border border-border bg-surface">
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <circle key={ring} cx={center} cy={center} r={radius * ring} fill="none" stroke="rgba(243,240,232,0.08)" />
      ))}
      {points.map((point) => (
        <g key={point.label}>
          <path d={`M ${center} ${center} L ${point.labelX} ${point.labelY}`} stroke="rgba(243,240,232,0.08)" />
          <text x={point.labelX} y={point.labelY} textAnchor={point.labelX > center ? "start" : point.labelX < center ? "end" : "middle"} fill="#a29d91" fontSize="8">
            {point.label}
          </text>
        </g>
      ))}
      <polygon points={polygon} fill="rgba(255,107,95,0.18)" stroke="#ff6b5f" strokeWidth="2" />
      {points.map((point) => (
        <circle key={`${point.label}-dot`} cx={point.x} cy={point.y} r="3" fill="#e9c46a" />
      ))}
    </svg>
  );
}

function InlineStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-border bg-panel px-2 py-1.5">
      <span className="text-muted">{label}</span>
      <span className="ml-2 font-mono text-foreground">{value}</span>
    </div>
  );
}

function SegmentedControl({ values, value, onChange }: { values: string[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex rounded-[8px] border border-border bg-surface p-1">
      {values.map((item) => (
        <button key={item} onClick={() => onChange(item)} className={cn("min-h-8 rounded-[6px] px-2 text-xs text-muted", item === value && "bg-panel-strong text-foreground")}>
          {item}
        </button>
      ))}
    </div>
  );
}

function SelectControl({ values, value, onChange, icon }: { values: string[]; value: string; onChange: (value: string) => void; icon?: ReactNode }) {
  return (
    <label className="flex min-h-10 items-center gap-2 rounded-[8px] border border-border bg-surface px-2 text-xs text-muted">
      {icon}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="bg-transparent text-foreground outline-none">
        {values.map((item) => (
          <option key={item} value={item} className="bg-background text-foreground">
            {item}
          </option>
        ))}
      </select>
    </label>
  );
}

function StripItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-border bg-background/45 px-2 py-2">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className="mt-1 truncate text-xs text-foreground">{value}</div>
    </div>
  );
}

function TrendMeter() {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase text-muted">
        <span>Bearish</span>
        <span>Weakening</span>
        <span>Neutral</span>
        <span>Bullish</span>
        <span>Extended</span>
      </div>
      <div className="relative h-2 rounded-full bg-gradient-to-r from-red/70 via-amber/60 to-green/70">
        <div className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-foreground" style={{ left: "72%" }} />
      </div>
    </div>
  );
}

function buildTerminalData(data?: DashboardSnapshot): TerminalData {
  const rows = data?.topOpportunities ?? [];
  const rowOr = (index: number) => rows[index] ?? rows[0];
  const abnormalities: AbnormalityEvent[] = rows.flatMap((row, index) => [
    {
      time: `${String(12 - index).padStart(2, "0")}:0${index}`,
      symbol: row.symbol,
      type: row.derivatives.openInterestChange4hPct > 10 ? "OI_SPIKE" : "VOLUME_SPIKE",
      severity: row.derivatives.openInterestChange4hPct > 10 ? "HIGH" : "MEDIUM",
      message: `${row.symbol} OI ${formatPct(row.derivatives.openInterestChange4hPct)} while action remains ${actionLabel(row.action)}.`,
      href: `/analysis/${row.symbol}`
    },
    ...row.riskFlags.slice(0, 1).map((risk) => ({
      time: `${String(11 - index).padStart(2, "0")}:5${index}`,
      symbol: row.symbol,
      type: risk.type,
      severity: risk.severity === "CRITICAL" ? "HIGH" : risk.severity,
      message: risk.reason,
      href: `/analysis/${row.symbol}`
    }))
  ]);

  const sectorTreemap: TreemapItem[] = [
    { label: "AI", value: 26, detail: "+4.2%", tone: "green" },
    { label: "Oracle", value: 20, detail: "+3.1%", tone: "green" },
    { label: "L2", value: 18, detail: "+2.6%", tone: "amber" },
    { label: "DeFi", value: 14, detail: "+1.9%", tone: "amber" },
    { label: "Meme", value: 10, detail: "-1.8%", tone: "red" },
    { label: "Gaming", value: 8, detail: "-0.9%", tone: "red" }
  ];

  return {
    abnormalities,
    dominanceSeries: [52.1, 52.4, 52.2, 52.8, 53.1, 53.2, 53.6, 53.4, 53.8, 54.1, 54.0, 54.3],
    ethBtcSeries: [100, 101, 100.4, 99.8, 100.2, 100.1, 99.9, 100.4, 100.2, 99.7, 100.0, 100.1],
    altBasketSeries: [100, 99.8, 99.1, 98.7, 98.9, 98.3, 97.9, 98.2, 97.6, 97.3, 97.1, 96.8],
    emaBreadthSeries: [48, 51, 54, 52, 49, 51, 52, 50, 47, 49, 52, 41],
    advanceDeclineSeries: [118, 132, 146, 139, 158, 151, 162, 148, 141, 155, 162, 144],
    breadthHeatmap: heatmapRows(["15m", "1H", "4H", "1D"], ["EMA20", "EMA50", "RS BTC", "Struct", "OI", "Volume"], [
      [48, 39, 52, 44, 61, 58],
      [55, 43, 57, 48, 64, 62],
      [52, 41, 47, 45, 59, 54],
      [46, 37, 42, 39, 51, 49]
    ]),
    strengthDistribution: [
      { label: "Strong", value: 18, tone: "green" },
      { label: "Bullish", value: 36, tone: "green" },
      { label: "Neutral", value: 58, tone: "amber" },
      { label: "Weak", value: 42, tone: "red" },
      { label: "Very Weak", value: 24, tone: "red" }
    ],
    sectorTreemap,
    sectorBubbles: [
      { label: "AI", x: 0.82, y: 0.78, size: 0.75, tone: "green" },
      { label: "Oracle", x: 0.76, y: 0.66, size: 0.58, tone: "green" },
      { label: "L2", x: 0.58, y: 0.54, size: 0.5, tone: "amber" },
      { label: "Meme", x: 0.26, y: 0.42, size: 0.44, tone: "red" },
      { label: "DeFi", x: 0.62, y: 0.38, size: 0.38, tone: "blue" }
    ],
    sectorMatrix: [
      { label: "AI", values: [78, 84, 73, 48, 69, 62] },
      { label: "Oracle", values: [69, 79, 65, 42, 63, 55] },
      { label: "L2", values: [53, 58, 61, 51, 54, 49] },
      { label: "Meme", values: [34, 42, 58, 76, 43, 70] }
    ],
    sectorTimeline: [42, 47, 51, 55, 63, 68, 72, 69, 75, 78, 81, 84],
    hotCoinSparkline: [8, 10, 9, 13, 14, 18, 17, 22],
    sparklineBySymbol: Object.fromEntries(rows.map((row, index) => [row.symbol, [8, 10 + index, 9, 13 + index, 14, 18 + index, 17, 22 + index * 2]])),
    hotCoinBubbles: rows.map((row, index) => ({
      label: row.baseAsset,
      x: Math.min(0.94, 0.35 + row.relativeStrength.rsBtc24hPct / 12),
      y: Math.min(0.92, 0.22 + row.derivatives.openInterestChange4hPct / 24),
      size: Math.min(0.8, row.market.quoteVolume24h / 650_000_000),
      tone: row.derivatives.fundingState === "HOT_POSITIVE" ? "red" : index === 0 ? "green" : "amber"
    })),
    momentumStrip: [
      { label: "1H strength", value: 66 },
      { label: "4H strength", value: 74 },
      { label: "24H strength", value: 69 },
      { label: "RS rank", value: 82 },
      { label: "Volume", value: 77 }
    ],
    oiHeatmap: heatmapRows(rows.map((row) => row.baseAsset), ["15m", "1H", "4H", "24H", "OI/Vol", "State"], rows.map((row) => [42, 51, Math.round(row.derivatives.openInterestChange4hPct * 4), Math.round(row.derivatives.openInterestChange24hPct * 2), 58, row.derivatives.fundingState === "HOT_POSITIVE" ? 78 : 54])),
    fundingHeatmap: heatmapRows(rows.map((row) => row.baseAsset), ["Now", "Z", "Trend", "Crowd", "Reset", "Risk"], rows.map((row) => [Math.round(row.derivatives.fundingRatePct * 1000), row.derivatives.fundingState === "HOT_POSITIVE" ? 83 : 36, 52, Math.round(row.derivatives.globalLongShortRatio * 34), 44, row.derivatives.fundingState === "HOT_POSITIVE" ? 88 : 42])),
    cvdBubbles: rows.map((row) => ({
      label: row.baseAsset,
      x: Math.min(0.9, 0.4 + row.market.priceChange24hPct / 18),
      y: Math.min(0.9, 0.35 + row.derivatives.cvdSlope / 1.2),
      size: 0.35 + row.derivatives.takerBuySellRatio / 4,
      tone: row.derivatives.cvdSlope > 0.5 ? "green" : "amber"
    })),
    derivativesMatrix: rows.map((row) => ({
      label: row.baseAsset,
      values: [
        Math.round(row.derivatives.openInterestChange4hPct * 4),
        row.derivatives.fundingState === "HOT_POSITIVE" ? 87 : 36,
        Math.round(row.derivatives.globalLongShortRatio * 32),
        Math.round(row.derivatives.takerBuySellRatio * 43),
        Math.round(row.derivatives.cvdSlope * 100),
        row.derivatives.liquidationBias === "LONG_SQUEEZE_RISK" ? 84 : 52,
        Math.round(row.market.priceChange24hPct * 8)
      ]
    })),
    macroPulse: [24, 27, 31, 29, 36, 42, 48, 62, 57, 64, 68, 61],
    xHeatmap: heatmapRows(data?.latestCatalysts.map((item) => item.symbol) ?? ["LINK", "ARB"], ["Posts", "Engage", "Sent", "Price", "OI", "Score"], [
      [62, 78, 66, 58, rowOr(0)?.derivatives.openInterestChange4hPct ? Math.round(rowOr(0).derivatives.openInterestChange4hPct * 7) : 58, 72],
      [48, 61, 54, 44, rowOr(2)?.derivatives.openInterestChange4hPct ? Math.round(rowOr(2).derivatives.openInterestChange4hPct * 8) : 48, 56]
    ]),
    catalystBubbles: [
      { label: "LINK", x: 0.76, y: 0.68, size: 0.62, tone: "green" },
      { label: "ARB", x: 0.59, y: 0.43, size: 0.48, tone: "amber" },
      { label: "INJ", x: 0.67, y: 0.57, size: 0.54, tone: "blue" }
    ]
  };
}

function heatmapRows(labels: string[], columns: string[], values: number[][]): HeatmapRow[] {
  return labels.map((label, rowIndex) => ({
    label,
    cells: columns.map((column, columnIndex) => ({ label: column, value: values[rowIndex]?.[columnIndex] ?? 0 }))
  }));
}

function marketConditionCopy(regime: DashboardSnapshot["marketRegime"]): {
  title: string;
  summary: string;
  badge: string;
  textClass: string;
} {
  if (regime === "GREEN") {
    return {
      title: "Good setup window",
      summary: "Market conditions are supportive. Scan for strong coins, but still wait for clean entries.",
      badge: "Supportive",
      textClass: "text-green"
    };
  }

  if (regime === "RED") {
    return {
      title: "Risk is high",
      summary: "Broad altcoin buying is not supported. Protect capital and avoid weak or extended coins.",
      badge: "Risk-off",
      textClass: "text-red"
    };
  }

  return {
    title: "Be selective",
    summary: "Market is mixed. BTC is not weak, but altcoin trades need confirmation and clean entry zones.",
    badge: "Mixed",
    textClass: "text-amber"
  };
}

function altScanCopy(permission: DashboardSnapshot["marketPermission"]): {
  title: string;
  detail: string;
  badge: string;
  tone: "green" | "amber" | "red" | "blue";
} {
  if (permission === "FULL_SCAN") {
    return {
      title: "Yes, scan actively",
      detail: "Market supports broader altcoin scanning.",
      badge: "Alt scan allowed",
      tone: "green"
    };
  }

  if (permission === "SELECTIVE_WATCH") {
    return {
      title: "Yes, but only the clean names",
      detail: "Favor leaders with retests, good liquidity, and neutral funding.",
      badge: "Selective scan",
      tone: "amber"
    };
  }

  if (permission === "WATCH_ONLY") {
    return {
      title: "Watch only",
      detail: "Build a watchlist. Do not chase entries without confirmation.",
      badge: "Watch only",
      tone: "amber"
    };
  }

  return {
    title: "No broad alt exposure",
    detail: "Market risk is too high for aggressive altcoin trades.",
    badge: "Risk-off",
    tone: "red"
  };
}

function shortBtcState(value: string): string {
  if (/bullish/i.test(value)) return "Constructive";
  if (/bearish|break/i.test(value)) return "Weak";
  if (/sideways|range/i.test(value)) return "Sideways";
  return value;
}

function btcPlainEnglish(value: string): string {
  if (/resistance/i.test(value)) return "BTC is close to a level where it can reject.";
  if (/bullish/i.test(value)) return "BTC structure is still supportive.";
  if (/bearish|break/i.test(value)) return "BTC weakness can pull altcoins down.";
  return value;
}

function macroPlainEnglish(value: DashboardSnapshot["macroRisk"]): string {
  if (value === "LOW") return "Calm";
  if (value === "MEDIUM") return "Pay attention";
  return "High risk";
}

function macroDetail(value: DashboardSnapshot["macroRisk"]): string {
  if (value === "LOW") return "No major news pressure detected.";
  if (value === "MEDIUM") return "Macro/news can affect entries. Size down or wait.";
  return "News risk is high. Avoid aggressive entries.";
}

function actionPlainEnglish(regime: DashboardSnapshot["marketRegime"], permission: DashboardSnapshot["marketPermission"]): string {
  if (regime === "RED" || permission === "RISK_OFF") return "Avoid chasing";
  if (permission === "FULL_SCAN") return "Scan leaders";
  if (permission === "SELECTIVE_WATCH") return "Wait retest";
  return "Build watchlist";
}

function regimeStripClass(tone: "green" | "amber" | "red"): string {
  if (tone === "green") return "border-green/35 bg-green/10";
  if (tone === "red") return "border-red/35 bg-red/10";
  return "border-amber/35 bg-amber/10";
}

function manipulationTone(level: NonNullable<DashboardSnapshot["manipulationRisk"]>["riskLevel"]): "green" | "amber" | "red" | "blue" {
  if (level === "NORMAL") return "green";
  if (level === "WATCH") return "blue";
  if (level === "SUSPICIOUS") return "amber";
  return "red";
}

function manipulationStripClass(tone: "green" | "amber" | "red" | "blue"): string {
  if (tone === "green") return "border-green/35 bg-green/10";
  if (tone === "blue") return "border-blue/35 bg-blue/10";
  if (tone === "red") return "border-red/35 bg-red/10";
  return "border-amber/35 bg-amber/10";
}

function floatRiskValue(value: string): number {
  if (value === "EXTREME") return 96;
  if (value === "HIGH") return 82;
  if (value === "MEDIUM") return 58;
  return 24;
}

function formatQualityLabel(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function sessionTone(value: NonNullable<DashboardSnapshot["marketQuality"]>["sessionMode"]["risk"]): "green" | "amber" | "red" | "blue" {
  if (value === "LOW" || value === "NORMAL") return "green";
  if (value === "ELEVATED") return "amber";
  return "red";
}

function tradeabilityTone(value: number): "green" | "amber" | "red" {
  if (value >= 70) return "green";
  if (value >= 50) return "amber";
  return "red";
}

function entryQualityTone(value: NonNullable<ScannerRow["tradeability"]>["entryQuality"]): "green" | "amber" | "red" | "blue" {
  if (value === "A_CLEAN" || value === "B_ACCEPTABLE") return "green";
  if (value === "C_LATE") return "amber";
  if (value === "D_BAD" || value === "F_DO_NOT_CHASE") return "red";
  return "blue";
}

function contradictionTone(value: NonNullable<ScannerRow["tradeability"]>["contradictionLevel"]): "green" | "amber" | "red" {
  if (value === "LOW") return "green";
  if (value === "MEDIUM") return "amber";
  return "red";
}

function pumpQualityTone(value: NonNullable<ScannerRow["tradeability"]>["pumpQuality"]): "green" | "amber" | "red" | "blue" {
  if (value === "HEALTHY") return "green";
  if (value === "MIXED") return "blue";
  if (value === "UNHEALTHY") return "amber";
  return "red";
}

function entryQualityScore(value?: NonNullable<ScannerRow["tradeability"]>["entryQuality"]): number {
  if (value === "A_CLEAN") return 92;
  if (value === "B_ACCEPTABLE") return 74;
  if (value === "C_LATE") return 52;
  if (value === "D_BAD") return 28;
  if (value === "F_DO_NOT_CHASE") return 8;
  return 50;
}

function pumpQualityScore(value?: NonNullable<ScannerRow["tradeability"]>["pumpQuality"]): number {
  if (value === "HEALTHY") return 86;
  if (value === "MIXED") return 58;
  if (value === "UNHEALTHY") return 32;
  if (value === "DANGEROUS") return 8;
  return 50;
}

function riskSeverityScore(value: NonNullable<ScannerRow["tradeability"]>["liquidityTrapRisk"]): number {
  if (value === "CRITICAL") return 96;
  if (value === "HIGH") return 78;
  if (value === "MEDIUM") return 52;
  return 22;
}

interface TerminalData {
  abnormalities: AbnormalityEvent[];
  dominanceSeries: number[];
  ethBtcSeries: number[];
  altBasketSeries: number[];
  emaBreadthSeries: number[];
  advanceDeclineSeries: number[];
  breadthHeatmap: HeatmapRow[];
  strengthDistribution: Array<{ label: string; value: number; tone?: "green" | "amber" | "red" }>;
  sectorTreemap: TreemapItem[];
  sectorBubbles: BubblePoint[];
  sectorMatrix: Array<{ label: string; values: number[] }>;
  sectorTimeline: number[];
  hotCoinSparkline: number[];
  sparklineBySymbol: Record<string, number[]>;
  hotCoinBubbles: BubblePoint[];
  momentumStrip: Array<{ label: string; value: number }>;
  oiHeatmap: HeatmapRow[];
  fundingHeatmap: HeatmapRow[];
  cvdBubbles: BubblePoint[];
  derivativesMatrix: Array<{ label: string; values: number[] }>;
  macroPulse: number[];
  xHeatmap: HeatmapRow[];
  catalystBubbles: BubblePoint[];
}

interface AbnormalityEvent {
  time: string;
  symbol: string;
  type: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  href: string;
}
