import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOkWithEtag,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { getFreeResources } from '@/lib/catalog-repo';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/security';
import { resourcesQuerySchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    const ip = getClientIp(req);
    const rate = await checkRateLimit('resources-read', ip, {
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

    const rawKind = req.nextUrl.searchParams.get('kind') ?? 'all';
    const rawFormat = req.nextUrl.searchParams.get('format') ?? 'all';
    const rawQuery = req.nextUrl.searchParams.get('q') ?? '';
    const parsed = resourcesQuerySchema.safeParse({
      kind: rawKind,
      format: rawFormat === 'all' ? 'all' : rawFormat.toUpperCase(),
      q: rawQuery,
    });

    if (!parsed.success) {
      return apiError(
        400,
        'INVALID_QUERY',
        'Tham số không hợp lệ (kind: all|skill|academic|link, format: all|LINK|SKILL|PDF|DOCX|PPTX|TXT|APK|EXE|ZIP).',
        {
          requestId,
          fieldErrors: parsed.error.flatten().fieldErrors,
        }
      );
    }

    const items = await getFreeResources(parsed.data.kind, parsed.data.q, parsed.data.format);

    return apiOkWithEtag(
      req,
      {
        kind: parsed.data.kind,
        format: parsed.data.format,
        query: parsed.data.q || undefined,
        total: items.length,
        items,
      },
      {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        'X-RateLimit-Limit': String(rate.limit),
        'X-RateLimit-Remaining': String(rate.remaining),
      }
    );
  } catch (error) {
    return handleApiError(error, 'resources', requestId);
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
