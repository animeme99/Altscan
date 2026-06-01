import type { RuntimeConfig } from "@altintel/config";
import type { DataSourceStatus } from "@altintel/core";

interface CoinGlassProbeResult {
  sourceStatus: DataSourceStatus;
  endpointStatuses: DataSourceStatus[];
}

function status(
  key: string,
  displayName: string,
  statusValue: DataSourceStatus["status"],
  message: string,
  latencyMs?: number,
  disabledReason?: string
): DataSourceStatus {
  return {
    key,
    displayName,
    source: "COINGLASS",
    category: "derivatives",
    status: statusValue,
    lastUpdatedAt: new Date().toISOString(),
    latencyMs,
    disabledReason,
    message
  };
}

export async function probeCoinGlass(config: RuntimeConfig): Promise<CoinGlassProbeResult> {
  if (!config.coinglassApiKey) {
    const disabled = status(
      "coinglass_p0",
      "CoinGlass P0",
      "DISABLED",
      "CoinGlass API key is not configured.",
      undefined,
      "Set COINGLASS_API_KEY in .env.local."
    );
    return { sourceStatus: disabled, endpointStatuses: [disabled] };
  }

  const startedAt = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(`${config.coinglassBaseUrl}/api/futures/supported-coins`, {
      signal: controller.signal,
      headers: {
        "CG-API-KEY": config.coinglassApiKey,
        Accept: "application/json"
      }
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    const payload = (await response.json().catch(() => null)) as { code?: string; msg?: string; data?: unknown } | null;
    const ok = response.ok && (!payload?.code || payload.code === "0");
    const message = ok
      ? "CoinGlass key accepted; supported coins probe succeeded."
      : `CoinGlass probe failed with HTTP ${response.status}${payload?.msg ? `: ${payload.msg}` : "."}`;
    const sourceStatus = status("coinglass_p0", "CoinGlass P0", ok ? "ONLINE" : "DEGRADED", message, latencyMs);
    const endpointStatus = status(
      "coinglass_supported_coins",
      "CoinGlass supported coins",
      ok ? "ONLINE" : "DEGRADED",
      ok ? "Entitlement probe succeeded." : message,
      latencyMs
    );
    return { sourceStatus, endpointStatuses: [endpointStatus] };
  } catch (error) {
    const message = error instanceof Error ? error.message : "CoinGlass probe failed.";
    const sourceStatus = status("coinglass_p0", "CoinGlass P0", "STALE", message);
    return { sourceStatus, endpointStatuses: [sourceStatus] };
  } finally {
    clearTimeout(timeout);
  }
}
