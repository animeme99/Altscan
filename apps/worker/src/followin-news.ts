import type { DataSourceStatus, NewsCategory, NewsItem, NewsSnapshot, NewsTopicSummary, RiskSeverity } from "@altintel/core";
import type { RuntimeConfig } from "@altintel/config";

const sourceName = "Followin Recommended News";
const maxItems = 24;

const symbolAliases: Record<string, string[]> = {
  BTC: ["BTC", "BITCOIN"],
  ETH: ["ETH", "ETHEREUM"],
  SOL: ["SOL", "SOLANA"],
  LINK: ["LINK", "CHAINLINK"],
  ARB: ["ARB", "ARBITRUM"],
  INJ: ["INJ", "INJECTIVE"],
  NEAR: ["NEAR"],
  WLD: ["WLD", "WORLDCOIN"],
  APT: ["APT", "APTOS"],
  SUI: ["SUI"],
  OP: ["OP", "OPTIMISM"],
  DOGE: ["DOGE", "DOGECOIN"],
  XRP: ["XRP"],
  BNB: ["BNB"],
  USDT: ["USDT", "TETHER"]
};

const topicKeywords: Array<{ topic: string; risk: NewsTopicSummary["risk"]; keywords: string[] }> = [
  { topic: "Fed", risk: "MEDIUM", keywords: ["fed", "powell", "fomc", "federal reserve", "lãi suất", "cục dự trữ"] },
  { topic: "Inflation", risk: "MEDIUM", keywords: ["cpi", "pce", "inflation", "lạm phát"] },
  { topic: "Jobs", risk: "MEDIUM", keywords: ["nfp", "jobs", "employment", "unemployment", "việc làm", "thất nghiệp"] },
  { topic: "Regulation", risk: "HIGH", keywords: ["sec", "cftc", "regulation", "lawsuit", "ban", "pháp lý", "quy định", "kiện"] },
  { topic: "ETF", risk: "MEDIUM", keywords: ["etf", "blackrock", "ishares", "fidelity", "inflow", "outflow"] },
  { topic: "Geopolitics", risk: "HIGH", keywords: ["war", "attack", "election", "tariff", "oil", "chiến tranh", "bầu cử", "thuế quan", "dầu"] },
  { topic: "Liquidation", risk: "HIGH", keywords: ["liquidation", "thanh lý", "squeeze", "funding", "open interest", "oi"] },
  { topic: "Exchange", risk: "MEDIUM", keywords: ["binance", "coinbase", "okx", "bybit", "listing", "delisting", "niêm yết"] },
  { topic: "Hack", risk: "HIGH", keywords: ["hack", "exploit", "breach", "stolen", "tấn công", "khai thác"] },
  { topic: "Token Unlock", risk: "MEDIUM", keywords: ["unlock", "vesting", "mở khóa"] }
];

export async function collectFollowinNews(config: RuntimeConfig): Promise<NewsSnapshot> {
  const generatedAt = new Date().toISOString();
  const startedAt = Date.now();

  try {
    const response = await fetchWithTimeout(config.followinNewsUrl, 15000);
    const latencyMs = Date.now() - startedAt;
    const body = await response.text();

    if (!response.ok) {
      return emptySnapshot(config.followinNewsUrl, generatedAt, {
        status: response.status === 429 ? "DEGRADED" : "UNKNOWN",
        latencyMs,
        message: `Followin returned HTTP ${response.status}. News features are degraded until the next worker tick.`,
        disabledReason: response.status === 429 ? "Followin rate-limited the collector. The worker will retry on the normal cadence." : undefined
      });
    }

    const contentType = response.headers.get("content-type") ?? "";
    const rawItems = contentType.includes("json") ? parseJsonNews(body, config.followinNewsUrl) : parseHtmlNews(body, config.followinNewsUrl);
    const items = dedupeItems(rawItems).slice(0, maxItems);
    const topicSummary = summarizeTopics(items);
    const eventPressure = calculateEventPressure(items);

    if (items.length === 0) {
      return {
        generatedAt,
        sourceUrl: config.followinNewsUrl,
        items,
        topicSummary,
        eventPressure,
        sourceStatus: buildSourceStatus({
          status: "DEGRADED",
          latencyMs,
          message: "Followin was reachable, but no public news cards were detected. The page may require JavaScript rendering or login state."
        })
      };
    }

    return {
      generatedAt,
      sourceUrl: config.followinNewsUrl,
      items,
      topicSummary,
      eventPressure,
      sourceStatus: buildSourceStatus({
        status: "ONLINE",
        latencyMs,
        message: `Collected ${items.length} Followin news items.`
      })
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Followin collector error.";
    return emptySnapshot(config.followinNewsUrl, generatedAt, {
      status: "DEGRADED",
      message: `Followin news collector failed: ${message}`
    });
  }
}

function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, {
    signal: controller.signal,
    headers: {
      Accept: "text/html,application/json;q=0.9,*/*;q=0.8",
      "Accept-Language": "vi,en;q=0.9",
      "User-Agent": "AltIntelBot/0.1 public-readonly market-news monitor; contact=ops@altintel.local"
    }
  }).finally(() => clearTimeout(timeout));
}

