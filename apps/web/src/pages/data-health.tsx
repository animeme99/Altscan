import type { DataSourceStatus } from "@altintel/core";
import { Badge, Card, CardContent, CardHeader, CardTitle, SourceStatusPill, cn } from "@altintel/ui";
import { useQuery } from "@tanstack/react-query";
import { Activity, Database, RadioTower, ShieldCheck, Siren } from "lucide-react";
import { api } from "../api/client";
import { PageHeader } from "../components/page-header";
import { timeAgo } from "../lib/format";

const dependencyRows = [
  { page: "Dashboard", required: ["Binance", "CoinGlass P0", "Followin News"], impact: "Partial macro/news only", trust: "Usable" },
  { page: "Scanner", required: ["Binance", "CoinGlass P0", "Cache"], impact: "Core scanner usable, macro/catalyst softer", trust: "Usable" },
  { page: "Deep Analysis", required: ["Binance", "CoinGlass P0", "Journal"], impact: "Asset tabs may degrade by endpoint", trust: "Usable" },
  { page: "Market Lab", required: ["Binance", "CoinGlass", "Followin News", "X"], impact: "Research tabs can show partial data", trust: "Partial" },
  { page: "Alerts", required: ["Scanner snapshot", "Risk engine"], impact: "Alert freshness depends on scanner cache", trust: "Usable" },
  { page: "Journal", required: ["Candles", "Signal snapshots"], impact: "Outcome metrics wait for candle history", trust: "Mock" }
];

const collectorRows = [
  { name: "Binance ticker", cadence: "5s", heartbeat: "3s ago", state: "ONLINE", note: "Primary market view active." },
  { name: "MEXC fallback", cadence: "warm", heartbeat: "3s ago", state: "ONLINE", note: "Fallback ready if Binance goes stale." },
  { name: "CoinGlass probe", cadence: "startup", heartbeat: "3s ago", state: "ONLINE", note: "Key accepted; P0 probe passed." },
  { name: "Followin recommended news", cadence: "180s", heartbeat: "worker", state: "PENDING", note: "Public recommended news collector; shows degraded when Followin rate-limits or requires JS rendering." },
  { name: "Orderbook snapshots", cadence: "60s", heartbeat: "pending", state: "PENDING", note: "Required before liquidity trap live scoring." },
  { name: "Journal evaluator", cadence: "1H/4H/24H", heartbeat: "pending", state: "PENDING", note: "Required before scanner quality is real." }
];

