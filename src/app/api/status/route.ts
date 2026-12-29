import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOkWithEtag,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/security';
import { getZzzStreamStatus } from '@/lib/status-service';

export const dynamic = 'force-dynamic';

/**
 * Không nhận bất kỳ tham số URL nào từ client (chống SSRF tuyệt đối).
 * Danh sách đích kiểm tra nằm trong allowlist cứng ở status-service.ts.
 * Hỗ trợ ?refresh=1 với rate-limit riêng 10 req/phút/IP chống bypass cache.
 */
export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    const refreshParam = req.nextUrl.searchParams.get('refresh');
    const forceRefresh = refreshParam === '1' || refreshParam === 'true';

    if (forceRefresh) {
      const ip = getClientIp(req);
      const rate = await checkRateLimit('status-refresh', ip, {
        limit: 10,
        windowMs: 60 * 1000,
      });

      if (!rate.allowed) {
        return apiError(
          429,
          'RATE_LIMITED',
          `Bạn làm mới trạng thái quá nhanh. Thử lại sau ${rate.retryAfterSeconds} giây.`,
          {
            requestId,
            headers: {
              'Retry-After': String(rate.retryAfterSeconds),
              'X-RateLimit-Limit': String(rate.limit),
              'X-RateLimit-Remaining': '0',
            },
          }
        );
      }
    }

    const result = await getZzzStreamStatus({ forceRefresh });

    return apiOkWithEtag(req, result, {
      'Cache-Control': forceRefresh
        ? 'no-store'
        : 'public, s-maxage=60, stale-while-revalidate=60',
    });
  } catch (error) {
    return handleApiError(error, 'status', requestId);
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
