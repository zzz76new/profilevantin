/**
 * Allowlist cứng phía server — tuyệt đối KHÔNG nhận URL từ query/body người dùng
 * để ngăn chặn triệt để lỗ hổng SSRF (Server-Side Request Forgery).
 */
const STATUS_ALLOWLIST = Object.freeze({
  zzzstream: 'https://zzzstream.vercel.app',
} as const);

const CACHE_TTL_MS = 60 * 1000; // 60 giây
const FETCH_TIMEOUT_MS = 4000; // 4 giây
const MAX_SAMPLES = 10;

export interface StatusSample {
  status: 'online' | 'offline';
  latencyMs: number | null;
  httpStatus: number | null;
  checkedAt: string;
}

export interface ServiceStatusPayload {
  service: keyof typeof STATUS_ALLOWLIST;
  status: 'online' | 'offline';
  httpStatus: number | null;
  latencyMs: number | null;
  avgLatencyMs: number | null;
  uptimePercent: number;
  checkedAt: string;
  cached: boolean;
  samples: StatusSample[];
}

interface CacheEntry {
  value: ServiceStatusPayload;
  expiresAt: number;
}

interface GlobalStatusState {
  __vtStatusCache?: CacheEntry;
  __vtStatusHistory?: StatusSample[];
  __vtStatusInFlight?: Promise<ServiceStatusPayload>;
}

const g = globalThis as typeof globalThis & GlobalStatusState;

async function probeTarget(
  targetUrl: string
): Promise<{ online: boolean; httpStatus: number | null; latencyMs: number | null }> {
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
    return { online, httpStatus: response.status, latencyMs };
  } catch {
    return { online: false, httpStatus: null, latencyMs: null };
  }
}

function summarizeHistory(history: StatusSample[]): {
  avgLatencyMs: number | null;
  uptimePercent: number;
} {
  if (history.length === 0) {
    return { avgLatencyMs: null, uptimePercent: 100 };
  }

  const onlineCount = history.filter((s) => s.status === 'online').length;
  const uptimePercent = Math.round((onlineCount / history.length) * 1000) / 10;
  const validLatencies = history
    .map((s) => s.latencyMs)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  const avgLatencyMs =
    validLatencies.length > 0
      ? Math.round(validLatencies.reduce((sum, v) => sum + v, 0) / validLatencies.length)
      : null;

  return { avgLatencyMs, uptimePercent };
}

export async function getZzzStreamStatus(
  options: { forceRefresh?: boolean } = {}
): Promise<ServiceStatusPayload> {
  const now = Date.now();
  const forceRefresh = Boolean(options.forceRefresh);

  if (!forceRefresh && g.__vtStatusCache && g.__vtStatusCache.expiresAt > now) {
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
    const checkedAt = new Date().toISOString();

    const sample: StatusSample = {
      status: probe.online ? 'online' : 'offline',
      latencyMs: probe.latencyMs,
      httpStatus: probe.httpStatus,
      checkedAt,
    };

    const history = [...(g.__vtStatusHistory ?? []), sample].slice(-MAX_SAMPLES);
    g.__vtStatusHistory = history;

    const { avgLatencyMs, uptimePercent } = summarizeHistory(history);

    const fresh: ServiceStatusPayload = {
      service: 'zzzstream',
      status: sample.status,
      httpStatus: sample.httpStatus,
      latencyMs: sample.latencyMs,
      avgLatencyMs,
      uptimePercent,
      checkedAt,
      cached: false,
      samples: history,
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
