import type { ActionLabel, ScannerRow } from "@altintel/core";
import { Badge, Button, cn } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Bell, Check, Filter, GitCompare, Search, SlidersHorizontal, X } from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, type ScannerResponse } from "../api/client";
import {
  BubbleChart,
  CompactMatrix,
  DistributionHistogram,
  MiniSparkline,
  MomentumStrip,
  TerminalMetric,
  TerminalPanel,
  type BubblePoint
} from "../components/dashboard-visuals";
import { ScoreBars, ScoreChip } from "../components/score-chip";
import { actionLabel, compactNumber, formatPct, formatUsd } from "../lib/format";
import { actionTone, severityTone } from "../lib/tone";

const scannerModes = ["Opportunity", "Momentum", "Pullback", "Breakout", "Squeeze", "Catalyst", "Early Heat", "Manipulation Risk", "Avoid"] as const;
const timeframes = ["15m", "1H", "4H", "1D"];
const marketScopes = ["Spot", "Futures", "Both"];
const universes = ["Binance USDT", "Top 100", "Top 200", "Futures only", "Watchlist"];
const actionOptions = ["All", "BUY WATCH", "WAIT RETEST", "WAIT PULLBACK", "WAIT BREAKOUT", "STRONG BUT EXTENDED", "WATCH", "AVOID"];
const sectors = ["All", "AI", "L1", "Layer 2", "DeFi", "Meme", "RWA", "Gaming", "Oracle", "Solana Ecosystem"];
const scoreOptions = ["50", "60", "70", "80"];
const volumeOptions = ["10M", "20M", "50M", "100M"];
const spreadOptions = ["0.05", "0.10", "0.15", "0.25"];
const fundingOptions = ["Any", "Neutral", "Not Hot", "Negative"];
const setupOptions = ["Any", "Breakout", "Pullback", "Compression", "Trend"];
const catalystOptions = ["Any", "Recent X", "Confirmed", "Weak Reaction"];
const floatRiskOptions = ["Any", "Low", "Medium", "High", "Extreme"];
const futuresAgeOptions = ["Any", "< 1 day", "< 7 days", "< 30 days", "Recent", "Old"];
const pipelineOptions = ["Any", "Alpha only", "Futures newly listed", "OI building", "Pump active", "Distribution risk"];
const supplyOptions = ["Any", "Unlocked < 10%", "Unlocked < 20%", "Unlocked < 30%"];
const sortOptions = ["Best Opportunity", "Highest Tradeability", "Best Healthy Momentum", "Best Early Heat", "Lowest Exit Risk", "Manipulation Risk High", "Suspicious Hot", "Do Not Chase", "Post-Dump Watch"];

type ScannerMode = (typeof scannerModes)[number];

