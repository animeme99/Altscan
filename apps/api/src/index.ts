import { buildMockThesis } from "@altintel/agents";
import { getRuntimeConfig } from "@altintel/config";
import {
  alertWorkflowSnapshot,
  createDashboardSnapshot,
  getBtcDeepAnalysis,
  getCoinDetail,
  getTokenDeepAnalysis,
  journalSignals,
  journalWorkflowSnapshot,
  marketLabSnapshot,
  publicConfig,
  scannerRows,
  sourceStatuses as mockSourceStatuses,
  type CoinDetail,
  type DashboardSnapshot,
  type DataSourceStatus,
  type DeepSourceFreshness,
  type MarketLabSnapshot,
  type NewsSnapshot,
  type ScannerRow,
  type TokenDeepAnalysis
} from "@altintel/core";
import { createJsonCache, redisKeys, redisTtlSeconds } from "@altintel/db";
import { Hono } from "hono";
import { cors } from "hono/cors";

const config = getRuntimeConfig({
  ...process.env,
  PORT: process.env.PORT ?? process.env.API_PORT
});
const cache = createJsonCache(config.redisUrl);

interface ScannerSnapshot {
  generatedAt: string;
  rows: ScannerRow[];
  sourceStatuses: DataSourceStatus[];
  mode?: string;
}

interface SourceStatusSnapshot {
  generatedAt: string;
  sourceStatuses: DataSourceStatus[];
  coinglassEndpointStatuses?: DataSourceStatus[];
}

function storageStatus(): DataSourceStatus {
  const status = cache.status();
  return {
    key: "runtime_cache",
    displayName: status.backend === "redis" ? "Redis Runtime Cache" : "File Runtime Cache",
    source: "SYSTEM",
    category: "storage",
    status: status.available ? "ONLINE" : "DEGRADED",
    lastUpdatedAt: new Date().toISOString(),
    message: status.message
  };
}

async function getScannerSnapshot(): Promise<ScannerSnapshot> {
  return (
    (await cache.getJson<ScannerSnapshot>(redisKeys.scannerSnapshot)) ?? {
      generatedAt: new Date().toISOString(),
      rows: scannerRows,
      sourceStatuses: [...mockSourceStatuses, storageStatus()],
      mode: "mock-fallback"
    }
  );
}

async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  return (
    (await cache.getJson<DashboardSnapshot>(redisKeys.dashboardSnapshot)) ?? {
      ...createDashboardSnapshot(),
      news: fallbackNewsSnapshot(),
      sourceStatuses: [...mockSourceStatuses, storageStatus()]
    }
  );
}

async function getNewsSnapshot(): Promise<NewsSnapshot> {
  return (await cache.getJson<NewsSnapshot>(redisKeys.newsSnapshot)) ?? fallbackNewsSnapshot();
}

async function getMarketLabSnapshot(): Promise<MarketLabSnapshot> {
  return (
    (await cache.getJson<MarketLabSnapshot>(redisKeys.marketLabSnapshot)) ?? {
      ...marketLabSnapshot,
      generatedAt: new Date().toISOString(),
      news: await getNewsSnapshot()
    }
  );
}

async function getSourceStatusSnapshot(): Promise<SourceStatusSnapshot> {
  return (
    (await cache.getJson<SourceStatusSnapshot>(redisKeys.sourceStatus)) ?? {
      generatedAt: new Date().toISOString(),
      sourceStatuses: [...mockSourceStatuses, fallbackNewsSnapshot().sourceStatus, storageStatus()],
      coinglassEndpointStatuses: []
    }
  );
}

const app = new Hono();

app.use(
  "*",
  cors({
    origin: [config.webOrigin, "http://localhost:5173", "http://127.0.0.1:5173"],
    allowHeaders: ["Content-Type", "Accept"],
    allowMethods: ["GET", "OPTIONS"],
    credentials: false
  })
);

app.get("/health", (c) =>
  c.json({
    ok: true,
    mode: config.runtimeMode,
    cache: cache.status(),
    service: "altintel-api",
    generatedAt: new Date().toISOString()
  })
);

app.get("/api/config/public", (c) => c.json(publicConfig));

app.get("/api/dashboard", async (c) => c.json(await getDashboardSnapshot()));

app.get("/api/scanner", async (c) => c.json(await getScannerSnapshot()));

app.get("/api/news", async (c) => c.json(await getNewsSnapshot()));

app.get("/api/coin/:symbol", async (c) => {
  const symbol = c.req.param("symbol").toUpperCase();
  const scanner = await getScannerSnapshot();
  const cachedDetail = await cache.getJson<CoinDetail>(redisKeys.coinDetail(symbol));
  const detail = cachedDetail ?? getCoinDetail(symbol);
  const candidate = scanner.rows.find((row) => row.symbol === detail.symbol) ?? scannerRows.find((row) => row.symbol === detail.symbol) ?? scannerRows[0];
  const thesis = buildMockThesis({
    candidate,
    comparisonSet: scanner.rows.slice(0, 5),
    generatedAt: new Date().toISOString(),
    sourceFreshness: scanner.sourceStatuses
  });
  return c.json({ ...detail, thesis });
});

