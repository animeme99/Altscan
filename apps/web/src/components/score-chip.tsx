import type { ScoreBreakdown } from "@altintel/core";
import { cn } from "@altintel/ui";
import { scoreTone } from "../lib/tone";

const toneClass = {
  green: "border-green/35 text-green bg-green/10",
  amber: "border-amber/35 text-amber bg-amber/10",
  red: "border-red/35 text-red bg-red/10"
};

export function ScoreChip({ score, label = "Score" }: { score: number; label?: string }) {
  const tone = scoreTone(score);
  return (
    <div className={cn("inline-flex min-w-20 items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 tabular-nums", toneClass[tone])}>
      <span className="text-[11px] uppercase text-muted">{label}</span>
      <span className="text-lg font-semibold leading-none">{score}</span>
    </div>
  );
}

export function ScoreBars({ score }: { score: ScoreBreakdown }) {
  const entries = [
    ["Relative strength", score.relativeStrength],
    ["Technical", score.technical],
    ["Derivatives", score.derivatives],
    ["Liquidity", score.liquidity],
    ["Liquidation", score.liquidation],
    ["Catalyst", score.xCatalyst],
    ["Macro", score.macro]
  ] as const;
  return (
    <div className="space-y-3">
      {entries.map(([label, value]) => (
        <div key={label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted">{label}</span>
            <span className="font-mono text-foreground">{value}</span>
          </div>
          <div className="h-1.5 rounded-full bg-surface">
            <div className="h-1.5 rounded-full bg-green" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
        <span className="text-muted">Risk penalty</span>
        <span className="font-mono text-red">-{score.riskPenalty}</span>
      </div>
    </div>
  );
}
