import type { RiskFlag } from "@altintel/core";
import { Badge } from "@altintel/ui";
import { severityTone } from "../lib/tone";

export function RiskList({ risks, compact = false }: { risks: RiskFlag[]; compact?: boolean }) {
  if (risks.length === 0) return <span className="text-sm text-muted">No active risk flags.</span>;
  return (
    <div className={compact ? "flex flex-wrap gap-1.5" : "space-y-2"}>
      {risks.map((risk) =>
        compact ? (
          <Badge key={risk.type} tone={severityTone(risk.severity)}>{risk.type.replaceAll("_", " ")}</Badge>
        ) : (
          <div key={risk.type} className="rounded-[8px] border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium text-foreground">{risk.type.replaceAll("_", " ")}</div>
              <Badge tone={severityTone(risk.severity)}>{risk.severity}</Badge>
            </div>
            <p className="mt-2 text-sm leading-5 text-muted">{risk.reason}</p>
          </div>
        )
      )}
    </div>
  );
}
