import { getServerEnv } from '@/lib/env';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export interface RateLimitStore {
  check(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
}

interface GlobalRateLimitState {
  __vtRateLimitBuckets?: Map<string, number[]>;
  __vtRateLimitLastSweep?: number;
}

const SWEEP_INTERVAL_MS = 5 * 60 * 1000;

class MemorySlidingWindowStore implements RateLimitStore {
  private getBuckets(): Map<string, number[]> {
    const g = globalThis as typeof globalThis & GlobalRateLimitState;
    if (!g.__vtRateLimitBuckets) {
      g.__vtRateLimitBuckets = new Map<string, number[]>();
    }
    return g.__vtRateLimitBuckets;
  }

  private maybeSweep(now: number, windowMs: number): void {
    const g = globalThis as typeof globalThis & GlobalRateLimitState;
    const lastSweep = g.__vtRateLimitLastSweep ?? 0;
    if (now - lastSweep < SWEEP_INTERVAL_MS) return;

    g.__vtRateLimitLastSweep = now;
    const buckets = this.getBuckets();
    const cutoff = now - windowMs;
    for (const [k, timestamps] of buckets.entries()) {
      const alive = timestamps.filter((t) => t > cutoff);
      if (alive.length === 0) {
        buckets.delete(k);
      } else {
        buckets.set(k, alive);
      }
    }
  }

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    this.maybeSweep(now, windowMs);

    const buckets = this.getBuckets();
    const cutoff = now - windowMs;
    const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

    if (existing.length >= limit) {
      const oldest = existing[0] ?? now;
      const resetAt = oldest + windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
      buckets.set(key, existing);
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }

    existing.push(now);
    buckets.set(key, existing);

    const resetAt = (existing[0] ?? now) + windowMs;
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - existing.length),
      resetAt,
      retryAfterSeconds: 0,
    };
  }
}

class UpstashSlidingWindowStore implements RateLimitStore {
  constructor(
    private readonly url: string,
    private readonly token: string
  ) {}

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    const now = Date.now();
    const cutoff = now - windowMs;
    const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;

    const pipeline = [
      ['ZREMRANGEBYSCORE', key, '0', String(cutoff)],
      ['ZCARD', key],
      ['ZADD', key, String(now), member],
      ['PEXPIRE', key, String(windowMs)],
    ];

    const res = await fetch(`${this.url.replace(/\/+$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pipeline),
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Upstash pipeline HTTP ${res.status}`);
    }

    const payload = (await res.json()) as Array<{ result?: number }>;
    const currentCount = Number(payload[1]?.result ?? 0);

    if (currentCount >= limit) {
      const retryAfterSeconds = Math.max(1, Math.ceil(windowMs / 1000));
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt: now + windowMs,
        retryAfterSeconds,
      };
    }

    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - currentCount - 1),
      resetAt: now + windowMs,
      retryAfterSeconds: 0,
    };
  }
}

const memoryFallback = new MemorySlidingWindowStore();

export async function checkRateLimit(
  namespace: string,
  identifier: string,
  options: { limit?: number; windowMs?: number } = {}
): Promise<RateLimitResult> {
  const limit = options.limit ?? 5;
  const windowMs = options.windowMs ?? 10 * 60 * 1000; // 10 phút
  const key = `rl:${namespace}:${identifier}`;

  const env = getServerEnv();
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const upstash = new UpstashSlidingWindowStore(
        env.UPSTASH_REDIS_REST_URL,
        env.UPSTASH_REDIS_REST_TOKEN
      );
      return await upstash.check(key, limit, windowMs);
    } catch (error) {
      console.warn('[rate-limit] Upstash lỗi, chuyển sang fallback bộ nhớ:', error instanceof Error ? error.message : 'unknown');
    }
  }

  return memoryFallback.check(key, limit, windowMs);
}
