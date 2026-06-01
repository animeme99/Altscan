import { Badge, cn } from "@altintel/ui";
import type { CandlestickData, HistogramData, IChartApi, LineData, UTCTimestamp } from "lightweight-charts";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef } from "react";

export interface HeatmapCell {
  label: string;
  value: number;
}

export interface HeatmapRow {
  label: string;
  cells: HeatmapCell[];
}

export interface BubblePoint {
  label: string;
  x: number;
  y: number;
  size: number;
  tone?: "green" | "amber" | "red" | "blue";
}

export interface TreemapItem {
  label: string;
  value: number;
  detail: string;
  tone?: "green" | "amber" | "red" | "neutral";
}

export function TerminalPanel({
  title,
  action,
  id,
  className,
  children
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("min-w-0 overflow-hidden rounded-[8px] border border-border bg-panel shadow-panel", className)}>
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal text-foreground">{title}</h2>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="min-w-0 p-4">{children}</div>
    </section>
  );
}

export function TerminalMetric({
  label,
  value,
  detail,
  tone = "neutral"
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "neutral" | "green" | "amber" | "red" | "blue";
}) {
  const toneClass = {
    neutral: "text-foreground",
    green: "text-green",
    amber: "text-amber",
    red: "text-red",
    blue: "text-blue"
  }[tone];
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className={cn("mt-1 font-mono text-lg font-semibold tabular-nums", toneClass)}>{value}</div>
      {detail ? <div className="mt-1 text-xs leading-5 text-muted">{detail}</div> : null}
    </div>
  );
}

export function BtcLightweightChart({ price }: { price: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartData = useMemo(() => buildBtcChartData(price), [price]);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    let chart: IChartApi | null = null;
    let disposed = false;

    void import("lightweight-charts").then(({ CandlestickSeries, ColorType, HistogramSeries, LineSeries, createChart }) => {
      if (disposed) return;
      chart = createChart(container, {
        height: Math.max(220, container.clientHeight),
        autoSize: true,
        layout: {
          background: { type: ColorType.Solid, color: "transparent" },
          textColor: "#a29d91"
        },
        grid: {
          vertLines: { color: "rgba(243,240,232,0.06)" },
          horzLines: { color: "rgba(243,240,232,0.06)" }
        },
        rightPriceScale: {
          borderColor: "rgba(243,240,232,0.12)"
        },
        timeScale: {
          borderColor: "rgba(243,240,232,0.12)",
          timeVisible: true,
          secondsVisible: false
        },
        crosshair: {
          vertLine: { color: "rgba(233,196,106,0.45)" },
          horzLine: { color: "rgba(233,196,106,0.45)" }
        }
      });

      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: "#7bd88f",
        downColor: "#ff6b5f",
        borderUpColor: "#7bd88f",
        borderDownColor: "#ff6b5f",
        wickUpColor: "#7bd88f",
        wickDownColor: "#ff6b5f",
        priceLineColor: "#e9c46a"
      });
      candleSeries.setData(chartData.candles);
      candleSeries.createPriceLine({
        price: price * 0.982,
        color: "rgba(123,216,143,0.65)",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: "Support"
      });
      candleSeries.createPriceLine({
        price: price * 1.018,
        color: "rgba(255,107,95,0.65)",
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: "Resistance"
      });

      const ema20 = chart.addSeries(LineSeries, { color: "#e9c46a", lineWidth: 1, priceLineVisible: false });
      ema20.setData(chartData.ema20);
      const ema50 = chart.addSeries(LineSeries, { color: "#8ab4f8", lineWidth: 1, priceLineVisible: false });
      ema50.setData(chartData.ema50);
      const volume = chart.addSeries(HistogramSeries, {
        color: "rgba(162,157,145,0.32)",
        priceScaleId: "volume",
        priceLineVisible: false
      });
      volume.setData(chartData.volume);
      chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.78, bottom: 0 } });
      chart.timeScale().fitContent();
    });

    return () => {
      disposed = true;
      chart?.remove();
    };
  }, [chartData, price]);

  return <div ref={containerRef} className="h-[220px] overflow-hidden rounded-[8px] border border-border bg-surface md:h-[280px]" />;
}

export function LinePanel({ series, tone = "green", height = 120 }: { series: number[]; tone?: "green" | "amber" | "red" | "blue"; height?: number }) {
  const color = { green: "#7bd88f", amber: "#e9c46a", red: "#ff6b5f", blue: "#8ab4f8" }[tone];
  const path = buildLinePath(series, 360, height - 12, 6);
  const areaPath = `${path} L 360 ${height - 6} L 0 ${height - 6} Z`;
  return (
    <svg viewBox={`0 0 360 ${height}`} className="h-full min-h-28 w-full rounded-[8px] border border-border bg-surface">
      <path d={areaPath} fill={color} opacity="0.08" />
      <path d={path} fill="none" stroke={color} strokeWidth="2" />
      <path d="M0 86 H360 M0 44 H360" stroke="rgba(243,240,232,0.06)" />
    </svg>
  );
}