function emptySnapshot(
  sourceUrl: string,
  generatedAt: string,
  status: Pick<DataSourceStatus, "status" | "message" | "latencyMs" | "disabledReason">
): NewsSnapshot {
  return {
    generatedAt,
    sourceUrl,
    items: [],
    topicSummary: [],
    eventPressure: "NONE",
    sourceStatus: buildSourceStatus(status)
  };
}

function buildSourceStatus(status: Pick<DataSourceStatus, "status" | "message" | "latencyMs" | "disabledReason">): DataSourceStatus {
  return {
    key: "followin_recommended_news",
    displayName: sourceName,
    source: "FOLLOWIN",
    category: "news",
    status: status.status,
    lastUpdatedAt: new Date().toISOString(),
    latencyMs: status.latencyMs,
    disabledReason: status.disabledReason,
    message: status.message
  };
}

function parseJsonNews(body: string, baseUrl: string): NewsItem[] {
  try {
    const payload = JSON.parse(body) as unknown;
    const records: NewsItem[] = [];
    walkJson(payload, (value) => {
      if (!value || typeof value !== "object") return;
      const record = value as Record<string, unknown>;
      const title = pickString(record, ["title", "headline", "name", "content", "summary"]);
      if (!title || title.length < 12) return;
      const href = pickString(record, ["url", "link", "href", "shareUrl", "webUrl"]) ?? baseUrl;
      const publishedAt = pickString(record, ["publishedAt", "createdAt", "time", "timestamp", "date"]);
      records.push(normalizeNewsItem(title, href, baseUrl, publishedAt));
    });
    return records;
  } catch {
    return [];
  }
}

function parseHtmlNews(html: string, baseUrl: string): NewsItem[] {
  const items: NewsItem[] = [];
  const anchorPattern = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = anchorPattern.exec(html))) {
    const href = match[1] ?? "";
    const rawText = stripHtml(match[2] ?? "");
    const title = cleanText(rawText);
    if (!isLikelyNewsLink(href, title)) continue;
    items.push(normalizeNewsItem(title, href, baseUrl));
  }

  return items;
}

function isLikelyNewsLink(href: string, title: string): boolean {
  if (title.length < 12) return false;
  if (/app store|google play|đăng nhập|login|setting|thiết lập/i.test(title)) return false;
  return /\/(vi\/|en\/)?feed\/\d+/.test(href) || /news|article|feed/i.test(href);
}

function normalizeNewsItem(title: string, href: string, baseUrl: string, publishedAt?: string): NewsItem {
  const url = absoluteUrl(href, baseUrl);
  const topics = detectTopics(title);
  const symbols = detectSymbols(title);
  const category = classifyCategory(title, topics, symbols);
  const severity = classifySeverity(title, category, topics);
  const id = stableId(`${url}|${title}`);

  return {
    id,
    title,
    url,
    sourceName,
    category,
    severity,
    detectedAt: new Date().toISOString(),
    publishedAt: normalizeTimestamp(publishedAt),
    symbols,
    topics,
    language: detectLanguage(title)
  };
}

function walkJson(value: unknown, visitor: (value: unknown) => void) {
  visitor(value);
  if (Array.isArray(value)) {
    for (const item of value) walkJson(item, visitor);
    return;
  }
  if (value && typeof value === "object") {
    for (const child of Object.values(value as Record<string, unknown>)) walkJson(child, visitor);
  }
}

function pickString(record: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return cleanText(value);
    if (typeof value === "number") return String(value);
  }
  return undefined;
}

function stripHtml(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
}

function cleanText(value: string): string {
  return decodeHtml(value).replace(/\s+/g, " ").trim();
}

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function absoluteUrl(href: string, baseUrl: string): string {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return baseUrl;
  }
}

function detectTopics(title: string): string[] {
  const normalized = title.toLowerCase();
  return topicKeywords.filter((topic) => topic.keywords.some((keyword) => normalized.includes(keyword))).map((topic) => topic.topic);
}

