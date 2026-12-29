/**
 * Allowlist cứng phía server — tuyệt đối KHÔNG nhận URL từ query/body người dùng
 * để ngăn chặn triệt để lỗ hổng SSRF (Server-Side Request Forgery).
 */
const STATUS_ALLOWLIST = Object.freeze({
  zzzstream: 'https://zzzstream.vercel.app',
} as const);

const CACHE_TTL_MS = 60 * 1000; // 60 giây
const FETCH_TIMEOUT_MS = 4000; // 4 giây

export interface ServiceStatusPayload {
  service: keyof typeof STATUS_ALLOWLIST;
  status: 'online' | 'offline';
  latencyMs: number | null;
  checkedAt: string;
  cached: boolean;
}

interface CacheEntry {
  value: ServiceStatusPayload;
  expiresAt: number;
}

interface GlobalStatusState {
  __vtStatusCache?: CacheEntry;
  __vtStatusInFlight?: Promise<ServiceStatusPayload>;
}

const g = globalThis as typeof globalThis & GlobalStatusState;

async function probeTarget(targetUrl: string): Promise<{ online: boolean; latencyMs: number | null }> {
  const startedAt = Date.now();
  try {
    let response = await fetch(targetUrl, {
      method: 'HEAD',
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': 'ProfileVanTin-HealthProbe/1.0',
      },
    });

    if (response.status === 405 || response.status === 501) {
      response = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          'User-Agent': 'ProfileVanTin-HealthProbe/1.0',
        },
      });
    }

    const latencyMs = Math.max(1, Date.now() - startedAt);
    const online = response.status >= 200 && response.status < 400;
    return { online, latencyMs };
  } catch {
    return { online: false, latencyMs: null };
  }
}

export async function getZzzStreamStatus(): Promise<ServiceStatusPayload> {
  const now = Date.now();

  if (g.__vtStatusCache && g.__vtStatusCache.expiresAt > now) {
    return {
      ...g.__vtStatusCache.value,
      cached: true,
    };
  }

  if (g.__vtStatusInFlight) {
    const shared = await g.__vtStatusInFlight;
    return { ...shared, cached: true };
  }

  g.__vtStatusInFlight = (async () => {
    const probe = await probeTarget(STATUS_ALLOWLIST.zzzstream);
    const fresh: ServiceStatusPayload = {
      service: 'zzzstream',
      status: probe.online ? 'online' : 'offline',
      latencyMs: probe.latencyMs,
      checkedAt: new Date().toISOString(),
      cached: false,
    };

    g.__vtStatusCache = {
      value: fresh,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return fresh;
  })();

  try {
    return await g.__vtStatusInFlight;
  } finally {
    g.__vtStatusInFlight = undefined;
  }
}
