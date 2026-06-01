import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

export type BadgeTone = "neutral" | "green" | "amber" | "red" | "blue";

const tones: Record<BadgeTone, string> = {
  neutral: "border-border text-muted bg-panel",
  green: "border-green/35 text-green bg-green/10",
  amber: "border-amber/35 text-amber bg-amber/10",
  red: "border-red/35 text-red bg-red/10",
  blue: "border-blue/35 text-blue bg-blue/10"
};

export function Badge({ className, tone = "neutral", ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-[6px] border px-2 py-0.5 text-[11px] font-medium uppercase tracking-normal", tones[tone], className)}
      {...props}
    />
  );
}
