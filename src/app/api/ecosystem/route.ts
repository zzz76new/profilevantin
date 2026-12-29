import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOkWithEtag,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { getEcosystemProjects, getEcosystemSummary } from '@/lib/ecosystem-repo';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/security';
import { ecosystemQuerySchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    const ip = getClientIp(req);
    const rate = await checkRateLimit('ecosystem-read', ip, {
      limit: 120,
      windowMs: 60 * 1000,
    });

    if (!rate.allowed) {
      return apiError(429, 'RATE_LIMITED', 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau.', {
        requestId,
        headers: {
          'Retry-After': String(rate.retryAfterSeconds),
          'X-RateLimit-Limit': String(rate.limit),
          'X-RateLimit-Remaining': '0',
        },
      });
    }

    const rawStatus = req.nextUrl.searchParams.get('status') ?? 'all';
    const rawQuery = req.nextUrl.searchParams.get('q') ?? '';
    const parsed = ecosystemQuerySchema.safeParse({ status: rawStatus, q: rawQuery });

    if (!parsed.success) {
      return apiError(
        400,
        'INVALID_QUERY',
        'Tham số truy vấn không hợp lệ (status: all|live|coming_soon, q tối đa 50 ký tự).',
        {
          requestId,
          fieldErrors: parsed.error.flatten().fieldErrors,
        }
      );
    }

    const [items, summary] = await Promise.all([
      getEcosystemProjects(parsed.data.status, parsed.data.q),
      getEcosystemSummary(),
    ]);

    return apiOkWithEtag(
      req,
      {
        filter: parsed.data.status,
        query: parsed.data.q || undefined,
        total: items.length,
        summary,
        items,
      },
      {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'X-RateLimit-Limit': String(rate.limit),
        'X-RateLimit-Remaining': String(rate.remaining),
      }
    );
  } catch (error) {
    return handleApiError(error, 'ecosystem', requestId);
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