export function BarPanel({ values, positiveColor = "#7bd88f", negativeColor = "#ff6b5f" }: { values: number[]; positiveColor?: string; negativeColor?: string }) {
  const max = Math.max(...values.map(Math.abs), 1);
  return (
    <div className="flex h-28 items-end gap-1 rounded-[8px] border border-border bg-surface p-3">
      {values.map((value, index) => (
        <div key={`${value}-${index}`} className="flex flex-1 items-end justify-center">
          <div
            className="w-full rounded-t-[3px]"
            style={{
              height: `${Math.max(8, (Math.abs(value) / max) * 88)}%`,
              background: value >= 0 ? positiveColor : negativeColor,
              opacity: 0.35 + (Math.abs(value) / max) * 0.55
            }}
          />
        </div>
      ))}
    </div>
  );
}

export function RadialGauge({ value, label, detail }: { value: number; label: string; detail: string }) {
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div className="flex min-h-32 items-center gap-4 rounded-[8px] border border-border bg-surface p-4">
      <div
        className="flex size-24 shrink-0 items-center justify-center rounded-full"
        style={{ background: `conic-gradient(#e9c46a 0 ${bounded}%, rgba(243,240,232,0.08) ${bounded}% 100%)` }}
      >
        <div className="flex size-16 flex-col items-center justify-center rounded-full bg-panel">
          <span className="font-mono text-xl font-semibold text-foreground">{bounded}</span>
          <span className="text-[10px] uppercase text-muted">score</span>
        </div>
      </div>
      <div>
        <div className="text-sm font-semibold uppercase text-foreground">{label}</div>
        <p className="mt-2 text-sm leading-5 text-muted">{detail}</p>
      </div>
    </div>
  );
}

