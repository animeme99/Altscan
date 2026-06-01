import type { DataSourceStatus, RiskSeverity } from "@altintel/core";
import { Badge, type BadgeTone } from "./badge";

const statusTone: Record<DataSourceStatus["status"], BadgeTone> = {
  ONLINE: "green",
  DEGRADED: "amber",
  STALE: "amber",
  DISABLED: "red",
  UNKNOWN: "neutral"
};

const severityTone: Record<RiskSeverity, BadgeTone> = {
  LOW: "green",
  MEDIUM: "amber",
  HIGH: "red",
  CRITICAL: "red"
};

export function SourceStatusPill({ status }: { status: Pick<DataSourceStatus, "status"> }) {
  return <Badge tone={statusTone[status.status]}>{status.status}</Badge>;
}

export function SeverityPill({ severity }: { severity: RiskSeverity }) {
  return <Badge tone={severityTone[severity]}>{severity}</Badge>;
}
