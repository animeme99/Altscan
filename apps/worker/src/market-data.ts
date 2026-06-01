import type { DataSourceStatus, ExchangeId, MarketDataAdapter, MarketSnapshot, SourceFreshness } from "@altintel/core";
import { scannerRows } from "@altintel/core";

type MarketExchange = Extract<ExchangeId, "BINANCE" | "MEXC">;

interface ExchangeRestConfig {
  exchange: MarketExchange;
  restBaseUrl: string;
}

interface BinanceTicker24h {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  quoteVolume: string;
  volume: string;
}

interface BinanceBookTicker {
  symbol: string;
  bidPrice: string;
  askPrice: string;
}

function numberOrZero(value: string | number | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function sourceStatus(exchange: MarketExchange, status: DataSourceStatus["status"], message: string, latencyMs?: number): SourceFreshness {
  return {
    source: exchange,
    status,
    lastUpdatedAt: new Date().toISOString(),
    latencyMs
  };
}

export class ExchangeRestTickerAdapter implements MarketDataAdapter {
  readonly exchange: MarketExchange;
  private readonly restBaseUrl: string;
  private snapshots = new Map<string, MarketSnapshot>();
  private status: DataSourceStatus;

  constructor(config: ExchangeRestConfig) {
    this.exchange = config.exchange;
    this.restBaseUrl = config.restBaseUrl;
    this.status = {
      key: `${config.exchange.toLowerCase()}_market`,
      displayName: `${config.exchange} Market Data`,
      source: config.exchange,
      category: "market",
      status: "UNKNOWN",
      lastUpdatedAt: new Date().toISOString(),
      message: "Adapter not connected yet."
    };
  }

  async connect(): Promise<void> {
    this.status = {
      ...this.status,
      status: "ONLINE",
      lastUpdatedAt: new Date().toISOString(),
      message: `${this.exchange} REST reconciliation ready. WebSocket handoff is the next collector step.`
    };
  }

  async subscribeTicker(symbols: string[]): Promise<void> {
    const startedAt = performance.now();
    try {
      const tickers = await this.fetchTicker24h(symbols);
      const books = await this.fetchBookTickers(symbols);
      const bookBySymbol = new Map(books.map((book) => [book.symbol, book]));
      for (const ticker of tickers) {
        const symbol = ticker.symbol.toUpperCase();
        const row = scannerRows.find((item) => item.symbol === symbol);
        if (!row) continue;
        const price = numberOrZero(ticker.lastPrice);
        const book = bookBySymbol.get(symbol);
        const bid = numberOrZero(book?.bidPrice) || price;
        const ask = numberOrZero(book?.askPrice) || price;
        const spreadPct = price > 0 ? ((ask - bid) / price) * 100 : row.market.spreadPct;
        const latencyMs = Math.round(performance.now() - startedAt);
        this.snapshots.set(symbol, {
          ...row.market,
          exchange: this.exchange,
          price,
          priceChange24hPct: numberOrZero(ticker.priceChangePercent),
          quoteVolume24h: numberOrZero(ticker.quoteVolume),
          volume24h: numberOrZero(ticker.volume),
          bid,
          ask,
          spreadPct: Number(spreadPct.toFixed(4)),
          updatedAt: new Date().toISOString(),
          sourceStatus: sourceStatus(this.exchange, "ONLINE", "Market data refreshed.", latencyMs)
        });
      }
      this.status = {
        ...this.status,
        status: "ONLINE",
        latencyMs: Math.round(performance.now() - startedAt),
        lastUpdatedAt: new Date().toISOString(),
        message: `${this.exchange} refreshed ${this.snapshots.size} symbols.`
      };
    } catch (error) {
      this.status = {
        ...this.status,
        status: this.snapshots.size > 0 ? "STALE" : "DEGRADED",
        lastUpdatedAt: new Date().toISOString(),
        message: error instanceof Error ? error.message : `${this.exchange} refresh failed.`
      };
    }
  }

  async subscribeKlines(_symbols: string[], _interval: string): Promise<void> {
    return;
  }

  async subscribeBookTicker(symbols: string[]): Promise<void> {
    await this.subscribeTicker(symbols);
  }

  async getSnapshot(symbol: string): Promise<MarketSnapshot> {
    const normalized = symbol.toUpperCase();
    const cached = this.snapshots.get(normalized);
    if (cached) return cached;
    const row = scannerRows.find((item) => item.symbol === normalized) ?? scannerRows[0];
    return {
      ...row.market,
      exchange: this.exchange,
      updatedAt: new Date().toISOString(),
      sourceStatus: sourceStatus(this.exchange, this.status.status, this.status.message, this.status.latencyMs)
    };
  }

  getStatus(): DataSourceStatus {
    return this.status;
  }

  private async fetchTicker24h(symbols: string[]): Promise<BinanceTicker24h[]> {
    if (this.exchange === "BINANCE") {
      const params = new URLSearchParams({ symbols: JSON.stringify(symbols) });
      const response = await fetch(`${this.restBaseUrl}/api/v3/ticker/24hr?${params.toString()}`);
      if (!response.ok) throw new Error(`Binance ticker failed with ${response.status}.`);
      return (await response.json()) as BinanceTicker24h[];
    }

    const results = await Promise.all(
      symbols.map(async (symbol) => {
        const response = await fetch(`${this.restBaseUrl}/api/v3/ticker/24hr?symbol=${symbol}`);
        if (!response.ok) throw new Error(`MEXC ticker failed with ${response.status}.`);
        return (await response.json()) as BinanceTicker24h;
      })
    );
    return results;
  }

  private async fetchBookTickers(symbols: string[]): Promise<BinanceBookTicker[]> {
    if (this.exchange === "BINANCE") {
      const params = new URLSearchParams({ symbols: JSON.stringify(symbols) });
      const response = await fetch(`${this.restBaseUrl}/api/v3/ticker/bookTicker?${params.toString()}`);
      if (!response.ok) throw new Error(`Binance book ticker failed with ${response.status}.`);
      return (await response.json()) as BinanceBookTicker[];
    }

    return Promise.all(
      symbols.map(async (symbol) => {
        const response = await fetch(`${this.restBaseUrl}/api/v3/ticker/bookTicker?symbol=${symbol}`);
        if (!response.ok) throw new Error(`MEXC book ticker failed with ${response.status}.`);
        return (await response.json()) as BinanceBookTicker;
      })
    );
  }
}

export function createMarketAdapters() {
  return {
    primary: new ExchangeRestTickerAdapter({
      exchange: "BINANCE",
      restBaseUrl: "https://api.binance.com"
    }),
    fallback: new ExchangeRestTickerAdapter({
      exchange: "MEXC",
      restBaseUrl: "https://api.mexc.com"
    })
  };
}
