import { cn } from "../lib/cn";

interface MetricTileProps {
  label: string;
  value: string;
  detail?: string;
  tone?: "neutral" | "green" | "amber" | "red";
}

const toneClasses = {
  neutral: "text-foreground",
  green: "text-green",
  amber: "text-amber",
  red: "text-red"
} as const;

export function MetricTile({ label, value, detail, tone = "neutral" }: MetricTileProps) {
  return (
    <div className="rounded-[8px] border border-border bg-surface px-3 py-3">
      <div className="text-[11px] uppercase text-muted">{label}</div>
      <div className={cn("mt-1 text-xl font-semibold tabular-nums", toneClasses[tone])}>{value}</div>
      {detail ? <div className="mt-1 text-xs text-muted">{detail}</div> : null}
    </div>
  );
}
