import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type RuntimeMode = "mock" | "live";

export interface RuntimeConfig {
  nodeEnv: string;
  port: number;
  webOrigin: string;
  apiBaseUrl: string;
  runtimeMode: RuntimeMode;
  redisUrl: string;
  databaseUrl: string;
  binanceWsUrl: string;
  mexcWsUrl: string;
  coinglassBaseUrl: string;
  coinglassApiKey?: string;
  followinNewsUrl: string;
  followinNewsCadenceSeconds: number;
  llmProvider: "disabled" | "openai" | "anthropic" | "gateway";
}

export interface CoinGlassEndpointConfig {
  key: string;
  priority: "P0" | "P1" | "P2";
  cadenceSeconds: number;
  enabledByDefault: boolean;
  degradedBehavior: "disable_feature" | "stale_badge" | "confidence_penalty";
}

export const coinglassEndpointRegistry: CoinGlassEndpointConfig[] = [
  {
    key: "futures_pairs_market",
    priority: "P0",
    cadenceSeconds: 120,
    enabledByDefault: true,
    degradedBehavior: "stale_badge"
  },
  {
    key: "open_interest_history",
    priority: "P0",
    cadenceSeconds: 180,
    enabledByDefault: true,
    degradedBehavior: "confidence_penalty"
  },
  {
    key: "aggregated_open_interest",
    priority: "P0",
    cadenceSeconds: 180,
    enabledByDefault: true,
    degradedBehavior: "confidence_penalty"
  },
  {
    key: "funding_rate",
    priority: "P0",
    cadenceSeconds: 180,
    enabledByDefault: true,
    degradedBehavior: "confidence_penalty"
  },
  {
    key: "global_long_short",
    priority: "P0",
    cadenceSeconds: 240,
    enabledByDefault: true,
    degradedBehavior: "confidence_penalty"
  },
  {
    key: "taker_buy_sell",
    priority: "P0",
    cadenceSeconds: 180,
    enabledByDefault: true,
    degradedBehavior: "confidence_penalty"
  },
  {
    key: "liquidation_history",
    priority: "P0",
    cadenceSeconds: 240,
    enabledByDefault: true,
    degradedBehavior: "confidence_penalty"
  },
  {
    key: "market_lab_etf_options",
    priority: "P1",
    cadenceSeconds: 900,
    enabledByDefault: false,
    degradedBehavior: "disable_feature"
  },
  {
    key: "coin_detail_deep_liquidation_map",
    priority: "P2",
    cadenceSeconds: 1800,
    enabledByDefault: false,
    degradedBehavior: "stale_badge"
  }
];

function readNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseDotEnv(content: string): Record<string, string> {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        const key = line.slice(0, index).trim();
        const rawValue = line.slice(index + 1).trim();
        const value = rawValue.replace(/^["']|["']$/g, "");
        return [key, value];
      })
  );
}

function loadLocalEnv(): Record<string, string> {
  let root = process.cwd();
  const candidates = [".env", ".env.local"];
  const loaded: Record<string, string> = {};
  for (let depth = 0; depth < 6; depth += 1) {
    for (const fileName of candidates) {
      try {
        const path = join(root, fileName);
        if (existsSync(path)) Object.assign(loaded, parseDotEnv(readFileSync(path, "utf8")));
      } catch {
        continue;
      }
    }
    const parent = dirname(root);
    if (parent === root) break;
    root = parent;
  }
  return loaded;
}

export async function getRuntimeConfigAsync(env: Record<string, string | undefined> = process.env): Promise<RuntimeConfig> {
  return getRuntimeConfig(env);
}

export function getRuntimeConfig(env: Record<string, string | undefined> = process.env): RuntimeConfig {
  const local = loadLocalEnv();
  const merged = { ...local, ...env };
  return {
    nodeEnv: merged.NODE_ENV ?? "development",
    port: readNumber(merged.PORT ?? merged.API_PORT, 4000),
    webOrigin: merged.WEB_ORIGIN ?? "http://localhost:5173",
    apiBaseUrl: merged.VITE_API_BASE_URL ?? merged.API_BASE_URL ?? "http://localhost:4000",
    runtimeMode: merged.RUNTIME_MODE === "live" ? "live" : "mock",
    redisUrl: merged.REDIS_URL ?? "redis://localhost:6379",
    databaseUrl: merged.DATABASE_URL ?? "postgres://altintel:altintel@localhost:5432/altintel",
    binanceWsUrl: merged.BINANCE_WS_URL ?? "wss://stream.binance.com:9443/ws",
    mexcWsUrl: merged.MEXC_WS_URL ?? "wss://wbs.mexc.com/ws",
    coinglassBaseUrl: merged.COINGLASS_BASE_URL ?? "https://open-api-v4.coinglass.com",
    coinglassApiKey: merged.COINGLASS_API_KEY,
    followinNewsUrl: merged.FOLLOWIN_NEWS_URL ?? "https://followin.io/vi?tab=recommended-news",
    followinNewsCadenceSeconds: readNumber(merged.FOLLOWIN_NEWS_CADENCE_SECONDS, 180),
    llmProvider: (merged.LLM_PROVIDER as RuntimeConfig["llmProvider"]) ?? "disabled"
  };
}
