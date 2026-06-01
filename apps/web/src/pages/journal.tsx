import type { JournalActionPerformance, JournalPatternCase, JournalReplayFrame, JournalSignal } from "@altintel/core";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, cn } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { History, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "../api/client";
import { PageHeader } from "../components/page-header";
import { LinePanel } from "../components/dashboard-visuals";
import { actionLabel, formatPct, formatUsd, timeAgo } from "../lib/format";
import { actionTone } from "../lib/tone";

const journalViews = ["Outcomes", "Quality", "Replay", "Patterns"] as const;
type JournalView = (typeof journalViews)[number];

export function JournalPage() {
  const { data } = useQuery({ queryKey: ["journal"], queryFn: api.journal });
  const signals = data?.signals ?? [];
  const [view, setView] = useState<JournalView>("Outcomes");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedSignal = signals.find((signal) => signal.id === selectedId) ?? signals[0] ?? null;
  const quality = useMemo(() => data?.quality ?? buildJournalQuality(signals), [data?.quality, signals]);
  const headlineMetrics = data?.headlineMetrics ?? [];
  const replayFrames = data?.replayFrames ?? [];
  const patternCases = data?.patternCases ?? [];
  const actionPerformance = data?.actionPerformance ?? [];
  const riskFlagPerformance = data?.riskFlagPerformance ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Journal"
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {headlineMetrics.map((metric) => (
          <JournalMetric key={metric.id} label={metric.label} value={metric.value} detail={metric.detail} tone={metric.tone} />
        ))}
      </section>

      <div className="flex gap-2 overflow-x-auto rounded-[8px] border border-border bg-panel p-2">
        {journalViews.map((item) => (
          <Button
            key={item}
            onClick={() => setView(item)}
            className={cn("h-9 shrink-0 px-3 text-xs uppercase", view === item && "border-border-strong bg-panel-strong text-green")}
          >
            {item}
          </Button>
        ))}
      </div>

      {view === "Outcomes" ? <OutcomesView signals={signals} selectedSignal={selectedSignal} onSelect={setSelectedId} /> : null}
      {view === "Quality" ? <QualityView quality={quality} actionPerformance={actionPerformance} riskFlagPerformance={riskFlagPerformance} /> : null}
      {view === "Replay" ? <ReplayView selectedSignal={selectedSignal} replayFrames={replayFrames} /> : null}
      {view === "Patterns" ? <PatternsView patternCases={patternCases} /> : null}
    </div>
  );
}