function detectSymbols(title: string): string[] {
  const normalized = title.toUpperCase();
  const tagged = Array.from(normalized.matchAll(/\$([A-Z0-9]{2,12})\b/g)).map((match) => match[1] ?? "");
  const aliases = Object.entries(symbolAliases)
    .filter(([, names]) => names.some((name) => new RegExp(`(^|[^A-Z0-9])${escapeRegExp(name)}([^A-Z0-9]|$)`).test(normalized)))
    .map(([symbol]) => symbol);
  return Array.from(new Set([...tagged, ...aliases])).slice(0, 8);
}

function classifyCategory(title: string, topics: string[], symbols: string[]): NewsCategory {
  const normalized = title.toLowerCase();
  if (topics.some((topic) => ["Fed", "Inflation", "Jobs"].includes(topic))) return "MACRO";
  if (topics.includes("Geopolitics")) return "POLITICS";
  if (topics.includes("Regulation")) return "REGULATION";
  if (topics.includes("Hack") || /risk|rủi ro|crash|dump|exploit|hack/.test(normalized)) return "RISK";
  if (topics.includes("ETF") || topics.includes("Liquidation")) return "MARKET";
  if (topics.includes("Exchange") || /listing|niêm yết|mainnet|airdrop|partnership|upgrade/.test(normalized)) return "PROJECT";
  if (symbols.length > 0) return "CRYPTO";
  if (/calendar|event|sự kiện|fomc|cpi|nfp/.test(normalized)) return "EVENT";
  return "CRYPTO";
}

function classifySeverity(title: string, category: NewsCategory, topics: string[]): RiskSeverity {
  const normalized = title.toLowerCase();
  if (/emergency|urgent|hack|exploit|ban|lawsuit|war|attack|thanh lý|liquidation|sụp đổ|crash/.test(normalized)) return "HIGH";
  if (category === "REGULATION" || category === "POLITICS" || topics.includes("Hack")) return "HIGH";
  if (category === "MACRO" || category === "RISK" || category === "EVENT") return "MEDIUM";
  return "LOW";
}

function summarizeTopics(items: NewsItem[]): NewsTopicSummary[] {
  const counts = new Map<string, { count: number; risk: NewsTopicSummary["risk"] }>();
  for (const item of items) {
    for (const topic of item.topics.length ? item.topics : [item.category]) {
      const current = counts.get(topic) ?? { count: 0, risk: "LOW" as const };
      counts.set(topic, {
        count: current.count + 1,
        risk: strongestRisk(current.risk, item.severity === "HIGH" ? "HIGH" : item.severity === "MEDIUM" ? "MEDIUM" : "LOW")
      });
    }
  }
  return Array.from(counts.entries())
    .map(([topic, value]) => ({ topic, risk: value.risk, articleCount1h: value.count }))
    .sort((a, b) => b.articleCount1h - a.articleCount1h)
    .slice(0, 10);
}

function calculateEventPressure(items: NewsItem[]): NewsSnapshot["eventPressure"] {
  const high = items.filter((item) => item.severity === "HIGH").length;
  const medium = items.filter((item) => item.severity === "MEDIUM").length;
  if (high >= 3 || items.length >= 18) return "ACTIVE_SHOCK";
  if (high >= 1 || medium >= 3 || items.length >= 8) return "BUILDING";
  return "NONE";
}

function strongestRisk(a: NewsTopicSummary["risk"], b: NewsTopicSummary["risk"]): NewsTopicSummary["risk"] {
  const score = { LOW: 1, MEDIUM: 2, HIGH: 3 };
  return score[b] > score[a] ? b : a;
}

function normalizeTimestamp(value?: string): string | undefined {
  if (!value) return undefined;
  const numeric = Number(value);
  const date = Number.isFinite(numeric) ? new Date(numeric > 10_000_000_000 ? numeric : numeric * 1000) : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function detectLanguage(title: string): NewsItem["language"] {
  if (/[ăâđêôơưáàảãạéèẻẽẹíìỉĩịóòỏõọúùủũụýỳỷỹỵ]/i.test(title)) return "vi";
  if (/^[\x00-\x7F]+$/.test(title)) return "en";
  return "unknown";
}

function dedupeItems(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  const output: NewsItem[] = [];
  for (const item of items) {
    const key = `${item.url}|${item.title.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(item);
  }
  return output;
}

function stableId(value: string): string {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index);
  }
  return `followin-${(hash >>> 0).toString(16)}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
