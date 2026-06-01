import { getRuntimeConfig } from "@altintel/config";
import {
  createDashboardSnapshot,
  getCoinDetail,
  marketLabSnapshot,
  scannerRows,
  type DataSourceStatus,
  type NewsSnapshot,
  type ScannerRow
} from "@altintel/core";
import { createJsonCache, redisKeys, redisTtlSeconds } from "@altintel/db";
import { probeCoinGlass } from "./coinglass";
import { collectFollowinNews } from "./followin-news";
import { createMarketAdapters } from "./market-data";

const config = getRuntimeConfig(process.env);
const cache = createJsonCache(config.redisUrl);
const adapters = createMarketAdapters();
const symbols = scannerRows.map((row) => row.symbol);

function mergeRowsWithMarket(rows: ScannerRow[]): ScannerRow[] {
  return rows.map((row, index) => ({
    ...row,
    rank: index + 1,
    updatedAt: new Date().toISOString()
  }));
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

async function buildScannerRows(): Promise<{ rows: ScannerRow[]; marketStatuses: DataSourceStatus[] }> {
  await adapters.primary.connect();
  await adapters.fallback.connect();
  await adapters.primary.subscribeTicker(symbols);

  const primaryStatus = adapters.primary.getStatus();
  let fallbackStatus = adapters.fallback.getStatus();
  const useFallback = primaryStatus.status !== "ONLINE";
  if (useFallback) {
    await adapters.fallback.subscribeTicker(symbols);
    fallbackStatus = adapters.fallback.getStatus();
  }

  const rows = await Promise.all(
    scannerRows.map(async (row) => {
      const market = await (useFallback ? adapters.fallback : adapters.primary).getSnapshot(row.symbol);
      return {
        ...row,
        market,
        updatedAt: new Date().toISOString()
      };
    })
  );

  rows.sort((a, b) => b.score.finalScore - a.score.finalScore);
  return {
    rows: mergeRowsWithMarket(rows),
    marketStatuses: [primaryStatus, fallbackStatus]
  };
}

async function tick() {
  const generatedAt = new Date().toISOString();
  const [{ rows, marketStatuses }, coinglass, news] = await Promise.all([buildScannerRows(), probeCoinGlass(config), getNewsForTick()]);
  const sourceStatuses = [
    ...marketStatuses,
    coinglass.sourceStatus,
    news.sourceStatus,
    storageStatus()
  ];

  const scannerSnapshot = {
    generatedAt,
    rows,
    sourceStatuses,
    mode: config.runtimeMode
  };

  const dashboardSnapshot = {
    ...createDashboardSnapshot(),
    generatedAt,
    topOpportunities: rows,
    latestCatalysts: deriveCatalystsFromNews(news) ?? createDashboardSnapshot().latestCatalysts,
    macroRisk: deriveMacroRisk(news),
    eventPressure: news.eventPressure,
    news,
    sourceStatuses
  };

  const marketLab = {
    ...marketLabSnapshot,
    generatedAt,
    macroTopics: news.topicSummary.length > 0 ? news.topicSummary : marketLabSnapshot.macroTopics,
    news
  };

  await cache.setJson(redisKeys.scannerSnapshot, scannerSnapshot, redisTtlSeconds.scannerSnapshot);
  await cache.setJson(redisKeys.dashboardSnapshot, dashboardSnapshot, redisTtlSeconds.dashboardSnapshot);
  await cache.setJson(redisKeys.marketLabSnapshot, marketLab, redisTtlSeconds.marketLabSnapshot);
  await cache.setJson(redisKeys.newsSnapshot, news, redisTtlSeconds.newsSnapshot);
  await cache.setJson(redisKeys.sourceStatus, { generatedAt, sourceStatuses, coinglassEndpointStatuses: coinglass.endpointStatuses }, redisTtlSeconds.sourceStatus);

  await Promise.all(
    rows.map((row) =>
      cache.setJson(
        redisKeys.coinDetail(row.symbol),
        {
          ...getCoinDetail(row.symbol),
          header: {
            ...getCoinDetail(row.symbol).header,
            action: row.action,
            marketPermission: row.marketPermission,
            riskFlags: row.riskFlags,
            updatedAt: row.updatedAt,
            score: row.score,
            price: row.market.price
          },
          market: row.market,
          derivatives: row.derivatives,
          manipulation: row.manipulation,
          tradeability: row.tradeability,
          score: row.score,
          explanation: row.explanation
        },
        redisTtlSeconds.coinDetail
      )
    )
  );

  console.log(
    JSON.stringify({
      service: "altintel-worker",
      mode: config.runtimeMode,
      generatedAt,
      cache: cache.status().backend,
      rows: rows.length,
      news: news.items.length,
      sources: sourceStatuses.map((source) => ({ key: source.key, status: source.status }))
    })
  );
}

await tick();

if (process.env.WORKER_RUN_ONCE !== "true") {
  setInterval(tick, config.runtimeMode === "live" ? 15000 : 30000);
}

async function getNewsForTick(): Promise<NewsSnapshot> {
  const cached = await cache.getJson<NewsSnapshot>(redisKeys.newsSnapshot);
  if (cached) {
    const ageMs = Date.now() - Date.parse(cached.generatedAt);
    if (Number.isFinite(ageMs) && ageMs < config.followinNewsCadenceSeconds * 1000) return cached;
  }
  return collectFollowinNews(config);
}

function deriveCatalystsFromNews(news: NewsSnapshot): ReturnType<typeof createDashboardSnapshot>["latestCatalysts"] | null {
  const catalystItems = news.items.filter((item) => item.symbols.length > 0 || item.category === "PROJECT").slice(0, 6);
  if (catalystItems.length === 0) return null;
  return catalystItems.map((item) => ({
    symbol: item.symbols[0] ?? "NEWS",
    title: item.title,
    type: item.category,
    detectedAt: item.detectedAt
  }));
}

function deriveMacroRisk(news: NewsSnapshot): ReturnType<typeof createDashboardSnapshot>["macroRisk"] {
  if (news.items.some((item) => item.severity === "HIGH" && ["MACRO", "POLITICS", "REGULATION", "RISK"].includes(item.category))) return "HIGH";
  if (news.eventPressure !== "NONE" || news.items.some((item) => item.severity === "MEDIUM")) return "MEDIUM";
  return "LOW";
}