function OutcomesView({ signals, selectedSignal, onSelect }: { signals: JournalSignal[]; selectedSignal: JournalSignal | null; onSelect: (id: string) => void }) {
  return (
    <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Signal Outcomes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-border bg-surface text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3">Symbol</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Entry</th>
                  <th className="px-4 py-3">1H MFE/MAE</th>
                  <th className="px-4 py-3">4H MFE/MAE</th>
                  <th className="px-4 py-3">24H MFE/MAE</th>
                  <th className="px-4 py-3">Outcome</th>
                </tr>
              </thead>
              <tbody>
                {signals.map((signal) => (
                  <tr
                    key={signal.id}
                    onClick={() => onSelect(signal.id)}
                    className={cn("cursor-pointer border-b border-border last:border-0 hover:bg-panel-strong", selectedSignal?.id === signal.id && "bg-panel-strong")}
                  >
                    <td className="px-4 py-4">
                      <div className="font-mono font-semibold">{signal.symbol}</div>
                      <div className="mt-1 text-xs text-muted">{timeAgo(signal.timestamp)}</div>
                    </td>
                    <td className="px-4 py-4"><Badge tone={actionTone(signal.action)}>{actionLabel(signal.action)}</Badge></td>
                    <td className="px-4 py-4 font-mono">{signal.score}</td>
                    <td className="px-4 py-4 font-mono">{formatUsd(signal.entryPrice, false)}</td>
                    <td className="px-4 py-4 font-mono text-muted">{formatPct(signal.mfe1hPct)} / {formatPct(signal.mae1hPct)}</td>
                    <td className="px-4 py-4 font-mono text-muted">{formatPct(signal.mfe4hPct)} / {formatPct(signal.mae4hPct)}</td>
                    <td className="px-4 py-4 font-mono text-muted">{formatPct(signal.mfe24hPct)} / {formatPct(signal.mae24hPct)}</td>
                    <td className="px-4 py-4"><Badge tone={outcomeTone(signal.outcome)}>{signal.outcome.replaceAll("_", " ")}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 p-3 lg:hidden">
            {signals.map((signal) => (
              <button key={signal.id} type="button" onClick={() => onSelect(signal.id)} className="rounded-[8px] border border-border bg-surface p-4 text-left">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-lg font-semibold">{signal.symbol}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone={actionTone(signal.action)}>{actionLabel(signal.action)}</Badge>
                      <Badge tone={outcomeTone(signal.outcome)}>{signal.outcome.replaceAll("_", " ")}</Badge>
                    </div>
                  </div>
                  <div className="font-mono text-lg font-semibold">{signal.score}</div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted">
                  <span>1H {formatPct(signal.mfe1hPct)} / {formatPct(signal.mae1hPct)}</span>
                  <span>4H {formatPct(signal.mfe4hPct)} / {formatPct(signal.mae4hPct)}</span>
                  <span>24H {formatPct(signal.mfe24hPct)} / {formatPct(signal.mae24hPct)}</span>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <SignalDetail signal={selectedSignal} />
    </section>
  );
}

function SignalDetail({ signal }: { signal: JournalSignal | null }) {
  if (!signal) return null;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Signal Detail</CardTitle>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone="neutral">{signal.symbol}</Badge>
              <Badge tone={actionTone(signal.action)}>{actionLabel(signal.action)}</Badge>
              <Badge tone={outcomeTone(signal.outcome)}>{signal.outcome.replaceAll("_", " ")}</Badge>
            </div>
          </div>
          <Target className="h-4 w-4 text-muted" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <JournalMetric label="Entry" value={formatUsd(signal.entryPrice, false)} detail="Signal snapshot price" tone="blue" />
          <JournalMetric label="Regime" value={signal.marketRegime} detail={`${signal.macroRisk} macro risk`} tone={signal.marketRegime === "GREEN" ? "green" : "amber"} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <OutcomeCell label="1H" mfe={signal.mfe1hPct} mae={signal.mae1hPct} />
          <OutcomeCell label="4H" mfe={signal.mfe4hPct} mae={signal.mae4hPct} />
          <OutcomeCell label="24H" mfe={signal.mfe24hPct} mae={signal.mae24hPct} />
        </div>
        <div>
          <div className="mb-2 text-[10px] uppercase text-muted">Risk flags at signal</div>
          <div className="flex flex-wrap gap-1.5">
            {signal.riskFlags.map((risk) => (
              <Badge key={risk} tone={risk.includes("FUNDING") || risk.includes("EXTENDED") ? "red" : "amber"}>{risk.replaceAll("_", " ")}</Badge>
            ))}
          </div>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="text-[10px] uppercase text-muted">Outcome note</div>
          <p className="mt-2 text-sm leading-6 text-muted">{signal.notes}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function QualityView({
  quality,
  actionPerformance,
  riskFlagPerformance
}: {
  quality: ReturnType<typeof buildJournalQuality>;
  actionPerformance: JournalActionPerformance[];
  riskFlagPerformance: Array<{ label: string; scorePct: number; tone: "green" | "amber" | "red" | "blue"; note: string }>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Scanner Quality Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <JournalMetric label="BUY WATCH Avg MFE" value={formatPct(quality.buyWatchAverageMfePct)} detail="Average forward move after clean watch" tone="green" />
            <JournalMetric label="WAIT RETEST Success" value={`${quality.waitRetestSuccessRatePct}%`} detail="Retest plans that resolved cleanly" tone="green" />
            <JournalMetric label="AVOID Accuracy" value={`${quality.avoidWarningAccuracyPct}%`} detail="Warnings that avoided poor follow-through" tone="green" />
            <JournalMetric label="False Positive Rate" value={`${quality.falsePositiveRatePct}%`} detail="Risk warnings that did not break down" tone="amber" />
            <JournalMetric label="Exit Risk Drawdown" value={`-${quality.exitRiskDrawdownAvoidedPct}%`} detail="Average 24H MAE after risk > 80" tone="red" />
            <JournalMetric label="Best Risk Combo" value="Funding + CVD" detail={quality.fundingHotWarningPerformance} tone="blue" />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Action Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {actionPerformance.map((row) => (
                <div key={row.label} className="rounded-[8px] border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Badge tone={row.tone}>{row.label}</Badge>
                      <p className="mt-2 text-xs leading-5 text-muted">{row.detail}</p>
                    </div>
                    <div className="font-mono text-lg font-semibold text-foreground">{row.valuePct}%</div>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-panel">
                    <div className={cn("h-full rounded-full", row.tone === "green" ? "bg-green" : row.tone === "red" ? "bg-red" : "bg-amber")} style={{ width: `${row.valuePct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Most Useful Risk Flags</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {riskFlagPerformance.map((item, index) => (
                <div key={item.label} className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-surface p-3">
                  <div>
                    <span className="text-sm text-foreground">{item.label}</span>
                    <p className="mt-1 text-xs leading-5 text-muted">{item.note}</p>
                  </div>
                  <Badge tone={item.tone}>{index === 0 ? "Strongest" : `${item.scorePct}%`}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ReplayView({ selectedSignal, replayFrames }: { selectedSignal: JournalSignal | null; replayFrames: JournalReplayFrame[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
      <Card>
        <CardHeader>
          <CardTitle>Event Impact Replay</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-6">
            {replayFrames.map((event) => (
              <div key={event.label} className="rounded-[8px] border border-border bg-surface p-3">
                <Badge tone={event.label === "Event" ? "red" : "neutral"}>{event.label}</Badge>
                <div className="mt-3 space-y-2 text-xs">
                  <ReplayMeter label="Price" value={event.price} />
                  <ReplayMeter label="OI" value={event.openInterest} />
                  <ReplayMeter label="Funding" value={event.funding} />
                  <ReplayMeter label="Depth" value={event.depth} invert />
                </div>
                <p className="mt-3 text-xs leading-5 text-muted">{event.note}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Selected Replay Context</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-amber" />
            <span className="font-mono text-sm font-semibold">{selectedSignal?.symbol ?? "No signal"}</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted">
            Replay is designed to compare price, volume, OI, funding, CVD, liquidation, orderbook depth, and X engagement around an event window.
          </p>
          <LinePanel series={[42, 48, 63, 86, 69, 54]} tone="amber" />
        </CardContent>
      </Card>
    </div>
  );
}

function PatternsView({ patternCases }: { patternCases: JournalPatternCase[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pattern Library</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-2">
          {patternCases.map((item) => (
            <div key={item.label} className="rounded-[8px] border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-foreground">{item.label}</div>
                  <p className="mt-2 text-sm leading-6 text-muted">{item.lesson}</p>
                </div>
                <Badge tone={item.risk === "Extreme" || item.risk === "High" ? "red" : "amber"}>{item.similarityPct}%</Badge>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <JournalMetric label="Typical Risk" value={item.risk} detail={item.outcome} tone={item.risk === "Medium" ? "amber" : "red"} />
                <JournalMetric label="Use In Scanner" value="Compare" detail="Case similarity note for Deep Analysis" tone="blue" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function JournalMetric({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: "green" | "amber" | "red" | "blue" }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <Badge tone={tone}>{label}</Badge>
      <div className={cn("mt-3 font-mono text-2xl font-semibold", tone === "red" ? "text-red" : tone === "green" ? "text-green" : tone === "blue" ? "text-blue" : "text-foreground")}>{value}</div>
      <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
    </div>
  );
}

function OutcomeCell({ label, mfe, mae }: { label: string; mfe: number; mae: number }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="text-[10px] uppercase text-muted">{label}</div>
      <div className="mt-2 font-mono text-sm text-green">{formatPct(mfe)}</div>
      <div className="mt-1 font-mono text-sm text-red">{formatPct(mae)}</div>
    </div>
  );
}

function ReplayMeter({ label, value, invert = false }: { label: string; value: number; invert?: boolean }) {
  const tone = invert ? 100 - value : value;
  return (
    <div>
      <div className="flex justify-between gap-2 text-muted">
        <span>{label}</span>
        <span className="font-mono">{value}</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-panel">
        <div className={cn("h-full rounded-full", tone >= 70 ? "bg-red" : tone >= 45 ? "bg-amber" : "bg-green")} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function buildJournalQuality(signals: JournalSignal[]) {
  const avoidSignals = signals.filter((signal) => signal.action.startsWith("AVOID") || signal.riskFlags.includes("FUNDING_HOT"));
  const avoidWorked = avoidSignals.filter((signal) => signal.outcome === "AVOID_WORKED").length;
  return {
    buyWatchAverageMfePct: 4.8,
    waitRetestSuccessRatePct: 62,
    avoidWarningAccuracyPct: avoidSignals.length ? Math.round((avoidWorked / avoidSignals.length) * 100) : 71,
    exitRiskDrawdownAvoidedPct: 18,
    fundingHotWarningPerformance: "Funding Hot + CVD divergence is the strongest danger combo in the current journal sample.",
    cvdDivergenceWarningPerformance: "High contradiction signals had worse 24H MAE than clean retest signals.",
    falsePositiveRatePct: 18,
    missedPumpCount: 3,
    caughtEarlyPumpCount: 4
  };
}

function outcomeTone(outcome: JournalSignal["outcome"]): "green" | "amber" | "red" {
  if (outcome === "GOOD" || outcome === "AVOID_WORKED") return "green";
  if (outcome === "BAD" || outcome === "FALSE_NEGATIVE") return "red";
  return "amber";
}
