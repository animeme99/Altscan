import {
  createDashboardSnapshot,
  getBtcDeepAnalysis,
  getCoinDetail,
  getTokenDeepAnalysis,
  alertWorkflowSnapshot,
  journalSignals,
  journalWorkflowSnapshot,
  marketLabSnapshot,
  scannerRows,
  sourceStatuses,
  type AlertWorkflowSnapshot,
  type BtcDeepAnalysis,
  type CoinDetail,
  type DashboardSnapshot,
  type DataSourceStatus,
  type JournalWorkflowSnapshot,
  type MarketLabSnapshot,
  type NewsSnapshot,
  type ScannerRow,
  type TokenDeepAnalysis,
  type TradeThesis
} from "@altintel/core";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

async function fetchJson<T>(path: string, fallback: T): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" }
    });
    if (!response.ok) return fallback;
    return (await response.json()) as T;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timeout);
  }
}

export interface ScannerResponse {
  generatedAt: string;
  rows: ScannerRow[];
  sourceStatuses: DataSourceStatus[];
}

export interface DataHealthResponse {
  generatedAt: string;
  sourceStatuses: DataSourceStatus[];
  coinglassEndpointStatuses?: DataSourceStatus[];
  cache?: {
    available: boolean;
    backend: "redis" | "file";
    message: string;
  };
  ttlSeconds: Record<string, number>;
}

export type CoinDetailResponse = CoinDetail & { thesis?: TradeThesis };
export type TokenDeepAnalysisResponse = TokenDeepAnalysis & { thesis?: TradeThesis };

export const api = {
  dashboard: () => fetchJson<DashboardSnapshot>("/api/dashboard", createDashboardSnapshot()),
  scanner: () =>
    fetchJson<ScannerResponse>("/api/scanner", {
      generatedAt: new Date().toISOString(),
      rows: scannerRows,
      sourceStatuses
    }),
  coin: (symbol: string) => fetchJson<CoinDetailResponse>(`/api/coin/${symbol}`, getCoinDetail(symbol)),
  news: () =>
    fetchJson<NewsSnapshot>("/api/news", {
      generatedAt: new Date().toISOString(),
      sourceUrl: "https://followin.io/vi?tab=recommended-news",
      items: [],
      topicSummary: [],
      eventPressure: "NONE",
      sourceStatus: {
        key: "followin_recommended_news",
        displayName: "Followin Recommended News",
        source: "FOLLOWIN",
        category: "news",
        status: "UNKNOWN",
        lastUpdatedAt: new Date().toISOString(),
        message: "No Followin worker snapshot yet."
      }
    }),
  deepToken: (symbol: string) => fetchJson<TokenDeepAnalysisResponse>(`/api/deep/token/${symbol}`, getTokenDeepAnalysis(symbol)),
  deepBtc: () => fetchJson<BtcDeepAnalysis>("/api/deep/btc", getBtcDeepAnalysis()),
  marketLab: () => fetchJson<MarketLabSnapshot>("/api/market-lab", marketLabSnapshot),
  dataHealth: () =>
    fetchJson<DataHealthResponse>("/api/data-health", {
      generatedAt: new Date().toISOString(),
      sourceStatuses,
      ttlSeconds: { dashboard: 90, scanner: 60, coinDetail: 180, sourceStatus: 120 }
    }),
  alerts: () => fetchJson<AlertWorkflowSnapshot>("/api/alerts", { ...alertWorkflowSnapshot, generatedAt: new Date().toISOString() }),
  journal: () =>
    fetchJson<JournalWorkflowSnapshot>("/api/journal", {
      ...journalWorkflowSnapshot,
      generatedAt: new Date().toISOString(),
      signals: journalSignals
    }),
  streamUrl: (path: "/api/stream/scanner" | "/api/stream/dashboard") => `${API_BASE}${path}`
};
