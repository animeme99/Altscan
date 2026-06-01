import type { ActionLabel, MarketPermission, RiskSeverity } from "@altintel/core";
import type { BadgeTone } from "@altintel/ui";

export function scoreTone(score: number): "green" | "amber" | "red" {
  if (score >= 78) return "green";
  if (score >= 62) return "amber";
  return "red";
}

export function actionTone(action: ActionLabel): BadgeTone {
  if (action.startsWith("AVOID")) return "red";
  if (action === "BUY_WATCH") return "green";
  if (action === "WATCH") return "blue";
  return "amber";
}

export function permissionTone(permission: MarketPermission): BadgeTone {
  if (permission === "FULL_SCAN") return "green";
  if (permission === "SELECTIVE_WATCH") return "amber";
  if (permission === "WATCH_ONLY") return "amber";
  return "red";
}

export function severityTone(severity: RiskSeverity): BadgeTone {
  if (severity === "LOW") return "green";
  if (severity === "MEDIUM") return "amber";
  return "red";
}