export function DataHealthPage() {
  const { data } = useQuery({ queryKey: ["data-health"], queryFn: api.dataHealth });
  const statuses = data?.sourceStatuses ?? [];
  const degraded = statuses.filter((status) => status.status !== "ONLINE").length;
  const trust = buildTrustSummary(statuses, degraded);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Data Health"
        action={<Badge tone={trust.tone}>{trust.label}</Badge>}
      />

      <section className="rounded-[8px] border border-border bg-panel shadow-panel">
        <div className="grid gap-4 p-4 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={trust.tone}>Trust {trust.label}</Badge>
              <Badge tone={degraded > 0 ? "amber" : "green"}>{degraded} degraded</Badge>
              <Badge tone="blue">Binance</Badge>
              <Badge tone="green">MEXC fallback</Badge>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">{trust.reason}</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <TrustMetric label="Live Sources" value={`${statuses.filter((item) => item.status === "ONLINE").length}`} detail="Online right now" tone="green" />
            <TrustMetric label="Fallback" value="Ready" detail="MEXC warm" tone="blue" />
            <TrustMetric label="Blocker" value="None" detail="No hard block" tone="green" />
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Source Status Matrix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 lg:grid-cols-2">
              {statuses.map((source) => <SourceCard key={source.key} source={source} />)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Collector Heartbeat</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {collectorRows.map((row) => (
                <div key={row.name} className="rounded-[8px] border border-border bg-surface p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <RadioTower className={cn("h-4 w-4", row.state === "ONLINE" ? "text-green" : "text-amber")} />
                        <span className="text-sm font-semibold text-foreground">{row.name}</span>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-muted">{row.note}</p>
                    </div>
                    <Badge tone={row.state === "ONLINE" ? "green" : "amber"}>{row.state}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-[6px] border border-border bg-panel p-2"><span className="text-muted">Cadence</span><div className="font-mono text-foreground">{row.cadence}</div></div>
                    <div className="rounded-[6px] border border-border bg-panel p-2"><span className="text-muted">Heartbeat</span><div className="font-mono text-foreground">{row.heartbeat}</div></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Page Impact Map</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted">
                  <tr>
                    <th className="px-3 py-2">Page</th>
                    <th className="px-3 py-2">Required</th>
                    <th className="px-3 py-2">Impact</th>
                    <th className="px-3 py-2">Trust</th>
                  </tr>
                </thead>
                <tbody>
                  {dependencyRows.map((row) => (
                    <tr key={row.page} className="border-b border-border last:border-0">
                      <td className="px-3 py-3 font-semibold text-foreground">{row.page}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">{row.required.map((item) => <Badge key={item} tone="neutral">{item}</Badge>)}</div>
                      </td>
                      <td className="px-3 py-3 text-muted">{row.impact}</td>
                      <td className="px-3 py-3"><Badge tone={row.trust === "Usable" ? "green" : row.trust === "Partial" ? "amber" : "blue"}>{row.trust}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>CoinGlass Endpoint Probe</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data?.coinglassEndpointStatuses?.length ?? 0) === 0 ? <p className="text-sm text-muted">No endpoint probe result yet.</p> : null}
            {data?.coinglassEndpointStatuses?.map((source) => (
              <div key={source.key} className="flex items-center justify-between gap-2 rounded-[8px] border border-border bg-surface p-3">
                <div>
                  <div className="text-sm text-foreground">{source.displayName}</div>
                  <div className="text-xs text-muted">{source.message}</div>
                </div>
                <SourceStatusPill status={source} />
              </div>
            ))}
            <div className="rounded-[8px] border border-amber/35 bg-amber/10 p-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber">
                <Siren className="h-4 w-4" />
                Degradation rule
              </div>
              <p className="mt-2 text-sm leading-6 text-muted">Disabled endpoints should show stale or disabled badges and lower confidence. They must not crash scoring or UI.</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Cache TTL Defaults</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(data?.ttlSeconds ?? {}).map(([key, value]) => (
              <div key={key} className="rounded-[8px] border border-border bg-surface p-3">
                <div className="text-[11px] uppercase text-muted">{key}</div>
                <div className="mt-1 font-mono text-lg text-foreground">{value}s</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SourceCard({ source }: { source: DataSourceStatus }) {
  return (
    <div className="rounded-[8px] border border-border bg-surface">
      <div className="flex items-start justify-between gap-3 border-b border-border p-3">
        <div>
          <div className="font-semibold text-foreground">{source.displayName}</div>
          <div className="mt-1 text-xs uppercase text-muted">{source.category}</div>
        </div>
        <SourceStatusPill status={source} />
      </div>
      <div className="p-3">
        <p className="text-sm leading-6 text-muted">{source.message}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted">
          <div className="rounded-[8px] border border-border bg-panel p-3">
            <div className="uppercase">Freshness</div>
            <div className="mt-1 font-mono text-foreground">{timeAgo(source.lastUpdatedAt)}</div>
          </div>
          <div className="rounded-[8px] border border-border bg-panel p-3">
            <div className="uppercase">Latency</div>
            <div className="mt-1 font-mono text-foreground">{source.latencyMs ? `${source.latencyMs}ms` : "n/a"}</div>
          </div>
        </div>
        {source.disabledReason ? <div className="mt-3 rounded-[8px] border border-amber/35 bg-amber/10 p-3 text-sm text-amber">{source.disabledReason}</div> : null}
      </div>
    </div>
  );
}

function TrustMetric({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: "green" | "amber" | "red" | "blue" }) {
  const Icon = tone === "green" ? ShieldCheck : tone === "blue" ? Database : Activity;
  return (
    <div className="rounded-[8px] border border-border bg-surface p-3">
      <div className="flex items-center gap-2 text-[10px] uppercase text-muted">
        <Icon className={cn("h-3.5 w-3.5", tone === "green" ? "text-green" : tone === "blue" ? "text-blue" : "text-amber")} />
        {label}
      </div>
      <div className={cn("mt-2 font-mono text-2xl font-semibold", tone === "green" ? "text-green" : tone === "blue" ? "text-blue" : tone === "red" ? "text-red" : "text-amber")}>{value}</div>
      <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
    </div>
  );
}

function buildTrustSummary(statuses: DataSourceStatus[], degraded: number): { label: string; tone: "green" | "amber" | "red"; reason: string } {
  const marketOnline = statuses.some((status) => status.category === "market" && status.status === "ONLINE");
  const derivativesOnline = statuses.some((status) => status.category === "derivatives" && status.status === "ONLINE");
  if (!marketOnline) {
    return { label: "Not Trustworthy", tone: "red", reason: "Primary market data is unavailable, so scanner and dashboard should not be treated as current." };
  }
  if (degraded > 1 || !derivativesOnline) {
    return { label: "Partial", tone: "amber", reason: "Market data is live, but one or more supporting sources are degraded. Scanner can rank candidates, but confidence should be reduced." };
  }
  return { label: "Usable", tone: "green", reason: "Core market and derivatives sources are healthy enough for public read-only analysis." };
}