export function Heatmap({ rows }: { rows: HeatmapRow[] }) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-[8px] border border-border bg-surface">
      {rows.map((row) => (
        <div key={row.label} className="grid min-w-[396px] grid-cols-[72px_repeat(6,minmax(54px,1fr))] border-b border-border last:border-b-0">
          <div className="flex items-center border-r border-border px-2 py-2 font-mono text-xs text-muted">{row.label}</div>
          {row.cells.map((cell) => (
            <div key={`${row.label}-${cell.label}`} className="min-h-11 border-r border-border p-1 last:border-r-0" title={`${cell.label}: ${cell.value}`}>
              <div className="flex h-full items-center justify-center rounded-[4px] text-[10px] font-medium text-foreground" style={{ background: heatColor(cell.value) }}>
                {cell.value}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Treemap({ items }: { items: TreemapItem[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="flex h-64 flex-wrap gap-2 rounded-[8px] border border-border bg-surface p-2">
      {items.map((item) => (
        <div
          key={item.label}
          className={cn("flex min-w-28 flex-col justify-between rounded-[6px] border border-border p-3", treemapTone(item.tone))}
          style={{ flex: `${Math.max(0.7, item.value / total)} 1 ${Math.max(95, (item.value / total) * 310)}px` }}
        >
          <span className="text-sm font-semibold text-foreground">{item.label}</span>
          <span className="font-mono text-lg font-semibold">{item.detail}</span>
        </div>
      ))}
    </div>
  );
}

export function BubbleChart({ points, xLabel, yLabel }: { points: BubblePoint[]; xLabel: string; yLabel: string }) {
  const color = { green: "#7bd88f", amber: "#e9c46a", red: "#ff6b5f", blue: "#8ab4f8" };
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <svg viewBox="0 0 360 220" className="h-56 w-full">
        <path d="M42 18 V178 H340" stroke="rgba(243,240,232,0.16)" />
        <path d="M42 98 H340 M190 18 V178" stroke="rgba(243,240,232,0.08)" />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={42 + point.x * 298} cy={178 - point.y * 160} r={10 + point.size * 18} fill={color[point.tone ?? "green"]} opacity="0.18" />
            <circle cx={42 + point.x * 298} cy={178 - point.y * 160} r={3} fill={color[point.tone ?? "green"]} />
            <text x={48 + point.x * 298} y={174 - point.y * 160} fill="#f3f0e8" fontSize="10">
              {point.label}
            </text>
          </g>
        ))}
        <text x="42" y="207" fill="#a29d91" fontSize="10">{xLabel}</text>
        <text x="8" y="22" fill="#a29d91" fontSize="10">{yLabel}</text>
      </svg>
    </div>
  );
}

export function DistributionHistogram({ buckets }: { buckets: Array<{ label: string; value: number; tone?: "green" | "amber" | "red" }> }) {
  const max = Math.max(...buckets.map((bucket) => bucket.value), 1);
  const colors = { green: "#7bd88f", amber: "#e9c46a", red: "#ff6b5f" };
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="flex h-28 items-end gap-2">
        {buckets.map((bucket) => (
          <div key={bucket.label} className="flex flex-1 flex-col items-center gap-2">
            <div className="w-full rounded-t-[4px]" style={{ height: `${Math.max(10, (bucket.value / max) * 96)}%`, background: colors[bucket.tone ?? "amber"], opacity: 0.75 }} />
            <span className="text-center text-[10px] leading-3 text-muted">{bucket.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MomentumStrip({ labels }: { labels: Array<{ label: string; value: number }> }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-[8px] border border-border bg-surface p-2 sm:grid-cols-5">
      {labels.map((item) => (
        <div key={item.label} className="rounded-[6px] border border-border bg-panel p-2">
          <div className="text-[10px] uppercase text-muted">{item.label}</div>
          <div className="mt-2 h-1.5 rounded-full bg-surface">
            <div className="h-1.5 rounded-full bg-green" style={{ width: `${Math.max(0, Math.min(100, item.value))}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MiniSparkline({ values, tone = "green" }: { values: number[]; tone?: "green" | "amber" | "red" | "blue" }) {
  const color = { green: "#7bd88f", amber: "#e9c46a", red: "#ff6b5f", blue: "#8ab4f8" }[tone];
  return (
    <svg viewBox="0 0 120 36" className="h-9 w-28">
      <path d={buildLinePath(values, 120, 30, 3)} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export function CompactMatrix({ rows, columns }: { rows: Array<{ label: string; values: number[] }>; columns: string[] }) {
  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
      <div className="min-w-[620px]">
        <div className="grid border-b border-border text-[10px] uppercase text-muted" style={{ gridTemplateColumns: `112px repeat(${columns.length}, 1fr)` }}>
          <div className="px-3 py-2">Symbol</div>
          {columns.map((column) => (
            <div key={column} className="px-2 py-2 text-center">{column}</div>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.label} className="grid border-b border-border last:border-b-0" style={{ gridTemplateColumns: `112px repeat(${columns.length}, 1fr)` }}>
            <div className="px-3 py-2 font-mono text-xs text-foreground">{row.label}</div>
            {row.values.map((value, index) => (
              <div key={`${row.label}-${columns[index]}`} className="p-1">
                <div className="rounded-[4px] px-2 py-1 text-center text-[10px] text-foreground" style={{ background: heatColor(value) }}>{value}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function buildBtcChartData(price: number): { candles: CandlestickData[]; ema20: LineData[]; ema50: LineData[]; volume: HistogramData[] } {
  const baseTime = Math.floor(Date.now() / 1000) - 36 * 60 * 60;
  const candles: CandlestickData[] = [];
  const ema20: LineData[] = [];
  const ema50: LineData[] = [];
  const volume: HistogramData[] = [];
  let close = price * 0.965;
  for (let index = 0; index < 36; index += 1) {
    const drift = price * 0.0012;
    const wave = Math.sin(index / 2.8) * price * 0.0035;
    const open = close;
    close = price * (0.965 + index * 0.0011) + wave;
    const high = Math.max(open, close) + price * (0.002 + (index % 3) * 0.0006);
    const low = Math.min(open, close) - price * (0.002 + (index % 4) * 0.0004);
    const time = (baseTime + index * 60 * 60) as UTCTimestamp;
    candles.push({ time, open, high, low, close });
    ema20.push({ time, value: close - drift * 2 + Math.sin(index / 4) * price * 0.001 });
    ema50.push({ time, value: close - drift * 6 + Math.sin(index / 6) * price * 0.001 });
    volume.push({ time, value: 900 + index * 14 + Math.abs(Math.sin(index)) * 620, color: close >= open ? "rgba(123,216,143,0.28)" : "rgba(255,107,95,0.28)" });
  }
  return { candles, ema20, ema50, volume };
}

function buildLinePath(values: number[], width: number, height: number, padding: number): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 0.001);
  return values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width;
      const y = padding + height - ((value - min) / span) * height;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function heatColor(value: number): string {
  if (value >= 75) return "rgba(123,216,143,0.34)";
  if (value >= 55) return "rgba(233,196,106,0.28)";
  if (value >= 38) return "rgba(138,180,248,0.18)";
  return "rgba(255,107,95,0.28)";
}

function treemapTone(tone: TreemapItem["tone"]): string {
  if (tone === "green") return "bg-green/10 text-green";
  if (tone === "amber") return "bg-amber/10 text-amber";
  if (tone === "red") return "bg-red/10 text-red";
  return "bg-panel text-muted";
}