export function ScannerPage() {
  const { data } = useQuery({ queryKey: ["scanner"], queryFn: api.scanner });
  const [streamRows, setStreamRows] = useState<ScannerRow[] | null>(null);
  const [mode, setMode] = useState<ScannerMode>("Opportunity");
  const [timeframe, setTimeframe] = useState("4H");
  const [scope, setScope] = useState("Both");
  const [universe, setUniverse] = useState("Binance USDT");
  const [search, setSearch] = useState("");
  const [scoreThreshold, setScoreThreshold] = useState("70");
  const [actionFilter, setActionFilter] = useState("All");
  const [sectorFilter, setSectorFilter] = useState("All");
  const [volumeFilter, setVolumeFilter] = useState("20M");
  const [spreadFilter, setSpreadFilter] = useState("0.15");
  const [oiFilter, setOiFilter] = useState("Positive");
  const [fundingFilter, setFundingFilter] = useState("Not Hot");
  const [setupFilter, setSetupFilter] = useState("Any");
  const [hideCriticalRisk, setHideCriticalRisk] = useState(true);
  const [catalystFilter, setCatalystFilter] = useState("Any");
  const [floatRiskFilter, setFloatRiskFilter] = useState("Any");
  const [futuresAgeFilter, setFuturesAgeFilter] = useState("Any");
  const [pipelineFilter, setPipelineFilter] = useState("Any");
  const [supplyFilter, setSupplyFilter] = useState("Any");
  const [sortPreset, setSortPreset] = useState("Best Opportunity");
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [compareSymbols, setCompareSymbols] = useState<string[]>([]);
  const [alertRow, setAlertRow] = useState<ScannerRow | null>(null);
  const navigate = useNavigate();

  const rawRows = streamRows ?? data?.rows ?? [];
  const generatedAt = data?.generatedAt ?? new Date().toISOString();

  const rows = useMemo(
    () =>
      applyScannerFilters(rawRows, {
        mode,
        search,
        scoreThreshold,
        actionFilter,
        sectorFilter,
        volumeFilter,
        spreadFilter,
        oiFilter,
        fundingFilter,
        setupFilter,
        hideCriticalRisk,
        catalystFilter,
        floatRiskFilter,
        futuresAgeFilter,
        pipelineFilter,
        supplyFilter,
        sortPreset
      }),
    [actionFilter, catalystFilter, floatRiskFilter, fundingFilter, futuresAgeFilter, hideCriticalRisk, mode, oiFilter, pipelineFilter, rawRows, scoreThreshold, search, sectorFilter, setupFilter, sortPreset, spreadFilter, supplyFilter, volumeFilter]
  );

  const selectedRow = useMemo(() => rows.find((row) => row.symbol === selectedSymbol) ?? rows[0] ?? rawRows[0] ?? null, [rawRows, rows, selectedSymbol]);
  const terminal = useMemo(() => buildScannerTerminal(rows.length ? rows : rawRows, rawRows), [rawRows, rows]);

  useEffect(() => {
    const stream = new EventSource(api.streamUrl("/api/stream/scanner"));
    stream.addEventListener("scanner", (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as ScannerResponse;
      setStreamRows(payload.rows);
    });
    stream.onerror = () => {
      stream.close();
    };
    return () => stream.close();
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim().toUpperCase();
    if (!query) return;
    const matchedCoin = rawRows.find((row) => row.symbol.startsWith(query) || row.baseAsset === query);
    if (matchedCoin) {
      navigate(`/analysis/${matchedCoin.symbol}`);
      return;
    }
    if (query.includes("FUNDING") || query.includes("OI") || query.includes("RISK")) {
      document.getElementById("scanner-opportunity-maps")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function toggleCompare(symbol: string) {
    setCompareSymbols((current) => {
      if (current.includes(symbol)) return current.filter((item) => item !== symbol);
      if (current.length >= 5) return current;
      return [...current, symbol];
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ScannerTopBar
        timeframe={timeframe}
        scope={scope}
        universe={universe}
        search={search}
        updatedAt={generatedAt}
        rowCount={rawRows.length}
        onSearch={setSearch}
        onSubmit={handleSearchSubmit}
        onTimeframe={setTimeframe}
        onScope={setScope}
        onUniverse={setUniverse}
      />

      <ScannerModeTabs mode={mode} onMode={setMode} />

      <ScannerStatusStrip terminal={terminal} mode={mode} />

      <QuickFilterPanel
        scoreThreshold={scoreThreshold}
        actionFilter={actionFilter}
        sectorFilter={sectorFilter}
        volumeFilter={volumeFilter}
        spreadFilter={spreadFilter}
        oiFilter={oiFilter}
        fundingFilter={fundingFilter}
        setupFilter={setupFilter}
        hideCriticalRisk={hideCriticalRisk}
        catalystFilter={catalystFilter}
        floatRiskFilter={floatRiskFilter}
        futuresAgeFilter={futuresAgeFilter}
        pipelineFilter={pipelineFilter}
        supplyFilter={supplyFilter}
        sortPreset={sortPreset}
        onScoreThreshold={setScoreThreshold}
        onActionFilter={setActionFilter}
        onSectorFilter={setSectorFilter}
        onVolumeFilter={setVolumeFilter}
        onSpreadFilter={setSpreadFilter}
        onOiFilter={setOiFilter}
        onFundingFilter={setFundingFilter}
        onSetupFilter={setSetupFilter}
        onHideCriticalRisk={setHideCriticalRisk}
        onCatalystFilter={setCatalystFilter}
        onFloatRiskFilter={setFloatRiskFilter}
        onFuturesAgeFilter={setFuturesAgeFilter}
        onPipelineFilter={setPipelineFilter}
        onSupplyFilter={setSupplyFilter}
        onSortPreset={setSortPreset}
      />

      <div id="scanner-opportunity-maps" className="grid gap-4 2xl:grid-cols-[1.38fr_1fr]">
        <OpportunityMaps terminal={terminal} />
        <ScannerSummaryPanel terminal={terminal} />
      </div>

      <MainScannerTable
        rows={rows}
        selectedSymbol={selectedRow?.symbol ?? null}
        compareSymbols={compareSymbols}
        onSelect={setSelectedSymbol}
        onCompare={toggleCompare}
        onAlert={setAlertRow}
      />

      <ScannerMobileCards
        rows={rows}
        selectedSymbol={selectedRow?.symbol ?? null}
        compareSymbols={compareSymbols}
        onSelect={setSelectedSymbol}
        onCompare={toggleCompare}
        onAlert={setAlertRow}
      />

      <SelectedRowInsightDrawer row={selectedRow} compareActive={selectedRow ? compareSymbols.includes(selectedRow.symbol) : false} onCompare={toggleCompare} onAlert={setAlertRow} />

      <CompareTray rows={rawRows} symbols={compareSymbols} onRemove={toggleCompare} onClear={() => setCompareSymbols([])} />

      {alertRow ? <AlertModal row={alertRow} onClose={() => setAlertRow(null)} /> : null}
    </div>
  );
}

function ScannerTopBar({
  timeframe,
  scope,
  universe,
  search,
  updatedAt,
  rowCount,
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
  rowCount: number;
  onSearch: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onTimeframe: (value: string) => void;
  onScope: (value: string) => void;
  onUniverse: (value: string) => void;
}) {
  return (
    <header className="rounded-[8px] border border-border bg-background/96 p-3 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[8px] border border-border-strong bg-panel-strong font-mono text-sm font-bold text-green">
            AI
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold uppercase text-foreground">AltIntel Scanner</div>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2 xl:max-w-md">
          <Search className="size-4 shrink-0 text-muted" />
          <input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search SOL, LINK, AI, funding hot..."
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl values={timeframes} value={timeframe} onChange={onTimeframe} />
          <SegmentedControl values={marketScopes} value={scope} onChange={onScope} />
          <SelectControl compact values={universes} value={universe} onChange={onUniverse} />
          <span className="rounded-[6px] border border-border bg-surface px-2.5 py-2 font-mono text-xs text-muted">
            {rowCount} rows · {new Date(updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        </div>
      </div>
    </header>
  );
}

function ScannerModeTabs({ mode, onMode }: { mode: ScannerMode; onMode: (value: ScannerMode) => void }) {
  return (
    <section className="rounded-[8px] border border-border bg-panel p-2 shadow-panel">
      <div className="flex gap-1 overflow-x-auto">
        {scannerModes.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onMode(item)}
            className={cn(
              "min-h-9 whitespace-nowrap rounded-[6px] px-3 text-sm text-muted transition hover:bg-panel-strong hover:text-foreground",
              mode === item && "bg-panel-strong text-foreground"
            )}
          >
            {item}
          </button>
        ))}
      </div>
    </section>
  );
}

function ScannerStatusStrip({ terminal, mode }: { terminal: ScannerTerminal; mode: ScannerMode }) {
  return (
    <section className="rounded-[8px] border border-amber/35 bg-amber/10 p-4 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="amber">YELLOW</Badge>
            <Badge tone="amber">SELECTIVE WATCH</Badge>
            <Badge tone="amber">MACRO MEDIUM</Badge>
            <Badge tone="neutral">{mode}</Badge>
          </div>
          <p className="mt-3 text-sm leading-6 text-foreground">{terminal.warning}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5 xl:min-w-[720px]">
          <StripItem label="Active Universe" value={String(terminal.activeUniverseCount)} />
          <StripItem label="Liquidity Pass" value={String(terminal.liquidityPassCount)} />
          <StripItem label="Candidates" value={String(terminal.candidateCount)} />
          <StripItem label="Buy Watch" value={String(terminal.buyWatchCount)} />
          <StripItem label="Avoid" value={String(terminal.avoidCount)} />
        </div>
      </div>
    </section>
  );
}

function QuickFilterPanel({
  scoreThreshold,
  actionFilter,
  sectorFilter,
  volumeFilter,
  spreadFilter,
  oiFilter,
  fundingFilter,
  setupFilter,
  hideCriticalRisk,
  catalystFilter,
  floatRiskFilter,
  futuresAgeFilter,
  pipelineFilter,
  supplyFilter,
  sortPreset,
  onScoreThreshold,
  onActionFilter,
  onSectorFilter,
  onVolumeFilter,
  onSpreadFilter,
  onOiFilter,
  onFundingFilter,
  onSetupFilter,
  onHideCriticalRisk,
  onCatalystFilter,
  onFloatRiskFilter,
  onFuturesAgeFilter,
  onPipelineFilter,
  onSupplyFilter,
  onSortPreset
}: {
  scoreThreshold: string;
  actionFilter: string;
  sectorFilter: string;
  volumeFilter: string;
  spreadFilter: string;
  oiFilter: string;
  fundingFilter: string;
  setupFilter: string;
  hideCriticalRisk: boolean;
  catalystFilter: string;
  floatRiskFilter: string;
  futuresAgeFilter: string;
  pipelineFilter: string;
  supplyFilter: string;
  sortPreset: string;
  onScoreThreshold: (value: string) => void;
  onActionFilter: (value: string) => void;
  onSectorFilter: (value: string) => void;
  onVolumeFilter: (value: string) => void;
  onSpreadFilter: (value: string) => void;
  onOiFilter: (value: string) => void;
  onFundingFilter: (value: string) => void;
  onSetupFilter: (value: string) => void;
  onHideCriticalRisk: (value: boolean) => void;
  onCatalystFilter: (value: string) => void;
  onFloatRiskFilter: (value: string) => void;
  onFuturesAgeFilter: (value: string) => void;
  onPipelineFilter: (value: string) => void;
  onSupplyFilter: (value: string) => void;
  onSortPreset: (value: string) => void;
}) {
  return (
    <TerminalPanel title="Quick Filters" eyebrow="Opportunity narrowing" action={<Badge tone="neutral">Saved view: Best Overall</Badge>}>
      <div className="flex flex-col gap-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <SelectControl label="Score" prefix=">" values={scoreOptions} value={scoreThreshold} onChange={onScoreThreshold} />
          <SelectControl label="Action" values={actionOptions} value={actionFilter} onChange={onActionFilter} />
          <SelectControl label="Sector" values={sectors} value={sectorFilter} onChange={onSectorFilter} />
          <SelectControl label="Volume" prefix=">" values={volumeOptions} value={volumeFilter} onChange={onVolumeFilter} />
          <SelectControl label="Spread" prefix="<" values={spreadOptions} value={spreadFilter} onChange={onSpreadFilter} />
          <SelectControl label="OI" values={["Any", "Positive", "Spike", "Negative"]} value={oiFilter} onChange={onOiFilter} />
          <SelectControl label="Funding" values={fundingOptions} value={fundingFilter} onChange={onFundingFilter} />
          <SelectControl label="Setup" values={setupOptions} value={setupFilter} onChange={onSetupFilter} />
          <SelectControl label="X Catalyst" values={catalystOptions} value={catalystFilter} onChange={onCatalystFilter} />
          <SelectControl label="Float Risk" values={floatRiskOptions} value={floatRiskFilter} onChange={onFloatRiskFilter} />
          <SelectControl label="Futures Age" values={futuresAgeOptions} value={futuresAgeFilter} onChange={onFuturesAgeFilter} />
          <SelectControl label="Pipeline" values={pipelineOptions} value={pipelineFilter} onChange={onPipelineFilter} />
          <SelectControl label="Supply" values={supplyOptions} value={supplyFilter} onChange={onSupplyFilter} />
          <SelectControl label="Sort" values={sortOptions} value={sortPreset} onChange={onSortPreset} />
          <label className="flex min-h-11 items-center justify-between gap-3 rounded-[8px] border border-border bg-surface px-3 py-2 text-sm text-foreground">
            <span className="flex items-center gap-2">
              <Filter className="size-4 text-muted" />
              Hide Critical
            </span>
            <input type="checkbox" checked={hideCriticalRisk} onChange={(event) => onHideCriticalRisk(event.target.checked)} className="size-4 accent-[#7bd88f]" />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {["Relative Strength", "Derivatives", "Liquidity", "Technical", "Risk", "Catalyst", "Low Float", "Futures Pipeline", "Exit Liquidity"].map((label) => (
            <Badge key={label} tone="neutral">
              <SlidersHorizontal className="mr-1 size-3" />
              {label}
            </Badge>
          ))}
        </div>
      </div>
    </TerminalPanel>
  );
}

function OpportunityMaps({ terminal }: { terminal: ScannerTerminal }) {
  return (
    <TerminalPanel title="Opportunity Maps" eyebrow="Visual scanner" action={<Badge tone="blue">6 maps</Badge>}>
      <div className="grid gap-3 xl:grid-cols-2">
        <div className="xl:col-span-2">
          <MiniTitle title="RS vs OI Scatter" detail="X: RS vs BTC, Y: OI 4H, bubble: volume, color: funding state" />
          <BubbleChart points={terminal.rsOiPoints} xLabel="RS vs BTC" yLabel="OI 4H" />
        </div>

        <div>
          <MiniTitle title="Score Distribution" detail="Shows broad opportunity vs selective market" />
          <DistributionHistogram buckets={terminal.scoreBuckets} />
        </div>

        <div>
          <MiniTitle title="Risk vs Opportunity" detail="High score with high risk stays watch-only" />
          <BubbleChart points={terminal.riskOpportunityPoints} xLabel="Opportunity score" yLabel="Risk score" />
        </div>

        <div className="xl:col-span-2">
          <MiniTitle title="Sector Opportunity Heatmap" detail="Rows: sectors, columns: score, RS, OI, funding, risk, catalyst" />
          <CompactMatrix rows={terminal.sectorMatrix} columns={["Score", "Count", "RS", "OI", "Funding", "Risk", "X"]} />
        </div>

        <div className="xl:col-span-2">
          <MiniTitle title="Emerging Heat Map" detail="Early movers before they become obvious" />
          <CompactMatrix rows={terminal.emergingMatrix} columns={["RS Imp", "Volume", "OI Acc", "Taker", "Sector"]} />
        </div>

        <div className="xl:col-span-2">
          <MiniTitle title="Manipulation / Exit-Liquidity Matrix" detail="Low float, futures age, OI, depth, X hype, phase, and exit risk" />
          <CompactMatrix rows={terminal.manipulationMatrix} columns={["Float", "Futures", "OI", "Depth", "X Hype", "Phase", "Exit"]} />
        </div>
      </div>
    </TerminalPanel>
  );
}

function ScannerSummaryPanel({ terminal }: { terminal: ScannerTerminal }) {
  return (
    <div className="grid gap-4">
      <TerminalPanel title="Scanner Summary" eyebrow="Candidate state" action={<Badge tone="amber">Selective</Badge>}>
        <div className="grid grid-cols-2 gap-2">
          <TerminalMetric label="Buy Watch" value={String(terminal.buyWatchCount)} detail="Cleanest candidates" tone="green" />
          <TerminalMetric label="Wait Retest" value={String(terminal.waitRetestCount)} detail="Needs confirmation" tone="blue" />
          <TerminalMetric label="Extended" value={String(terminal.extendedCount)} detail="Avoid chasing" tone="amber" />
          <TerminalMetric label="Avoid" value={String(terminal.avoidCount)} detail="Risk-first list" tone="red" />
          <TerminalMetric label="Suspicious Hot" value={String(terminal.suspiciousHotCount)} detail="Low-float or leverage-led" tone="red" />
          <TerminalMetric label="Exit Risk > 80" value={String(terminal.extremeExitRiskCount)} detail="Do not chase" tone="red" />
        </div>
      </TerminalPanel>

      <TerminalPanel title="Top Active Sectors" eyebrow="Opportunity clusters">
        <div className="flex flex-col gap-2">
          {terminal.topSectors.map((sector) => (
            <div key={sector.label} className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-surface px-3 py-2">
              <div>
                <div className="text-sm font-semibold text-foreground">{sector.label}</div>
                <div className="text-xs text-muted">{sector.count} candidates</div>
              </div>
              <ScoreChip score={sector.score} label="Avg" />
            </div>
          ))}
        </div>
      </TerminalPanel>

      <TerminalPanel title="Active Risk Clusters" eyebrow="Risk pressure">
        <div className="flex flex-col gap-2">
          {terminal.riskClusters.map((risk) => (
            <div key={risk.label} className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-surface px-3 py-2">
              <span className="text-sm text-foreground">{risk.label}</span>
              <Badge tone={risk.tone}>{risk.count}</Badge>
            </div>
          ))}
        </div>
      </TerminalPanel>

      <TerminalPanel title="Scanner Interpretation" eyebrow="Human decision support">
        <p className="text-sm leading-6 text-muted">{terminal.interpretation}</p>
      </TerminalPanel>
    </div>
  );
}

function MainScannerTable({
  rows,
  selectedSymbol,
  compareSymbols,
  onSelect,
  onCompare,
  onAlert
}: {
  rows: ScannerRow[];
  selectedSymbol: string | null;
  compareSymbols: string[];
  onSelect: (symbol: string) => void;
  onCompare: (symbol: string) => void;
  onAlert: (row: ScannerRow) => void;
}) {
  return (
    <TerminalPanel title="Main Scanner Table" eyebrow="Ranked candidates" action={<Badge tone="green">{rows.length} visible</Badge>} className="hidden lg:block">
      {rows.length === 0 ? <EmptyScannerState /> : null}
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
          <table className="w-full min-w-[1980px] text-left text-sm">
            <thead className="border-b border-border bg-panel text-[10px] uppercase text-muted">
              <tr>
                {[
                  "Rank",
                  "Symbol",
                  "Action",
                  "Score",
                  "Tradeability",
                  "Entry Quality",
                  "Contradiction",
                  "Pump Quality",
                  "Playbook Impact",
                  "Manip Risk",
                  "Pump Phase",
                  "Float",
                  "Futures Age",
                  "Strength Type",
                  "Exit Risk",
                  "Sector",
                  "Price",
                  "24H",
                  "Volume",
                  "Spread",
                  "RS BTC 4H",
                  "RS BTC 24H",
                  "Trend",
                  "Setup",
                  "OI 4H",
                  "Funding",
                  "Taker B/S",
                  "CVD",
                  "X Catalyst",
                  "Risk Flags",
                  "Entry Zone",
                  "Invalidation",
                  "Compare"
                ].map((header) => (
                  <th key={header} className="px-3 py-3">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <ScannerTableRow
                  key={row.symbol}
                  row={row}
                  selected={row.symbol === selectedSymbol}
                  compareActive={compareSymbols.includes(row.symbol)}
                  onSelect={onSelect}
                  onCompare={onCompare}
                  onAlert={onAlert}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </TerminalPanel>
  );
}

function ScannerTableRow({
  row,
  selected,
  compareActive,
  onSelect,
  onCompare,
  onAlert
}: {
  row: ScannerRow;
  selected: boolean;
  compareActive: boolean;
  onSelect: (symbol: string) => void;
  onCompare: (symbol: string) => void;
  onAlert: (row: ScannerRow) => void;
}) {
  const manipulation = manipulationContext(row);
  const tradeability = tradeabilityContext(row);
  return (
    <tr
      onClick={() => onSelect(row.symbol)}
      className={cn("cursor-pointer border-b border-border last:border-0 hover:bg-panel", selected && "bg-panel-strong")}
    >
      <td className="px-3 py-4 font-mono text-muted">#{row.rank}</td>
      <td className="px-3 py-4">
        <Link
          to={`/analysis/${row.symbol}`}
          onClick={(event) => event.stopPropagation()}
          className="flex items-center gap-2 font-mono font-semibold text-foreground hover:text-green"
        >
          {row.symbol}
          <ArrowUpRight className="size-3.5" />
        </Link>
        <div className="mt-1 text-xs text-muted">{row.baseAsset}</div>
      </td>
      <td className="px-3 py-4">
        <Badge tone={actionTone(row.action)}>{formatAction(row.action)}</Badge>
      </td>
      <td className="px-3 py-4">
        <ScoreChip score={row.score.finalScore} />
      </td>
      <td className="px-3 py-4">
        <Badge tone={tradeabilityTone(tradeability.tradeabilityScore)}>{tradeability.tradeabilityScore}</Badge>
      </td>
      <td className="px-3 py-4">
        <Badge tone={entryQualityTone(tradeability.entryQuality)}>{formatQualityLabel(tradeability.entryQuality)}</Badge>
      </td>
      <td className="px-3 py-4">
        <Badge tone={contradictionTone(tradeability.contradictionLevel)}>{tradeability.contradictionLevel} {tradeability.contradictionScore}</Badge>
      </td>
      <td className="px-3 py-4">
        <Badge tone={pumpQualityTone(tradeability.pumpQuality)}>{formatQualityLabel(tradeability.pumpQuality)}</Badge>
      </td>
      <td className="px-3 py-4 text-muted">
        <div className="max-w-[180px] leading-5">{tradeability.marketPlaybookImpact}</div>
      </td>
      <td className="px-3 py-4">
        <Badge tone={manipulationTone(manipulation.riskLevel)}>{manipulation.riskScore}</Badge>
      </td>
      <td className="px-3 py-4 text-muted">{formatManipulationLabel(manipulation.phase)}</td>
      <td className="px-3 py-4">
        <Badge tone={floatRiskTone(manipulation.floatRisk)}>{manipulation.floatRisk}</Badge>
      </td>
      <td className="px-3 py-4 text-muted">{formatFuturesAge(manipulation.futuresListingAgeDays)}</td>
      <td className="px-3 py-4">
        <Badge tone={strengthTone(manipulation.strengthType)}>{formatManipulationLabel(manipulation.strengthType)}</Badge>
      </td>
      <td className="px-3 py-4">
        <Badge tone={exitRiskTone(manipulation.exitLiquidityRiskScore)}>{manipulation.exitLiquidityRiskScore}</Badge>
      </td>
      <td className="px-3 py-4 text-muted">{row.sector}</td>
      <td className="px-3 py-4 font-mono">{formatUsd(row.market.price, false)}</td>
      <td className={cn("px-3 py-4 font-mono", row.market.priceChange24hPct >= 0 ? "text-green" : "text-red")}>{formatPct(row.market.priceChange24hPct)}</td>
      <td className="px-3 py-4 font-mono text-muted">{compactNumber(row.market.quoteVolume24h)}</td>
      <td className="px-3 py-4 font-mono text-muted">{formatPct(row.market.spreadPct, 2)}</td>
      <td className="px-3 py-4 font-mono text-green">{formatPct(row.relativeStrength.rsBtc4hPct)}</td>
      <td className="px-3 py-4 font-mono text-green">{formatPct(row.relativeStrength.rsBtc24hPct)}</td>
      <td className="px-3 py-4">
        <Badge tone={trendTone(row.technical.trendState)}>{row.technical.trendState}</Badge>
      </td>
      <td className="px-3 py-4 text-muted">{formatSetup(row.technical.setupType)}</td>
      <td className="px-3 py-4 font-mono text-amber">{formatPct(row.derivatives.openInterestChange4hPct)}</td>
      <td className="px-3 py-4">
        <Badge tone={fundingTone(row.derivatives.fundingState)}>{row.derivatives.fundingState.replaceAll("_", " ")}</Badge>
      </td>
      <td className="px-3 py-4 font-mono">{row.derivatives.takerBuySellRatio.toFixed(2)}</td>
      <td className="px-3 py-4">
        <Badge tone={row.derivatives.cvdSlope >= 0 ? "green" : "red"}>{row.derivatives.cvdSlope >= 0 ? "Confirming" : "Diverging"}</Badge>
      </td>
      <td className="px-3 py-4">
        <Badge tone={row.xCatalyst ? catalystTone(row.xCatalyst.marketConfirmed) : "neutral"}>{row.xCatalyst ? row.xCatalyst.type : "None"}</Badge>
      </td>
      <td className="px-3 py-4">
        <RiskPills row={row} />
      </td>
      <td className="px-3 py-4 text-muted">{row.technical.entryZone}</td>
      <td className="px-3 py-4 font-mono text-muted">{formatUsd(row.technical.invalidation, false)}</td>
      <td className="px-3 py-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Compare ${row.symbol}`}
            onClick={(event) => {
              event.stopPropagation();
              onCompare(row.symbol);
            }}
            className={cn("flex size-8 items-center justify-center rounded-[6px] border border-border bg-panel text-muted hover:text-foreground", compareActive && "border-green/45 bg-green/10 text-green")}
          >
            {compareActive ? <Check className="size-4" /> : <GitCompare className="size-4" />}
          </button>
          <button
            type="button"
            aria-label={`Create alert for ${row.symbol}`}
            onClick={(event) => {
              event.stopPropagation();
              onAlert(row);
            }}
            className="flex size-8 items-center justify-center rounded-[6px] border border-border bg-panel text-muted hover:text-foreground"
          >
            <Bell className="size-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

function ScannerMobileCards({
  rows,
  selectedSymbol,
  compareSymbols,
  onSelect,
  onCompare,
  onAlert
}: {
  rows: ScannerRow[];
  selectedSymbol: string | null;
  compareSymbols: string[];
  onSelect: (symbol: string) => void;
  onCompare: (symbol: string) => void;
  onAlert: (row: ScannerRow) => void;
}) {
  return (
    <div className="grid gap-3 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold uppercase text-foreground">Scanner Cards</div>
          <div className="text-xs text-muted">Mobile priority view</div>
        </div>
        <Badge tone="green">{rows.length} visible</Badge>
      </div>
      {rows.length === 0 ? <EmptyScannerState /> : null}
      {rows.map((row) => (
        <ScannerMobileCard
          key={row.symbol}
          row={row}
          selected={selectedSymbol === row.symbol}
          compareActive={compareSymbols.includes(row.symbol)}
          onSelect={onSelect}
          onCompare={onCompare}
          onAlert={onAlert}
        />
      ))}
    </div>
  );
}

function ScannerMobileCard({
  row,
  selected,
  compareActive,
  onSelect,
  onCompare,
  onAlert
}: {
  row: ScannerRow;
  selected: boolean;
  compareActive: boolean;
  onSelect: (symbol: string) => void;
  onCompare: (symbol: string) => void;
  onAlert: (row: ScannerRow) => void;
}) {
  const manipulation = manipulationContext(row);
  const tradeability = tradeabilityContext(row);
  return (
    <article
      onClick={() => onSelect(row.symbol)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onSelect(row.symbol);
      }}
      role="button"
      tabIndex={0}
      className={cn("rounded-[8px] border border-border bg-panel p-4 text-left shadow-panel outline-none", selected && "border-green/45 bg-green/10")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xl font-semibold text-foreground">{row.symbol}</span>
            <Badge tone="neutral">#{row.rank}</Badge>
            <Badge tone={actionTone(row.action)}>{formatAction(row.action)}</Badge>
          </div>
          <div className="mt-2 text-sm text-muted">{row.sector} - {formatSetup(row.technical.setupType)}</div>
        </div>
        <ScoreChip score={row.score.finalScore} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <TerminalMetric label="Price" value={formatUsd(row.market.price, false)} detail={formatPct(row.market.priceChange24hPct)} tone={row.market.priceChange24hPct >= 0 ? "green" : "red"} />
        <TerminalMetric label="RS BTC" value={formatPct(row.relativeStrength.rsBtc4hPct)} detail={`Rank P${row.relativeStrength.rankPercentile}`} tone="green" />
        <TerminalMetric label="Tradeability" value={String(tradeability.tradeabilityScore)} detail={formatQualityLabel(tradeability.entryQuality)} tone={tradeabilityTone(tradeability.tradeabilityScore)} />
        <TerminalMetric label="Contradiction" value={tradeability.contradictionLevel} detail={`${tradeability.contradictionScore}/100`} tone={contradictionTone(tradeability.contradictionLevel)} />
        <TerminalMetric label="Manip Risk" value={String(manipulation.riskScore)} detail={formatManipulationLabel(manipulation.phase)} tone={manipulation.riskScore >= 70 ? "red" : manipulation.riskScore >= 50 ? "amber" : "green"} />
        <TerminalMetric label="Exit Risk" value={String(manipulation.exitLiquidityRiskScore)} detail={formatManipulationLabel(manipulation.riskAction)} tone={manipulation.exitLiquidityRiskScore >= 70 ? "red" : "amber"} />
        <TerminalMetric label="OI 4H" value={formatPct(row.derivatives.openInterestChange4hPct)} detail={`Funding ${row.derivatives.fundingRatePct.toFixed(3)}%`} tone="amber" />
        <TerminalMetric label="Spread" value={formatPct(row.market.spreadPct, 2)} detail={compactNumber(row.market.quoteVolume24h)} />
      </div>

      <div className="mt-4">
        <MomentumStrip
          labels={[
            { label: "1H", value: clamp(54 + row.market.priceChange24hPct * 3) },
            { label: "4H", value: clamp(50 + row.relativeStrength.rsBtc4hPct * 8) },
            { label: "24H", value: clamp(50 + row.relativeStrength.rsBtc24hPct * 5) },
            { label: "RS Rank", value: row.relativeStrength.rankPercentile },
            { label: "Exit", value: manipulation.exitLiquidityRiskScore }
          ]}
        />
      </div>

      <p className="mt-3 text-sm leading-5 text-muted">{manipulation.reasons[0] ?? row.explanation.recommendedWaitCondition}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone={floatRiskTone(manipulation.floatRisk)}>{manipulation.floatRisk} FLOAT</Badge>
        <Badge tone={strengthTone(manipulation.strengthType)}>{formatManipulationLabel(manipulation.strengthType)}</Badge>
        <Badge tone={pumpQualityTone(tradeability.pumpQuality)}>Pump Quality: {formatQualityLabel(tradeability.pumpQuality)}</Badge>
        <Badge tone={entryQualityTone(tradeability.entryQuality)}>Entry Quality: {formatQualityLabel(tradeability.entryQuality)}</Badge>
        <RiskPills row={row} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={`/analysis/${row.symbol}`} onClick={(event) => event.stopPropagation()} className="inline-flex h-9 items-center justify-center gap-2 rounded-[6px] border border-border bg-panel px-3 text-sm font-medium text-foreground">
          Open Detail
          <ArrowUpRight className="size-4" />
        </Link>
        <Button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onCompare(row.symbol);
          }}
          className={compareActive ? "border-green/45 bg-green/10 text-green" : ""}
        >
          <GitCompare className="size-4" />
          Compare
        </Button>
        <Button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onAlert(row);
          }}
        >
          <Bell className="size-4" />
          Alert
        </Button>
      </div>
    </article>
  );
}

function SelectedRowInsightDrawer({
  row,
  compareActive,
  onCompare,
  onAlert
}: {
  row: ScannerRow | null;
  compareActive: boolean;
  onCompare: (symbol: string) => void;
  onAlert: (row: ScannerRow) => void;
}) {
  if (!row) {
    return (
      <TerminalPanel title="Selected Coin Insight Drawer" eyebrow="Decision context">
        <EmptyScannerState />
      </TerminalPanel>
    );
  }
  const manipulation = manipulationContext(row);
  const tradeability = tradeabilityContext(row);

  return (
    <section className="rounded-[8px] border border-border bg-background/96 shadow-panel">
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <div className="mb-2 text-[10px] uppercase text-muted">Selected Coin Insight Drawer</div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-foreground">{row.symbol}</span>
            <ScoreChip score={row.score.finalScore} />
            <Badge tone={actionTone(row.action)}>Action: {formatAction(row.action)}</Badge>
          </div>
        </div>
        <Badge tone={severityTone(maxRiskSeverity(row))}>Risk {maxRiskSeverity(row)}</Badge>
      </div>
      <div className="grid gap-4 p-4 xl:grid-cols-[1.08fr_0.92fr]">
        <div className="grid gap-3">
          <div>
            <div className="text-xs uppercase text-muted">Decision Summary</div>
            <p className="mt-2 text-sm leading-6 text-foreground">{row.explanation.positiveReasons.join(" ")} {row.explanation.recommendedWaitCondition}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{row.explanation.negativeReasons.join(" ") || "No major negative reason is active."}</p>
          </div>
          <div className={cn("rounded-[8px] border p-3", manipulationPanelClass(manipulation.riskLevel))}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={manipulationTone(manipulation.riskLevel)}>Manipulation Risk: {manipulation.riskLevel}</Badge>
              <Badge tone={exitRiskTone(manipulation.exitLiquidityRiskScore)}>Exit Risk {manipulation.exitLiquidityRiskScore}</Badge>
              <Badge tone="neutral">Phase: {formatManipulationLabel(manipulation.phase)}</Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-foreground">{formatManipulationLabel(manipulation.riskAction)}. {manipulation.reasons.join(" ")}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge tone={floatRiskTone(manipulation.floatRisk)}>{manipulation.floatRisk} FLOAT</Badge>
              <Badge tone={strengthTone(manipulation.strengthType)}>{formatManipulationLabel(manipulation.strengthType)}</Badge>
              <Badge tone="amber">Depth {manipulation.depthThinnessScore}</Badge>
              <Badge tone="blue">X Hype {manipulation.xHypeScore}</Badge>
            </div>
          </div>
          <div className={cn("rounded-[8px] border p-3", tradeabilityPanelClass(tradeability.tradeabilityScore))}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={tradeabilityTone(tradeability.tradeabilityScore)}>Tradeability {tradeability.tradeabilityScore}</Badge>
              <Badge tone={entryQualityTone(tradeability.entryQuality)}>Entry {formatQualityLabel(tradeability.entryQuality)}</Badge>
              <Badge tone={contradictionTone(tradeability.contradictionLevel)}>Contradiction {tradeability.contradictionLevel}</Badge>
              <Badge tone={pumpQualityTone(tradeability.pumpQuality)}>{formatQualityLabel(tradeability.pumpQuality)}</Badge>
            </div>
            <p className="mt-3 text-sm leading-6 text-foreground">{tradeability.entryQualityReason}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <TerminalMetric label="Opportunity" value={String(tradeability.opportunityScore)} detail="Worth watching?" tone="blue" />
              <TerminalMetric label="Tradeable Now" value={String(tradeability.tradeabilityScore)} detail="Clean entry?" tone={tradeabilityTone(tradeability.tradeabilityScore)} />
              <TerminalMetric label="Final Decision" value={formatAction(tradeability.humanWorkflow.finalDecision)} detail={`${tradeability.humanWorkflow.market} / ${tradeability.humanWorkflow.entry}`} tone={actionTone(tradeability.humanWorkflow.finalDecision)} />
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              <ReasonStack title="No-Trade Reasons" items={tradeability.noTradeReasons.map((item) => item.reason)} tone="red" empty="No blocking no-trade reason in this snapshot." />
              <ReasonStack title="Downgrade Reasons" items={tradeability.downgradeReasons} tone="amber" empty="No downgrade applied." />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <TerminalMetric label="Entry Context" value={row.technical.entryZone} detail="Watch zone" tone="blue" />
            <TerminalMetric label="Invalidation" value={formatUsd(row.technical.invalidation, false)} detail="Risk boundary" tone="red" />
            <TerminalMetric label="R:R Estimate" value={riskRewardEstimate(row).toFixed(1)} detail="Synthetic v1 estimate" tone="green" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/analysis/${row.symbol}`} className="inline-flex h-9 items-center justify-center gap-2 rounded-[6px] border border-border bg-panel px-3 text-sm font-medium text-foreground">
              Open Analysis
              <ArrowUpRight className="size-4" />
            </Link>
            <Button type="button">Add to Watchlist</Button>
            <Button type="button" onClick={() => onAlert(row)}>
              <Bell className="size-4" />
              Create Alert
            </Button>
            <Button type="button" onClick={() => onCompare(row.symbol)} className={compareActive ? "border-green/45 bg-green/10 text-green" : ""}>
              <GitCompare className="size-4" />
              Compare
            </Button>
          </div>
        </div>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 xl:grid-cols-5">
            <MiniChart label="Price" values={sparkline(row, 1)} tone={row.market.priceChange24hPct >= 0 ? "green" : "red"} />
            <MiniChart label="OI" values={sparkline(row, 2)} tone="amber" />
            <MiniChart label="Funding" values={sparkline(row, 3)} tone={fundingTone(row.derivatives.fundingState) === "red" ? "red" : "blue"} />
            <MiniChart label="CVD" values={sparkline(row, 4)} tone={row.derivatives.cvdSlope >= 0 ? "green" : "red"} />
            <MiniChart label="Volume" values={sparkline(row, 5)} tone="green" />
          </div>
          <div className="rounded-[8px] border border-border bg-panel p-3">
            <ScoreBars score={row.score} />
          </div>
        </div>
      </div>
    </section>
  );
}

function CompareTray({ rows, symbols, onRemove, onClear }: { rows: ScannerRow[]; symbols: string[]; onRemove: (symbol: string) => void; onClear: () => void }) {
  if (symbols.length === 0) return null;
  const selectedRows = symbols.map((symbol) => rows.find((row) => row.symbol === symbol)).filter((row): row is ScannerRow => Boolean(row));
  const bestRs = maxBy(selectedRows, (row) => row.relativeStrength.rsBtc24hPct);
  const bestDerivatives = maxBy(selectedRows, (row) => row.score.derivatives);
  const bestRiskReward = maxBy(selectedRows, (row) => riskRewardEstimate(row));
  const highestRisk = maxBy(selectedRows, (row) => row.score.riskPenalty);
  const bestTradeability = maxBy(selectedRows, (row) => tradeabilityContext(row).tradeabilityScore);
  const lowestContradiction = maxBy(selectedRows, (row) => 100 - tradeabilityContext(row).contradictionScore);
  const bestOverall = maxBy(selectedRows, (row) => row.score.finalScore - row.score.riskPenalty * 0.25);

  return (
    <section className="rounded-[8px] border border-border bg-background/96 p-4 shadow-panel">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">Compare Tray</Badge>
            {selectedRows.map((row) => (
              <button key={row.symbol} type="button" onClick={() => onRemove(row.symbol)} className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-panel px-2 py-1 font-mono text-xs text-foreground">
                {row.baseAsset}
                <X className="size-3" />
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
            <span>Best RS: {bestRs?.baseAsset ?? "-"}</span>
            <span>Best Derivatives: {bestDerivatives?.baseAsset ?? "-"}</span>
            <span>Best R:R: {bestRiskReward?.baseAsset ?? "-"}</span>
            <span>Best Tradeability: {bestTradeability?.baseAsset ?? "-"}</span>
            <span>Cleanest Signal: {lowestContradiction?.baseAsset ?? "-"}</span>
            <span>Highest Risk: {highestRisk?.baseAsset ?? "-"}</span>
            <span>Best Overall Watch: {bestOverall?.baseAsset ?? "-"}</span>
          </div>
        </div>
        <Button type="button" onClick={onClear}>Clear Compare</Button>
      </div>
    </section>
  );
}

function ReasonStack({ title, items, tone, empty }: { title: string; items: string[]; tone: "green" | "amber" | "red" | "blue"; empty: string }) {
  const visibleItems = items.length > 0 ? items : [empty];
  return (
    <div className="rounded-[8px] border border-border bg-panel p-3">
      <Badge tone={tone}>{title}</Badge>
      <div className="mt-3 flex flex-col gap-2">
        {visibleItems.slice(0, 4).map((item) => (
          <div key={item} className="rounded-[6px] border border-border bg-surface px-3 py-2 text-sm leading-5 text-muted">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function AlertModal({ row, onClose }: { row: ScannerRow; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-background/72 p-4 backdrop-blur sm:items-center sm:justify-center">
      <section className="w-full max-w-xl rounded-[8px] border border-border bg-panel shadow-panel">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold uppercase text-foreground">Create Alert</h2>
            <div className="mt-1 font-mono text-xs text-muted">{row.symbol} · {formatAction(row.action)}</div>
          </div>
          <Button type="button" className="size-9 px-0" onClick={onClose} aria-label="Close alert modal">
            <X className="size-4" />
          </Button>
        </div>
        <div className="flex flex-col gap-4 p-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <SelectControl
              label="Condition"
              values={[
                "Score crosses 80",
                "Action becomes BUY WATCH",
                "Low Float + New Futures Listing",
                "OI Spike on Low Float Coin",
                "Funding Hot After Pump",
                "Price Extended + CVD Divergence",
                "Orderbook Depth Collapse",
                "Exit-Liquidity Risk > 80",
                "Pump Phase Changed"
              ]}
              value="Exit-Liquidity Risk > 80"
              onChange={() => undefined}
            />
            <TerminalMetric label="Entry Zone" value={row.technical.entryZone} detail={`Invalidation ${formatUsd(row.technical.invalidation, false)}`} tone="blue" />
          </div>
          <div className="grid gap-2">
            {["Market regime not RED", "Funding not hot", "BTC dominance not strongly rising"].map((label) => (
              <label key={label} className="flex items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2 text-sm text-foreground">
                <input type="checkbox" defaultChecked className="size-4 accent-[#7bd88f]" />
                {label}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {["Web", "Telegram", "Email"].map((channel, index) => (
              <label key={channel} className="flex items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2 text-sm text-foreground">
                <input type="checkbox" defaultChecked={index < 2} className="size-4 accent-[#7bd88f]" />
                {channel}
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>Cancel</Button>
            <Button type="button" onClick={onClose} className="border-green/45 bg-green/10 text-green">Save Demo Alert</Button>
          </div>
        </div>
      </section>
    </div>
  );
}

function SelectControl({
  label,
  values,
  value,
  prefix,
  compact = false,
  onChange
}: {
  label?: string;
  values: string[];
  value: string;
  prefix?: string;
  compact?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className={cn("flex min-h-11 items-center gap-2 rounded-[8px] border border-border bg-surface px-3 py-2", compact ? "min-w-36" : "justify-between")}>
      {label ? <span className="shrink-0 text-[10px] uppercase text-muted">{label}</span> : null}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none">
        {values.map((item) => (
          <option key={item} value={item} className="bg-panel text-foreground">
            {prefix ? `${prefix}${item}` : item}
          </option>
        ))}
      </select>
    </label>
  );
}

function SegmentedControl({ values, value, onChange }: { values: string[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex overflow-hidden rounded-[6px] border border-border bg-surface">
      {values.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChange(item)}
          className={cn("min-h-9 px-2.5 text-xs text-muted transition hover:text-foreground", value === item && "bg-panel-strong text-foreground")}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function StripItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-border bg-background/42 px-3 py-2">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className="mt-1 truncate font-mono text-sm text-foreground">{value}</div>
    </div>
  );
}

function MiniTitle({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="mb-2 flex flex-col gap-1">
      <div className="text-xs font-semibold uppercase text-foreground">{title}</div>
      <div className="text-xs text-muted">{detail}</div>
    </div>
  );
}

function MiniChart({ label, values, tone }: { label: string; values: number[]; tone: "green" | "amber" | "red" | "blue" }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-2">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <MiniSparkline values={values} tone={tone} />
    </div>
  );
}

function RiskPills({ row }: { row: ScannerRow }) {
  if (row.riskFlags.length === 0) return <Badge tone="green">Low Risk</Badge>;
  return (
    <>
      {row.riskFlags.slice(0, 3).map((risk) => (
        <Badge key={risk.type} tone={severityTone(risk.severity)}>
          {risk.type.replaceAll("_", " ")}
        </Badge>
      ))}
      {row.riskFlags.length > 3 ? <Badge tone="neutral">+{row.riskFlags.length - 3}</Badge> : null}
    </>
  );
}

function EmptyScannerState() {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-4">
      <div className="text-sm font-semibold text-foreground">No candidates match the current filter.</div>
      <p className="mt-2 text-sm leading-5 text-muted">Try lowering the score threshold or disabling strict risk filters.</p>
    </div>
  );
}

interface ScannerFilters {
  mode: ScannerMode;
  search: string;
  scoreThreshold: string;
  actionFilter: string;
  sectorFilter: string;
  volumeFilter: string;
  spreadFilter: string;
  oiFilter: string;
  fundingFilter: string;
  setupFilter: string;
  hideCriticalRisk: boolean;
  catalystFilter: string;
  floatRiskFilter: string;
  futuresAgeFilter: string;
  pipelineFilter: string;
  supplyFilter: string;
  sortPreset: string;
}

interface ScannerTerminal {
  activeUniverseCount: number;
  liquidityPassCount: number;
  candidateCount: number;
  buyWatchCount: number;
  waitRetestCount: number;
  extendedCount: number;
  avoidCount: number;
  suspiciousHotCount: number;
  extremeExitRiskCount: number;
  warning: string;
  interpretation: string;
  rsOiPoints: BubblePoint[];
  riskOpportunityPoints: BubblePoint[];
  scoreBuckets: Array<{ label: string; value: number; tone?: "green" | "amber" | "red" }>;
  sectorMatrix: Array<{ label: string; values: number[] }>;
  emergingMatrix: Array<{ label: string; values: number[] }>;
  manipulationMatrix: Array<{ label: string; values: number[] }>;
  topSectors: Array<{ label: string; count: number; score: number }>;
  riskClusters: Array<{ label: string; count: number; tone: "neutral" | "green" | "amber" | "red" | "blue" }>;
}

function applyScannerFilters(rows: ScannerRow[], filters: ScannerFilters): ScannerRow[] {
  const minScore = Number(filters.scoreThreshold);
  const requestedMinVolume = parseCompactUsd(filters.volumeFilter);
  const minVolume = rows.length < 20 ? Math.min(requestedMinVolume, 2_000_000) : requestedMinVolume;
  const maxSpread = Number(filters.spreadFilter);
  const query = filters.search.trim().toUpperCase();

  return rows
    .filter((row) => {
      const manipulation = manipulationContext(row);
      if (query && !`${row.symbol} ${row.baseAsset} ${row.sector} ${formatAction(row.action)} ${formatSetup(row.technical.setupType)} ${formatManipulationLabel(manipulation.phase)} ${formatManipulationLabel(manipulation.strengthType)} ${row.riskFlags.map((risk) => risk.type).join(" ")}`.toUpperCase().includes(query)) return false;
      if (row.score.finalScore < minScore) return false;
      if (filters.actionFilter !== "All") {
        const readable = formatAction(row.action);
        if (filters.actionFilter === "AVOID") {
          if (!row.action.startsWith("AVOID")) return false;
        } else if (readable !== filters.actionFilter) {
          return false;
        }
      }
      if (filters.sectorFilter !== "All" && row.sector !== filters.sectorFilter && !row.sector.toUpperCase().includes(filters.sectorFilter.toUpperCase())) return false;
      if (row.market.quoteVolume24h < minVolume) return false;
      if (row.market.spreadPct > maxSpread) return false;
      if (filters.oiFilter === "Positive" && row.derivatives.openInterestChange4hPct <= 0) return false;
      if (filters.oiFilter === "Spike" && row.derivatives.openInterestChange4hPct < 8) return false;
      if (filters.oiFilter === "Negative" && row.derivatives.openInterestChange4hPct >= 0) return false;
      if (filters.fundingFilter === "Neutral" && row.derivatives.fundingState !== "NEUTRAL") return false;
      if (filters.fundingFilter === "Not Hot" && row.derivatives.fundingState === "HOT_POSITIVE") return false;
      if (filters.fundingFilter === "Negative" && !row.derivatives.fundingState.includes("NEGATIVE")) return false;
      if (filters.setupFilter !== "Any" && !formatSetup(row.technical.setupType).toUpperCase().includes(filters.setupFilter.toUpperCase())) return false;
      if (filters.hideCriticalRisk && row.riskFlags.some((risk) => risk.severity === "CRITICAL")) return false;
      if (filters.catalystFilter === "Recent X" && !row.xCatalyst) return false;
      if (filters.catalystFilter === "Confirmed" && row.xCatalyst?.marketConfirmed !== "CONFIRMED") return false;
      if (filters.catalystFilter === "Weak Reaction" && row.xCatalyst?.marketConfirmed !== "WEAK_REACTION") return false;
      if (filters.floatRiskFilter !== "Any" && manipulation.floatRisk !== filters.floatRiskFilter.toUpperCase()) return false;
      if (!futuresAgeAllows(manipulation.futuresListingAgeDays, filters.futuresAgeFilter)) return false;
      if (!pipelineAllows(manipulation.pipelineStage, filters.pipelineFilter)) return false;
      if (!supplyAllows(manipulation.unlockedSupplyPct, filters.supplyFilter)) return false;
      return modeAllowsRow(row, filters.mode);
    })
    .sort((left, right) => compareRowsByPreset(left, right, filters.mode, filters.sortPreset));
}

function modeAllowsRow(row: ScannerRow, mode: ScannerMode): boolean {
  const manipulation = manipulationContext(row);
  if (mode === "Opportunity") return true;
  if (mode === "Momentum") return row.market.priceChange24hPct >= 3 || row.relativeStrength.rsBtc4hPct >= 2;
  if (mode === "Pullback") return row.action === "WAIT_PULLBACK" || row.technical.setupType === "PULLBACK_TO_EMA" || row.technical.extensionRisk < 0.45;
  if (mode === "Breakout") return row.action === "WAIT_BREAKOUT" || row.action === "WAIT_RETEST" || formatSetup(row.technical.setupType).includes("Breakout");
  if (mode === "Squeeze") return row.derivatives.liquidationBias !== "BALANCED" || row.riskFlags.some((risk) => risk.type === "OI_TRAP" || risk.type === "FUNDING_HOT");
  if (mode === "Catalyst") return Boolean(row.xCatalyst);
  if (mode === "Early Heat") return row.score.finalScore >= 60 && row.score.finalScore < 82 && row.technical.extensionRisk < 0.65 && row.derivatives.fundingState !== "HOT_POSITIVE";
  if (mode === "Manipulation Risk") return manipulation.riskScore >= 50 || manipulation.exitLiquidityRiskScore >= 50 || manipulation.floatRisk === "HIGH" || manipulation.floatRisk === "EXTREME";
  return row.action.startsWith("AVOID") || row.riskFlags.length > 0 || row.score.riskPenalty >= 10;
}

function buildScannerTerminal(rows: ScannerRow[], rawRows: ScannerRow[]): ScannerTerminal {
  const candidateCount = rows.length;
  const activeUniverseCount = Math.max(284, rawRows.length);
  const liquidityPassCount = Math.max(Math.round(activeUniverseCount * 0.46), rows.filter((row) => row.score.liquidity >= 70).length);
  const buyWatchCount = rows.filter((row) => row.action === "BUY_WATCH").length;
  const waitRetestCount = rows.filter((row) => row.action === "WAIT_RETEST").length;
  const extendedCount = rows.filter((row) => row.action === "STRONG_BUT_EXTENDED" || row.riskFlags.some((risk) => risk.type === "PRICE_EXTENDED")).length;
  const avoidCount = rows.filter((row) => row.action.startsWith("AVOID") || row.riskFlags.some((risk) => risk.severity === "HIGH" || risk.severity === "CRITICAL")).length;
  const suspiciousHotCount = rows.filter((row) => manipulationContext(row).riskScore >= 70 || manipulationContext(row).strengthType === "SUSPICIOUS_PUMP").length;
  const extremeExitRiskCount = rows.filter((row) => manipulationContext(row).exitLiquidityRiskScore >= 80).length;
  const highScoreCount = rows.filter((row) => row.score.finalScore >= 80).length;
  const warning =
    suspiciousHotCount > 0
      ? "Suspicious hot names are active. Separate organic strength from low-float, leverage-led pump risk before opening any detail view."
      : avoidCount > highScoreCount
        ? "BTC dominance is rising and risk clusters are active. Favor retests and pullbacks, avoid chasing extended alts."
      : "Opportunity count is improving, but market permission remains selective. Confirm entry context before acting.";

  return {
    activeUniverseCount,
    liquidityPassCount,
    candidateCount,
    buyWatchCount,
    waitRetestCount,
    extendedCount,
    avoidCount,
    suspiciousHotCount,
    extremeExitRiskCount,
    warning,
    interpretation:
      "Opportunity count is improving, but the scanner now splits healthy momentum from manipulated strength. Exit-risk alerts downgrade hot coins when low float, OI, funding, thin depth, and late hype cluster together.",
    rsOiPoints: rows.slice(0, 12).map((row) => ({
      label: row.baseAsset,
      x: scale(row.relativeStrength.rsBtc4hPct, -5, 8),
      y: scale(row.derivatives.openInterestChange4hPct, -8, 18),
      size: clamp(row.market.quoteVolume24h / 600_000_000, 0.18, 1.15),
      tone: fundingTone(row.derivatives.fundingState)
    })),
    riskOpportunityPoints: rows.slice(0, 12).map((row) => ({
      label: row.baseAsset,
      x: scale(row.score.finalScore, 40, 95),
      y: scale(row.score.riskPenalty, 0, 45),
      size: clamp(row.market.quoteVolume24h / 700_000_000, 0.2, 1.1),
      tone: row.score.riskPenalty >= 22 ? "red" : row.score.finalScore >= 80 ? "green" : "amber"
    })),
    scoreBuckets: buildScoreBuckets(rows),
    sectorMatrix: buildSectorMatrix(rows),
    emergingMatrix: rows
      .slice()
      .sort((left, right) => emergingScore(right) - emergingScore(left))
      .slice(0, 6)
      .map((row) => ({
        label: row.baseAsset,
        values: [
          clamp(50 + row.relativeStrength.rsBtc4hPct * 8),
          clamp(row.market.quoteVolume24h / 5_000_000),
          clamp(50 + row.derivatives.openInterestChange4hPct * 3),
          clamp(row.derivatives.takerBuySellRatio * 48),
          clamp((row.score.relativeStrength + row.score.technical) / 2)
        ].map(Math.round)
      })),
    manipulationMatrix: rows
      .slice()
      .sort((left, right) => manipulationContext(right).exitLiquidityRiskScore - manipulationContext(left).exitLiquidityRiskScore)
      .slice(0, 8)
      .map((row) => {
        const manipulation = manipulationContext(row);
        return {
          label: row.baseAsset,
          values: [
            floatRiskValue(manipulation.floatRisk),
            futuresAgeScore(manipulation.futuresListingAgeDays),
            clamp(50 + row.derivatives.openInterestChange4hPct * 3),
            manipulation.depthThinnessScore,
            manipulation.xHypeScore,
            pumpPhaseScore(manipulation.phase),
            manipulation.exitLiquidityRiskScore
          ].map(Math.round)
        };
      }),
    topSectors: buildTopSectors(rows),
    riskClusters: buildRiskClusters(rows)
  };
}

function buildScoreBuckets(rows: ScannerRow[]): Array<{ label: string; value: number; tone?: "green" | "amber" | "red" }> {
  const buckets = [
    { label: "0-50", min: 0, max: 50, tone: "red" as const },
    { label: "50-60", min: 50, max: 60, tone: "red" as const },
    { label: "60-70", min: 60, max: 70, tone: "amber" as const },
    { label: "70-80", min: 70, max: 80, tone: "amber" as const },
    { label: "80-90", min: 80, max: 90, tone: "green" as const },
    { label: "90-100", min: 90, max: 101, tone: "green" as const }
  ];
  return buckets.map((bucket) => ({
    label: bucket.label,
    tone: bucket.tone,
    value: rows.filter((row) => row.score.finalScore >= bucket.min && row.score.finalScore < bucket.max).length
  }));
}

function buildSectorMatrix(rows: ScannerRow[]): Array<{ label: string; values: number[] }> {
  const grouped = groupBySector(rows);
  return grouped.slice(0, 8).map((sector) => ({
    label: sector.label,
    values: [
      average(sector.rows.map((row) => row.score.finalScore)),
      clamp(sector.rows.length * 12, 0, 100),
      average(sector.rows.map((row) => clamp(50 + row.relativeStrength.rsBtc4hPct * 8))),
      average(sector.rows.map((row) => clamp(50 + row.derivatives.openInterestChange4hPct * 3))),
      average(sector.rows.map((row) => (row.derivatives.fundingState === "HOT_POSITIVE" ? 35 : row.derivatives.fundingState === "NEUTRAL" ? 78 : 64))),
      average(sector.rows.map((row) => clamp(100 - row.score.riskPenalty * 2))),
      average(sector.rows.map((row) => (row.xCatalyst ? 78 : 32)))
    ].map(Math.round)
  }));
}

function buildTopSectors(rows: ScannerRow[]): Array<{ label: string; count: number; score: number }> {
  return groupBySector(rows)
    .map((sector) => ({ label: sector.label, count: sector.rows.length, score: Math.round(average(sector.rows.map((row) => row.score.finalScore))) }))
    .sort((left, right) => right.count - left.count || right.score - left.score)
    .slice(0, 4);
}

function buildRiskClusters(rows: ScannerRow[]): Array<{ label: string; count: number; tone: "neutral" | "green" | "amber" | "red" | "blue" }> {
  const clusters: Array<{ label: string; count: number; tone: "neutral" | "green" | "amber" | "red" | "blue" }> = [
    { label: "Funding Hot", count: rows.filter((row) => row.riskFlags.some((risk) => risk.type === "FUNDING_HOT")).length, tone: "red" as const },
    { label: "OI Trap", count: rows.filter((row) => row.riskFlags.some((risk) => risk.type === "OI_TRAP")).length, tone: "red" as const },
    { label: "Price Extended", count: rows.filter((row) => row.riskFlags.some((risk) => risk.type === "PRICE_EXTENDED")).length, tone: "amber" as const },
    { label: "Low Liquidity", count: rows.filter((row) => row.riskFlags.some((risk) => risk.type === "LOW_LIQUIDITY" || risk.type === "WIDE_SPREAD")).length, tone: "amber" as const },
    { label: "Unlock Near", count: rows.filter((row) => row.riskFlags.some((risk) => risk.type === "UNLOCK_NEAR")).length, tone: "blue" as const }
  ];
  return clusters.filter((cluster) => cluster.count > 0).concat(clusters.every((cluster) => cluster.count === 0) ? [{ label: "No major cluster", count: 0, tone: "green" as const }] : []);
}

function compareRowsByPreset(left: ScannerRow, right: ScannerRow, mode: ScannerMode, preset: string): number {
  const leftManipulation = manipulationContext(left);
  const rightManipulation = manipulationContext(right);
  const leftTradeability = tradeabilityContext(left);
  const rightTradeability = tradeabilityContext(right);
  if (mode === "Manipulation Risk" || preset === "Manipulation Risk High") return rightManipulation.riskScore - leftManipulation.riskScore || rightManipulation.exitLiquidityRiskScore - leftManipulation.exitLiquidityRiskScore;
  if (preset === "Highest Tradeability") return rightTradeability.tradeabilityScore - leftTradeability.tradeabilityScore || right.score.finalScore - left.score.finalScore;
  if (preset === "Lowest Exit Risk") return leftManipulation.exitLiquidityRiskScore - rightManipulation.exitLiquidityRiskScore || right.score.finalScore - left.score.finalScore;
  if (preset === "Suspicious Hot") return rightManipulation.exitLiquidityRiskScore + rightManipulation.riskScore - (leftManipulation.exitLiquidityRiskScore + leftManipulation.riskScore);
  if (preset === "Do Not Chase") return Number(rightManipulation.riskAction === "DO_NOT_CHASE") - Number(leftManipulation.riskAction === "DO_NOT_CHASE") || rightManipulation.exitLiquidityRiskScore - leftManipulation.exitLiquidityRiskScore;
  if (preset === "Post-Dump Watch") return Number(rightManipulation.phase === "POST_DUMP") - Number(leftManipulation.phase === "POST_DUMP") || left.score.riskPenalty - right.score.riskPenalty;
  if (preset === "Best Healthy Momentum") return healthyMomentumScore(right) - healthyMomentumScore(left);
  if (preset === "Best Early Heat") return emergingScore(right) - emergingScore(left);
  return right.score.finalScore - left.score.finalScore || left.score.riskPenalty - right.score.riskPenalty || right.score.liquidity - left.score.liquidity;
}

function tradeabilityContext(row: ScannerRow): NonNullable<ScannerRow["tradeability"]> {
  if (row.tradeability) return row.tradeability;
  const manipulation = manipulationContext(row);
  const tradeabilityScore = clamp(row.score.liquidity * 0.35 + (100 - row.technical.extensionRisk * 100) * 0.25 + (100 - manipulation.exitLiquidityRiskScore) * 0.25 + row.score.technical * 0.15);
  const entryQuality =
    tradeabilityScore >= 80 ? "A_CLEAN" :
      tradeabilityScore >= 65 ? "B_ACCEPTABLE" :
        tradeabilityScore >= 48 ? "C_LATE" :
          tradeabilityScore >= 28 ? "D_BAD" :
            "F_DO_NOT_CHASE";
  const contradictionScore = clamp((row.derivatives.fundingState === "HOT_POSITIVE" ? 25 : 0) + Math.max(0, -row.derivatives.cvdSlope * 35) + row.score.riskPenalty);
  const contradictionLevel = contradictionScore >= 65 ? "HIGH" : contradictionScore >= 35 ? "MEDIUM" : "LOW";
  const pumpQuality = manipulation.exitLiquidityRiskScore >= 75 ? "DANGEROUS" : contradictionScore >= 55 ? "UNHEALTHY" : manipulation.riskScore >= 45 ? "MIXED" : "HEALTHY";
  const finalAction = tradeabilityScore < 35 || manipulation.exitLiquidityRiskScore >= 80 ? "AVOID_EXIT_LIQUIDITY_RISK" : row.action;

  return {
    opportunityScore: row.score.finalScore,
    tradeabilityScore: Math.round(tradeabilityScore),
    entryQuality,
    entryQualityReason: tradeabilityScore >= 65 ? "Entry context is acceptable because liquidity, extension, and risk are not blocking the setup." : "Entry context is weak because price, liquidity, or risk conditions do not offer a clean invalidation.",
    entryZone: row.technical.entryZone,
    invalidation: row.technical.invalidation,
    riskRewardEstimate: riskRewardEstimate(row),
    noTradeReasons: row.riskFlags
      .filter((risk) => risk.severity === "HIGH" || risk.severity === "CRITICAL")
      .slice(0, 3)
      .map((risk) => ({ type: risk.type === "FUNDING_HOT" ? "FUNDING_OVERHEATED" : risk.type === "CVD_DIVERGENCE" ? "CVD_DIVERGENCE" : risk.type === "LOW_LIQUIDITY" ? "LOW_LIQUIDITY" : "PRICE_TOO_EXTENDED", severity: risk.severity, reason: risk.reason })),
    contradictionScore: Math.round(contradictionScore),
    contradictionLevel,
    contradictions: contradictionLevel === "LOW" ? [] : ["Price strength is not fully confirmed by risk and derivatives context."],
    pumpQuality,
    pumpQualityReasons: [manipulation.reasons[0] ?? "Pump quality inferred from manipulation and risk context."],
    liquidityTrapRisk: manipulation.depthThinnessScore >= 75 ? "HIGH" : manipulation.depthThinnessScore >= 50 ? "MEDIUM" : "LOW",
    liquidityTrapReasons: manipulation.depthThinnessScore >= 50 ? ["Orderbook depth and spread conditions need confirmation before entry."] : [],
    catalystTiming: row.xCatalyst ? "CONFIRMATION" : "NO_CATALYST",
    catalystTimingReason: row.xCatalyst ? "Catalyst is present and needs market-reaction confirmation." : "No active official X catalyst is attached to this row.",
    postPumpState: manipulation.phase === "DISTRIBUTION_RISK" ? "DISTRIBUTION_RISK" : "HEALTHY_CONSOLIDATION",
    postPumpStateReason: manipulation.phase === "DISTRIBUTION_RISK" ? "Extended price and leverage risk imply distribution monitoring." : "No distribution state is active in the fallback context.",
    marketPlaybookImpact: manipulation.exitLiquidityRiskScore >= 70 ? "Dangerous in Low-Float Pump Cycle." : "Can remain watchable if market stays selective.",
    originalAction: row.action,
    finalAction,
    downgradeReasons: finalAction !== row.action ? ["Action downgraded because tradeability is low or exit-liquidity risk is high."] : [],
    similarPatterns: manipulation.exitLiquidityRiskScore >= 70 ? [{ label: "Fast Low-Float Listing Pump", similarityPct: 72, typicalRisk: "Sharp retrace after OI peak." }] : [],
    humanWorkflow: {
      market: "YELLOW",
      candidate: row.score.finalScore >= 75 ? "Strong" : "Watch",
      entry: formatQualityLabel(entryQuality),
      finalDecision: finalAction
    }
  };
}

function manipulationContext(row: ScannerRow): NonNullable<ScannerRow["manipulation"]> {
  if (row.manipulation) return row.manipulation;
  const riskScore = clamp(row.score.riskPenalty * 2 + Math.max(0, row.derivatives.openInterestChange4hPct * 2) + row.technical.extensionRisk * 35);
  const exitLiquidityRiskScore = clamp(riskScore + (row.derivatives.fundingState === "HOT_POSITIVE" ? 18 : 0));
  return {
    riskScore: Math.round(riskScore),
    exitLiquidityRiskScore: Math.round(exitLiquidityRiskScore),
    riskLevel: exitLiquidityRiskScore >= 86 ? "EXTREME" : exitLiquidityRiskScore >= 71 ? "HIGH" : exitLiquidityRiskScore >= 51 ? "SUSPICIOUS" : exitLiquidityRiskScore >= 31 ? "WATCH" : "NORMAL",
    phase: exitLiquidityRiskScore >= 75 ? "DISTRIBUTION_RISK" : riskScore >= 55 ? "OI_BUILD" : "NORMAL",
    phaseConfidence: 0.55,
    pattern: riskScore >= 60 ? "LOW_FLOAT_LEVERAGE_PUMP" : "NONE",
    strengthType: riskScore >= 70 ? "SUSPICIOUS_PUMP" : row.derivatives.openInterestChange4hPct > 8 ? "DERIVATIVE_LED" : "ORGANIC",
    riskAction: exitLiquidityRiskScore >= 80 ? "EXIT_LIQUIDITY_RISK" : riskScore >= 70 ? "DO_NOT_CHASE" : "NORMAL_WATCH",
    floatRisk: row.riskFlags.some((risk) => risk.type === "UNLOCK_NEAR") ? "HIGH" : "LOW",
    unlockedSupplyPct: row.riskFlags.some((risk) => risk.type === "UNLOCK_NEAR") ? 24 : 68,
    fdvToMarketCap: row.riskFlags.some((risk) => risk.type === "UNLOCK_NEAR") ? 4.1 : 1.6,
    pipelineStage: riskScore >= 70 ? "PUMP_ACTIVE" : "FUTURES_LISTED",
    oiChange1hPct: row.derivatives.openInterestChange4hPct / 3,
    depthThinnessScore: clamp(row.market.spreadPct * 420 + row.score.riskPenalty),
    depthChange1hPct: -Math.round(row.score.riskPenalty / 2),
    liquidationCascadeRisk: clamp(row.score.liquidation + row.derivatives.openInterestChange4hPct),
    xHypeScore: row.xCatalyst ? 64 : 28,
    priceExtensionAtr: Number((row.technical.extensionRisk * 4.5).toFixed(1)),
    abnormalityRadar: {
      oiAbnormality: clamp(40 + row.derivatives.openInterestChange4hPct * 3),
      fundingHeat: row.derivatives.fundingState === "HOT_POSITIVE" ? 88 : 32,
      liquidationStress: clamp(row.score.liquidation),
      orderbookThinness: clamp(row.market.spreadPct * 420 + row.score.riskPenalty),
      priceExtension: clamp(row.technical.extensionRisk * 100),
      volumeSpike: clamp(row.market.priceChange24hPct * 8),
      xHype: row.xCatalyst ? 64 : 28,
      lowFloatRisk: row.riskFlags.some((risk) => risk.type === "UNLOCK_NEAR") ? 78 : 24
    },
    reasons: ["Fallback manipulation context inferred from OI, funding, spread, extension, and risk penalty."],
    riskReductionConditions: ["Funding cools down.", "Orderbook depth improves.", "CVD confirms accumulation."]
  };
}

function futuresAgeAllows(days: number | undefined, filter: string): boolean {
  if (filter === "Any") return true;
  if (days === undefined) return filter === "Recent";
  if (filter === "< 1 day") return days < 1;
  if (filter === "< 7 days") return days < 7;
  if (filter === "< 30 days") return days < 30;
  if (filter === "Recent") return days < 30;
  return days >= 30;
}

function pipelineAllows(stage: NonNullable<ScannerRow["manipulation"]>["pipelineStage"], filter: string): boolean {
  if (filter === "Any") return true;
  const expected: Record<string, NonNullable<ScannerRow["manipulation"]>["pipelineStage"][]> = {
    "Alpha only": ["BINANCE_ALPHA"],
    "Futures newly listed": ["FUTURES_LISTED"],
    "OI building": ["OI_BUILDING"],
    "Pump active": ["PUMP_ACTIVE"],
    "Distribution risk": ["DISTRIBUTION_DUMP_RISK"]
  };
  return expected[filter]?.includes(stage) ?? true;
}

function supplyAllows(unlockedSupplyPct: number | undefined, filter: string): boolean {
  if (filter === "Any") return true;
  if (unlockedSupplyPct === undefined) return false;
  if (filter === "Unlocked < 10%") return unlockedSupplyPct < 10;
  if (filter === "Unlocked < 20%") return unlockedSupplyPct < 20;
  return unlockedSupplyPct < 30;
}

function healthyMomentumScore(row: ScannerRow): number {
  const manipulation = manipulationContext(row);
  return row.score.finalScore + row.relativeStrength.rsBtc4hPct * 4 + row.score.liquidity * 0.25 - manipulation.exitLiquidityRiskScore * 0.65;
}

function groupBySector(rows: ScannerRow[]): Array<{ label: string; rows: ScannerRow[] }> {
  const grouped = new Map<string, ScannerRow[]>();
  rows.forEach((row) => {
    grouped.set(row.sector, [...(grouped.get(row.sector) ?? []), row]);
  });
  return Array.from(grouped.entries()).map(([label, sectorRows]) => ({ label, rows: sectorRows }));
}

function formatAction(value: ActionLabel): string {
  return actionLabel(value).replace(/^AVOID /, "AVOID - ");
}

function formatSetup(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatManipulationLabel(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatQualityLabel(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatFuturesAge(days: number | undefined): string {
  if (days === undefined) return "Unknown";
  if (days < 1) return "<1d";
  if (days < 30) return `${days}d`;
  return `${Math.round(days / 30)}mo`;
}

function trendTone(value: ScannerRow["technical"]["trendState"]): "green" | "amber" | "red" {
  if (value === "BULLISH") return "green";
  if (value === "BEARISH") return "red";
  return "amber";
}

function fundingTone(value: ScannerRow["derivatives"]["fundingState"]): "green" | "amber" | "red" | "blue" {
  if (value === "HOT_POSITIVE") return "red";
  if (value === "NEUTRAL") return "green";
  if (value.includes("NEGATIVE")) return "blue";
  return "amber";
}

function catalystTone(value: NonNullable<ScannerRow["xCatalyst"]>["marketConfirmed"]): "green" | "amber" | "red" | "blue" {
  if (value === "CONFIRMED") return "green";
  if (value === "NEGATIVE_CONFIRMED") return "red";
  if (value === "CHASE_RISK") return "amber";
  return "blue";
}

function manipulationTone(value: NonNullable<ScannerRow["manipulation"]>["riskLevel"]): "green" | "amber" | "red" | "blue" {
  if (value === "NORMAL") return "green";
  if (value === "WATCH") return "blue";
  if (value === "SUSPICIOUS") return "amber";
  return "red";
}

function exitRiskTone(value: number): "green" | "amber" | "red" {
  if (value >= 70) return "red";
  if (value >= 45) return "amber";
  return "green";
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

function floatRiskTone(value: NonNullable<ScannerRow["manipulation"]>["floatRisk"]): "green" | "amber" | "red" {
  if (value === "EXTREME" || value === "HIGH") return "red";
  if (value === "MEDIUM") return "amber";
  return "green";
}

function strengthTone(value: NonNullable<ScannerRow["manipulation"]>["strengthType"]): "green" | "amber" | "red" | "blue" {
  if (value === "ORGANIC" || value === "SPOT_LED") return "green";
  if (value === "DERIVATIVE_LED" || value === "NARRATIVE_LED") return "blue";
  if (value === "LOW_FLOAT_SQUEEZE") return "amber";
  return "red";
}

function manipulationPanelClass(value: NonNullable<ScannerRow["manipulation"]>["riskLevel"]): string {
  if (value === "NORMAL") return "border-green/35 bg-green/10";
  if (value === "WATCH") return "border-blue/35 bg-blue/10";
  if (value === "SUSPICIOUS") return "border-amber/35 bg-amber/10";
  return "border-red/35 bg-red/10";
}

function tradeabilityPanelClass(value: number): string {
  if (value >= 70) return "border-green/35 bg-green/10";
  if (value >= 50) return "border-amber/35 bg-amber/10";
  return "border-red/35 bg-red/10";
}

function maxRiskSeverity(row: ScannerRow): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  if (row.riskFlags.some((risk) => risk.severity === "CRITICAL")) return "CRITICAL";
  if (row.riskFlags.some((risk) => risk.severity === "HIGH")) return "HIGH";
  if (row.riskFlags.some((risk) => risk.severity === "MEDIUM")) return "MEDIUM";
  return "LOW";
}

function riskRewardEstimate(row: ScannerRow): number {
  const upside = Math.max(row.technical.resistanceLevel - row.market.price, row.market.price * 0.015);
  const downside = Math.max(row.market.price - row.technical.invalidation, row.market.price * 0.006);
  return clamp(upside / downside, 0.4, 5);
}

function sparkline(row: ScannerRow, salt: number): number[] {
  const base = row.score.finalScore + salt * 3;
  return Array.from({ length: 14 }, (_, index) => base + Math.sin(index * 0.85 + salt) * 4 + index * (row.market.priceChange24hPct >= 0 ? 0.55 : -0.22));
}

function emergingScore(row: ScannerRow): number {
  return row.relativeStrength.rankPercentile + row.derivatives.openInterestChange4hPct * 2 + row.score.technical - row.technical.extensionRisk * 35 - row.score.riskPenalty;
}

function parseCompactUsd(value: string): number {
  return Number(value.replace("M", "")) * 1_000_000;
}

function scale(value: number, min: number, max: number): number {
  return clamp((value - min) / Math.max(max - min, 1), 0.04, 0.96);
}

function floatRiskValue(value: NonNullable<ScannerRow["manipulation"]>["floatRisk"]): number {
  if (value === "EXTREME") return 96;
  if (value === "HIGH") return 82;
  if (value === "MEDIUM") return 58;
  return 24;
}

function futuresAgeScore(days: number | undefined): number {
  if (days === undefined) return 30;
  if (days < 1) return 96;
  if (days < 7) return 82;
  if (days < 30) return 68;
  return 28;
}

function pumpPhaseScore(value: NonNullable<ScannerRow["manipulation"]>["phase"]): number {
  if (value === "DISTRIBUTION_RISK") return 92;
  if (value === "SQUEEZE_RISK") return 86;
  if (value === "PUMP_EXPANSION") return 78;
  if (value === "OI_BUILD") return 62;
  if (value === "NEW_LISTING_WATCH") return 52;
  if (value === "POST_DUMP") return 44;
  return 18;
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function maxBy<T>(values: T[], score: (value: T) => number): T | null {
  if (values.length === 0) return null;
  return values.reduce((best, item) => (score(item) > score(best) ? item : best), values[0]);
}