app.get("/api/deep/token/:symbol", async (c) => {
  const symbol = c.req.param("symbol").toUpperCase();
  const scanner = await getScannerSnapshot();
  const cachedDetail = await cache.getJson<CoinDetail>(redisKeys.coinDetail(symbol));
  const detail = getTokenDeepAnalysis(symbol);
  const liveCoinDetail = cachedDetail ?? detail.coinDetail;
  const candidate = scanner.rows.find((row) => row.symbol === detail.symbol) ?? scannerRows.find((row) => row.symbol === detail.symbol) ?? scannerRows[1] ?? scannerRows[0];
  const thesis = buildMockThesis({
    candidate,
    comparisonSet: scanner.rows.slice(0, 5),
    generatedAt: new Date().toISOString(),
    sourceFreshness: scanner.sourceStatuses
  });
  return c.json({
    ...detail,
    generatedAt: new Date().toISOString(),
    header: {
      ...detail.header,
      ...liveCoinDetail.header,
      opportunityScore: detail.header.opportunityScore,
      tradeabilityScore: detail.header.tradeabilityScore,
      entryQuality: detail.header.entryQuality,
      manipulationRiskScore: detail.header.manipulationRiskScore
    },
    coinDetail: liveCoinDetail,
    sourceFreshness: sourceFreshnessFromStatuses(scanner.sourceStatuses),
    thesis: { ...thesis, symbol: detail.symbol } satisfies TokenDeepAnalysis["thesis"]
  });
});

app.get("/api/deep/btc", async (c) => {
  const dashboard = await getDashboardSnapshot();
  const btc = getBtcDeepAnalysis();
  return c.json({
    ...btc,
    generatedAt: new Date().toISOString(),
    price: dashboard.btcContext.price,
    regime: dashboard.marketRegime,
    marketPermission: dashboard.marketPermission,
    btcContext: dashboard.btcContext,
    macroRisk: dashboard.macroRisk,
    dominance: {
      ...btc.dominance,
      btcDominancePct: dashboard.btcContext.dominancePct,
      ethBtcState: dashboard.ethContext.ethBtcTrend
    },
    sourceFreshness: sourceFreshnessFromStatuses(dashboard.sourceStatuses)
  });
});

app.get("/api/market-lab", async (c) => c.json(await getMarketLabSnapshot()));

app.get("/api/data-health", async (c) => {
  const snapshot = await getSourceStatusSnapshot();
  return c.json({
    generatedAt: snapshot.generatedAt,
    sourceStatuses: snapshot.sourceStatuses,
    coinglassEndpointStatuses: snapshot.coinglassEndpointStatuses ?? [],
    cache: cache.status(),
    ttlSeconds: {
      dashboard: redisTtlSeconds.dashboardSnapshot,
      scanner: redisTtlSeconds.scannerSnapshot,
      coinDetail: redisTtlSeconds.coinDetail,
      sourceStatus: redisTtlSeconds.sourceStatus,
      news: redisTtlSeconds.newsSnapshot,
      marketLab: redisTtlSeconds.marketLabSnapshot
    }
  });
});

app.get("/api/alerts", (c) => c.json({ ...alertWorkflowSnapshot, generatedAt: new Date().toISOString() }));

app.get("/api/journal", (c) => c.json({ ...journalWorkflowSnapshot, generatedAt: new Date().toISOString(), signals: journalSignals }));

function sseResponse<T>(eventName: string, producer: () => Promise<T>) {
  const encoder = new TextEncoder();
  let timer: Timer | undefined;
  const stream = new ReadableStream({
    start(controller) {
      const send = async () => {
        const payload = JSON.stringify(await producer());
        controller.enqueue(encoder.encode(`event: ${eventName}\ndata: ${payload}\n\n`));
      };
      void send();
      timer = setInterval(() => void send(), 5000);
    },
    cancel() {
      if (timer) clearInterval(timer);
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": config.webOrigin
    }
  });
}

app.get("/api/stream/scanner", () => sseResponse("scanner", getScannerSnapshot));

app.get("/api/stream/dashboard", () => sseResponse("dashboard", getDashboardSnapshot));

function sourceFreshnessFromStatuses(statuses: DataSourceStatus[]): DeepSourceFreshness[] {
  return statuses.map((status) => ({
    label: status.displayName,
    source: status.source,
    status: status.status,
    lastUpdatedAt: status.lastUpdatedAt,
    message: status.message
  }));
}

function fallbackNewsSnapshot(): NewsSnapshot {
  const generatedAt = new Date().toISOString();
  return {
    generatedAt,
    sourceUrl: config.followinNewsUrl,
    items: [],
    topicSummary: [],
    eventPressure: "NONE",
    sourceStatus: {
      key: "followin_recommended_news",
      displayName: "Followin Recommended News",
      source: "FOLLOWIN",
      category: "news",
      status: "UNKNOWN",
      lastUpdatedAt: generatedAt,
      message: "No Followin worker snapshot yet."
    }
  };
}

Bun.serve({
  fetch: app.fetch,
  port: config.port
});

console.log(`AltIntel API listening on http://localhost:${config.port}`);
