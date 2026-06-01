import type { AlertRecord, AlertTemplate, RiskSeverity, SuspiciousPumpWatchRow, WatchlistBucket } from "@altintel/core";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, cn } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Bell, Clock, Filter, Radio, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { PageHeader } from "../components/page-header";
import { actionLabel, formatPct, timeAgo } from "../lib/format";
import { actionTone, severityTone } from "../lib/tone";

const alertFilters = ["All", "High", "Medium", "Tradeability", "Manipulation", "Macro", "Catalyst"] as const;
type AlertFilter = (typeof alertFilters)[number];

export function AlertsPage() {
  const { data } = useQuery({ queryKey: ["alerts"], queryFn: api.alerts });
  const alerts = data?.alerts ?? [];
  const templates = data?.templates ?? [];
  const watchlists = data?.watchlists ?? [];
  const suspiciousPumps = data?.suspiciousPumps ?? [];
  const marketState = data?.marketState ?? { regime: "YELLOW", permission: "WATCH_ONLY", playbook: "Low-Float Pump Cycle", riskBias: "Danger-first alert queue." };
  const [filter, setFilter] = useState<AlertFilter>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filteredAlerts = useMemo(() => alerts.filter((alert) => filterAlert(alert, filter)), [alerts, filter]);
  const selectedAlert = alerts.find((alert) => alert.id === selectedId) ?? filteredAlerts[0] ?? alerts[0] ?? null;
  const summary = useMemo(() => buildAlertSummary(alerts), [alerts]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Watchlist & Alerts"
        action={<Badge tone={summary.high > 0 ? "red" : "green"}>{alerts.length} active</Badge>}
      />

      <section className="rounded-[8px] border border-border bg-panel shadow-panel">
        <div className="grid gap-3 p-4 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="amber">Market: {marketState.regime}</Badge>
              <Badge tone="amber">Permission: {marketState.permission.replaceAll("_", " ")}</Badge>
              <Badge tone="blue">Playbook: {marketState.playbook}</Badge>
              <Badge tone={summary.high > 0 ? "red" : "green"}>{summary.high} high severity</Badge>
              <Badge tone="neutral">{summary.tradeability} tradeability alerts</Badge>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">{marketState.riskBias}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <AlertMetric label="High" value={`${summary.high}`} detail="Needs review now" tone="red" />
            <AlertMetric label="Medium" value={`${summary.medium}`} detail="Watch conditions" tone="amber" />
            <AlertMetric label="Low" value={`${summary.low}`} detail="Context only" tone="green" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Alert Inbox</CardTitle>
            </div>
            <Filter className="h-4 w-4 text-muted" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {alertFilters.map((item) => (
                <Button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={cn("h-8 shrink-0 px-3 text-xs", filter === item && "border-border-strong bg-panel-strong text-green")}
                >
                  {item}
                </Button>
              ))}
            </div>

            <div className="grid gap-3">
              {filteredAlerts.map((alert) => {
                const severity = alertSeverity(alert);
                const isSelected = selectedAlert?.id === alert.id;
                return (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => setSelectedId(alert.id)}
                    className={cn(
                      "w-full rounded-[8px] border bg-surface p-4 text-left transition hover:border-border-strong hover:bg-panel-strong",
                      isSelected ? "border-green/50" : "border-border"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {alert.symbol ? <span className="font-mono text-base font-semibold text-foreground">{alert.symbol}</span> : null}
                          <Badge tone={actionTone(alert.action)}>{actionLabel(alert.action)}</Badge>
                          <Badge tone={severityTone(severity)}>{severity}</Badge>
                          <Badge tone="blue">{alert.type.replaceAll("_", " ")}</Badge>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-muted">{alert.reason}</p>
                      </div>
                      <div className="shrink-0 text-right text-xs text-muted">{timeAgo(alert.timestamp)}</div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {alert.riskFlags.map((risk) => (
                        <Badge key={risk} tone={risk.includes("EXIT") || risk.includes("FUNDING") || risk.includes("DEPTH") ? "red" : "amber"}>
                          {risk.replaceAll("_", " ")}
                        </Badge>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <AlertDetailPanel alert={selectedAlert} />
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Watchlist Buckets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {watchlists.map((item: WatchlistBucket) => (
                <div key={item.label} className="rounded-[8px] border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={item.tone}>{item.label}</Badge>
                    <span className="font-mono text-lg font-semibold">{item.count}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.symbols.map((symbol) => (
                      <Badge key={symbol} tone="neutral">{symbol}</Badge>
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-muted">{item.note}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rule Template Library</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {templates.map((template: AlertTemplate) => (
                <div key={template.label} className="rounded-[8px] border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={severityTone(template.severity)}>{template.label}</Badge>
                    <span className="text-[10px] uppercase text-muted">{template.group}</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-muted">{template.logic}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {template.guardrails.slice(0, 2).map((guardrail) => (
                      <Badge key={guardrail} tone="neutral">{guardrail}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Suspicious Pump Watchlist</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="px-3 py-2">Symbol</th>
                  <th className="px-3 py-2">Risk</th>
                  <th className="px-3 py-2">Phase</th>
                  <th className="px-3 py-2">Futures Age</th>
                  <th className="px-3 py-2">Float</th>
                  <th className="px-3 py-2">OI 4H</th>
                  <th className="px-3 py-2">Funding</th>
                  <th className="px-3 py-2">Depth</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {suspiciousPumps.map((row: SuspiciousPumpWatchRow) => (
                  <tr key={row.symbol} className="border-b border-border last:border-0">
                    <td className="px-3 py-3 font-mono font-semibold">
                      <Link className="text-foreground hover:text-green" to={row.detailUrl}>{row.symbol}</Link>
                    </td>
                    <td className="px-3 py-3"><Badge tone={row.riskScore >= 80 ? "red" : "amber"}>{row.riskScore}</Badge></td>
                    <td className="px-3 py-3 text-muted">{row.phase.replaceAll("_", " ")}</td>
                    <td className="px-3 py-3 text-muted">{row.futuresAge}</td>
                    <td className="px-3 py-3 text-muted">{row.floatRisk}</td>
                    <td className="px-3 py-3 font-mono text-amber">{formatPct(row.oi4hPct)}</td>
                    <td className="px-3 py-3 text-muted">{row.fundingState}</td>
                    <td className="px-3 py-3 text-muted">{row.depthState}</td>
                    <td className="px-3 py-3"><Badge tone="red">{row.action}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AlertDetailPanel({ alert }: { alert: AlertRecord | null }) {
  if (!alert) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Alert Detail</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">No alert selected.</p>
        </CardContent>
      </Card>
    );
  }

  const severity = alertSeverity(alert);
  const changes = alert.changes ?? buildAlertChanges(alert);

  return (
    <Card className={cn(severity === "HIGH" && "border-red/35 bg-red/10")}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Alert Detail</CardTitle>
            <div className="mt-2 flex flex-wrap gap-2">
              {alert.symbol ? <Badge tone="neutral">{alert.symbol}</Badge> : null}
              <Badge tone={severityTone(severity)}>{severity}</Badge>
              <Badge tone={actionTone(alert.action)}>{actionLabel(alert.action)}</Badge>
            </div>
          </div>
          <Bell className="h-4 w-4 text-muted" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="text-[10px] uppercase text-muted">Why it fired</div>
          <p className="mt-2 text-sm leading-6 text-foreground">{alert.reason}</p>
          {alert.trigger ? <p className="mt-2 text-xs leading-5 text-muted">Trigger: {alert.trigger}</p> : null}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <AlertMetric label="Score" value={alert.score ? `${alert.score}` : "n/a"} detail="Snapshot score" tone={severity === "HIGH" ? "red" : "amber"} />
          <AlertMetric label="Age" value={timeAgo(alert.timestamp)} detail="Last trigger time" tone="blue" />
        </div>

        <div>
          <div className="mb-2 text-[10px] uppercase text-muted">What changed</div>
          <div className="space-y-2">
            {changes.map((change) => (
              <div key={change} className="rounded-[8px] border border-border bg-surface p-3 text-sm leading-6 text-muted">{change}</div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[10px] uppercase text-muted">Risk flags</div>
          <div className="flex flex-wrap gap-1.5">
            {alert.riskFlags.map((risk) => (
              <Badge key={risk} tone={risk.includes("EXIT") || risk.includes("FUNDING") || risk.includes("DEPTH") ? "red" : "amber"}>
                {risk.replaceAll("_", " ")}
              </Badge>
            ))}
          </div>
        </div>

        {alert.recommendedAction ? (
          <div className="rounded-[8px] border border-border bg-surface p-3">
            <div className="text-[10px] uppercase text-muted">Recommended workflow</div>
            <p className="mt-2 text-sm leading-6 text-foreground">{alert.recommendedAction}</p>
          </div>
        ) : null}

        {alert.sourceFreshness?.length ? (
          <div>
            <div className="mb-2 text-[10px] uppercase text-muted">Source freshness</div>
            <div className="grid gap-2">
              {alert.sourceFreshness.slice(0, 3).map((source) => (
                <div key={`${source.label}-${source.source}`} className="flex items-center justify-between gap-2 rounded-[8px] border border-border bg-surface p-2">
                  <span className="text-xs text-muted">{source.label}</span>
                  <Badge tone={source.status === "ONLINE" ? "green" : source.status === "DEGRADED" ? "amber" : "red"}>{source.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="rounded-[8px] border border-border bg-surface p-3">
          <div className="flex items-center gap-2 text-xs uppercase text-muted">
            <ShieldAlert className="h-4 w-4 text-amber" />
            Human workflow
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <Badge tone="amber">Market Yellow</Badge>
            <Badge tone={severity === "HIGH" ? "red" : "blue"}>{severity === "HIGH" ? "Danger First" : "Watch Conditions"}</Badge>
            <Badge tone={actionTone(alert.action)}>{actionLabel(alert.action)}</Badge>
          </div>
        </div>

        <Link to={alert.detailUrl} className="inline-flex h-9 items-center justify-center rounded-[6px] border border-border bg-panel px-3 text-sm text-foreground transition hover:border-border-strong">
          Open Investigation
        </Link>
      </CardContent>
    </Card>
  );
}

function AlertMetric({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: "green" | "amber" | "red" | "blue" }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="flex items-center gap-2 text-[10px] uppercase text-muted">
        {tone === "red" ? <AlertTriangle className="h-3.5 w-3.5 text-red" /> : tone === "blue" ? <Clock className="h-3.5 w-3.5 text-blue" /> : <Radio className="h-3.5 w-3.5 text-amber" />}
        {label}
      </div>
      <div className={cn("mt-2 font-mono text-2xl font-semibold", tone === "red" ? "text-red" : tone === "green" ? "text-green" : tone === "blue" ? "text-blue" : "text-amber")}>{value}</div>
      <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
    </div>
  );
}

function filterAlert(alert: AlertRecord, filter: AlertFilter): boolean {
  if (filter === "All") return true;
  const severity = alertSeverity(alert);
  if (filter === "High") return severity === "HIGH";
  if (filter === "Medium") return severity === "MEDIUM";
  if (filter === "Tradeability") return alert.category === "Tradeability" || alert.type === "ACTION_CHANGED" || alert.riskFlags.includes("NO_CLEAN_ENTRY") || alert.reason.toLowerCase().includes("permission");
  if (filter === "Manipulation") return alert.category === "Manipulation" || alert.category === "Danger" || alert.type.includes("EXIT") || alert.type.includes("PUMP") || alert.type.includes("LOW_FLOAT") || alert.riskFlags.includes("EXIT_LIQUIDITY_RISK");
  if (filter === "Macro") return alert.category === "Macro" || alert.type === "MACRO_RISK_HIGH";
  return alert.category === "Catalyst" || alert.type === "X_CATALYST_DETECTED";
}

function alertSeverity(alert: AlertRecord): RiskSeverity {
  if (alert.severity) return alert.severity;
  if (alert.type.includes("EXIT") || alert.type.includes("DEPTH") || alert.riskFlags.some((risk) => risk.includes("FUNDING") || risk.includes("EXIT"))) return "HIGH";
  if (alert.type.includes("MACRO") || alert.type.includes("UNLOCK") || alert.type.includes("ACTION")) return "MEDIUM";
  return "LOW";
}

function buildAlertSummary(alerts: AlertRecord[]) {
  return alerts.reduce(
    (summary, alert) => {
      const severity = alertSeverity(alert);
      if (severity === "HIGH") summary.high += 1;
      else if (severity === "MEDIUM") summary.medium += 1;
      else summary.low += 1;
      if (filterAlert(alert, "Tradeability")) summary.tradeability += 1;
      return summary;
    },
    { high: 0, medium: 0, low: 0, tradeability: 0 }
  );
}

function buildAlertChanges(alert: AlertRecord): string[] {
  if (alert.type === "EXIT_LIQUIDITY_RISK_HIGH") {
    return ["Exit-liquidity score moved above the high-risk threshold.", "Funding, price extension, and orderbook thinness are clustered.", "Action must remain watch-only or avoid until depth recovers."];
  }
  if (alert.type === "FUNDING_HOT") {
    return ["Funding moved from neutral into hot-positive territory.", "Crowded long risk increased.", "Momentum entries should be downgraded to pullback or avoid-chase plans."];
  }
  if (alert.type === "ACTION_CHANGED") {
    return ["Opportunity score improved, but market permission did not upgrade.", "BTC resistance keeps this as a wait-retest setup.", "Entry quality must be confirmed before any stronger action label."];
  }
  return ["Alert condition changed from inactive to active.", "Review source freshness before acting on the signal.", "Open the linked detail page for full context."];
}
