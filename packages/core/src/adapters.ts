import type { ExchangeId, MarketSnapshot } from "./types";

export interface MarketDataAdapter {
  exchange: Extract<ExchangeId, "BINANCE" | "MEXC">;
  connect(): Promise<void>;
  subscribeTicker(symbols: string[]): Promise<void>;
  subscribeKlines(symbols: string[], interval: string): Promise<void>;
  subscribeBookTicker(symbols: string[]): Promise<void>;
  getSnapshot(symbol: string): Promise<MarketSnapshot>;
}

export interface CollectorHealth {
  exchange: Extract<ExchangeId, "BINANCE" | "MEXC">;
  connected: boolean;
  lastMessageAt: string | null;
  stale: boolean;
  reconnectCount: number;
  message: string;
}
