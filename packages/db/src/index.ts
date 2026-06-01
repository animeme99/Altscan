export const migrationFiles = ["0001_init.sql"] as const;

export * from "./cache";

export interface RedisKeyDesign {
  dashboardSnapshot: string;
  scannerSnapshot: string;
  coinDetail: (symbol: string) => string;
  sourceStatus: string;
  newsSnapshot: string;
  marketLabSnapshot: string;
  derivativesSnapshot: (symbol: string) => string;
}

export const redisKeys: RedisKeyDesign = {
  dashboardSnapshot: "altintel:latest:dashboard",
  scannerSnapshot: "altintel:latest:scanner",
  coinDetail: (symbol) => `altintel:latest:coin:${symbol.toUpperCase()}`,
  sourceStatus: "altintel:latest:source-status",
  newsSnapshot: "altintel:latest:news",
  marketLabSnapshot: "altintel:latest:market-lab",
  derivativesSnapshot: (symbol) => `altintel:latest:derivatives:${symbol.toUpperCase()}`
};

export const redisTtlSeconds = {
  dashboardSnapshot: 90,
  scannerSnapshot: 60,
  coinDetail: 180,
  sourceStatus: 120,
  newsSnapshot: 300,
  marketLabSnapshot: 90,
  derivativesSnapshot: 180
} as const;
