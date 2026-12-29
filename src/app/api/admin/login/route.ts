import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import {
  isAdminAuthConfigured,
  setAdminSessionCookie,
  verifyAdminPasscode,
} from '@/lib/admin-auth';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  getClientIp,
  isJsonContentType,
  isSameOriginRequest,
  readBoundedJson,
} from '@/lib/security';
import { adminLoginSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    if (!isSameOriginRequest(req)) {
      return apiError(403, 'FORBIDDEN_ORIGIN', 'Nguồn yêu cầu không hợp lệ.', { requestId });
    }
    if (!isJsonContentType(req)) {
      return apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Chỉ chấp nhận Content-Type: application/json.', {
        requestId,
      });
    }
    if (!isAdminAuthConfigured()) {
      return apiError(
        503,
        'ADMIN_AUTH_UNAVAILABLE',
        'Chưa cấu hình biến môi trường ADMIN_PASSCODE trên máy chủ.',
        { requestId }
      );
    }

    const ip = getClientIp(req);
    const rate = await checkRateLimit('admin-login', ip, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.allowed) {
      return apiError(429, 'RATE_LIMITED', 'Bạn thử sai quá nhiều lần. Vui lòng chờ ít phút.', {
        requestId,
        headers: {
          'Retry-After': String(rate.retryAfterSeconds),
        },
      });
    }

    const rawBody = await readBoundedJson(req, 2048);
    const parsed = adminLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Vui lòng nhập mật khẩu quản trị hợp lệ.', {
        requestId,
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    if (!verifyAdminPasscode(parsed.data.passcode)) {
      return apiError(401, 'INVALID_CREDENTIALS', 'Mật khẩu quản trị không chính xác.', {
        requestId,
      });
    }

    const res = apiOk(
      { authenticated: true },
      { headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId } }
    );
    setAdminSessionCookie(res, req);
    return res;
  } catch (error) {
    return handleApiError(error, 'admin-login', requestId);
  }
}

export async function GET() {
  return methodNotAllowed('POST');
}
