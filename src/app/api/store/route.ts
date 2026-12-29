import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOkWithEtag,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { getAccountOffers } from '@/lib/catalog-repo';
import { TELEGRAM_STORE_CONTACT } from '@/data/catalog';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/security';
import { storeQuerySchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    const ip = getClientIp(req);
    const rate = await checkRateLimit('store-read', ip, {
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

    const rawCategory = req.nextUrl.searchParams.get('category') ?? 'all';
    const parsed = storeQuerySchema.safeParse({ category: rawCategory });
    if (!parsed.success) {
      return apiError(
        400,
        'INVALID_QUERY',
        'Tham số category chỉ chấp nhận: all, ai, design, study, media hoặc custom.',
        {
          requestId,
          fieldErrors: parsed.error.flatten().fieldErrors,
        }
      );
    }

    const items = await getAccountOffers(parsed.data.category);

    return apiOkWithEtag(
      req,
      {
        category: parsed.data.category,
        total: items.length,
        contact: TELEGRAM_STORE_CONTACT,
        items,
      },
      {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'X-RateLimit-Limit': String(rate.limit),
        'X-RateLimit-Remaining': String(rate.remaining),
      }
    );
  } catch (error) {
    return handleApiError(error, 'store', requestId);
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
