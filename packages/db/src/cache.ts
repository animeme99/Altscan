import Redis from "ioredis";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export interface CacheStatus {
  available: boolean;
  backend: "redis" | "file";
  message: string;
}

export interface JsonCache {
  getJson<T>(key: string): Promise<T | null>;
  setJson<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  status(): CacheStatus;
  disconnect(): void;
}

export function createJsonCache(redisUrl: string): JsonCache {
  const fileCacheDir = join(findWorkspaceRoot(), ".tmp", "runtime-cache");
  let redis: Redis | null = null;
  let redisAvailable = false;
  let lastMessage = "Redis not connected yet; using file fallback.";
  let lastAttemptAt = 0;

  function filePath(key: string): string {
    const safe = Buffer.from(key).toString("base64url");
    return join(fileCacheDir, `${safe}.json`);
  }

  function ensureFileCacheDir() {
    mkdirSync(fileCacheDir, { recursive: true });
  }

  async function getRedis(): Promise<Redis | null> {
    const now = Date.now();
    if (redis && redisAvailable) return redis;
    if (now - lastAttemptAt < 5000) return null;
    lastAttemptAt = now;

    const client = new Redis(redisUrl, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 0,
      connectTimeout: 750,
      retryStrategy: () => null
    });
    client.on("error", () => {
      redisAvailable = false;
    });

    try {
      await client.connect();
      redis = client;
      redisAvailable = true;
      lastMessage = "Redis cache connected.";
      return redis;
    } catch (error) {
      redisAvailable = false;
      const reason = error instanceof Error ? error.message : "Redis connection failed.";
      lastMessage = `Redis unavailable (${reason}); file fallback active.`;
      client.disconnect();
      return null;
    }
  }

  return {
    async getJson<T>(key: string): Promise<T | null> {
      const client = await getRedis();
      if (client) {
        try {
          const raw = await client.get(key);
          return raw ? (JSON.parse(raw) as T) : null;
        } catch (error) {
          redisAvailable = false;
          const reason = error instanceof Error ? error.message : "Redis read failed.";
          lastMessage = `Redis unavailable (${reason}); file fallback active.`;
        }
      }

      try {
        const path = filePath(key);
        if (!existsSync(path)) return null;
        const cached = JSON.parse(readFileSync(path, "utf8")) as { value: unknown; expiresAt: number };
        if (cached.expiresAt <= Date.now()) {
          rmSync(path, { force: true });
          return null;
        }
        return cached.value as T;
      } catch {
        return null;
      }
    },

    async setJson<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
      const raw = JSON.stringify(value);
      const client = await getRedis();
      if (client) {
        try {
          await client.set(key, raw, "EX", ttlSeconds);
          return;
        } catch (error) {
          redisAvailable = false;
          const reason = error instanceof Error ? error.message : "Redis write failed.";
          lastMessage = `Redis unavailable (${reason}); file fallback active.`;
        }
      }

      ensureFileCacheDir();
      writeFileSync(
        filePath(key),
        JSON.stringify({
          value,
          expiresAt: Date.now() + ttlSeconds * 1000
        }),
        "utf8"
      );
    },

    status(): CacheStatus {
      return {
        available: redisAvailable,
        backend: redisAvailable ? "redis" : "file",
        message: lastMessage
      };
    },

    disconnect(): void {
      redis?.disconnect();
      redis = null;
      redisAvailable = false;
    }
  };
}

function findWorkspaceRoot(): string {
  let current = process.cwd();
  for (let depth = 0; depth < 8; depth += 1) {
    try {
      const packagePath = join(current, "package.json");
      if (existsSync(packagePath)) {
        const packageJson = JSON.parse(readFileSync(packagePath, "utf8")) as { workspaces?: unknown };
        if (packageJson.workspaces) return current;
      }
    } catch {
      // Keep walking upward.
    }
    const parent = dirname(current);
    if (parent === current) return process.cwd();
    current = parent;
  }
  return process.cwd();
}
