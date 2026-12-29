import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { sendContactNotification } from '@/lib/notifier';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  MAX_CONTACT_PAYLOAD_BYTES,
  MIN_FORM_FILL_TIME_MS,
  computeContactFingerprint,
  getClientIp,
  reserveContact,
  isJsonContentType,
  isSameOriginRequest,
  readBoundedJson,
} from '@/lib/security';
import { contactPayloadSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    // 1. Kiểm tra Content-Type bắt buộc là application/json
    if (!isJsonContentType(req)) {
      return apiError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Yêu cầu bắt buộc sử dụng Content-Type: application/json.',
        { requestId }
      );
    }

    // 2. Chống CSRF cơ bản (Origin / Referer / Sec-Fetch-Site)
    if (!isSameOriginRequest(req)) {
      return apiError(403, 'FORBIDDEN_ORIGIN', 'Nguồn gửi yêu cầu không hợp lệ.', {
        requestId,
      });
    }

    // 3. Đọc body có giới hạn <= 8KB (chống Payload / Chunked DoS)
    const rawBody = await readBoundedJson(req, MAX_CONTACT_PAYLOAD_BYTES);

    // 4. Sliding-Window Rate Limiting theo IP (tối đa 5 lần / 10 phút)
    const ip = getClientIp(req);
    const rate = await checkRateLimit('contact', ip, {
      limit: 5,
      windowMs: 10 * 60 * 1000,
    });

    const rateHeaders: Record<string, string> = {
      'X-Request-Id': requestId,
      'X-RateLimit-Limit': String(rate.limit),
      'X-RateLimit-Remaining': String(rate.remaining),
      'X-RateLimit-Reset': String(Math.ceil(rate.resetAt / 1000)),
    };

    if (!rate.allowed) {
      return apiError(
        429,
        'RATE_LIMITED',
        `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${rate.retryAfterSeconds} giây.`,
        {
          requestId,
          headers: {
            ...rateHeaders,
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      );
    }

    // 5. Parse, chuẩn hóa Unicode NFC, sanitize & lọc URL spam bằng Zod
    const parsed = contactPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        400,
        'VALIDATION_ERROR',
        'Thông tin liên hệ chưa hợp lệ. Vui lòng kiểm tra lại các trường bên dưới.',
        {
          requestId,
          headers: rateHeaders,
          fieldErrors: parsed.error.flatten().fieldErrors,
        }
      );
    }

    const { name, email, message, website, startedAt } = parsed.data;

    // 6a. Lớp chống bot 1: Honeypot ẩn (im lặng trả 200 để bot không biết bị chặn)
    if (website.trim().length > 0) {
      return apiOk(
        {
          received: true,
          message: 'Đã nhận thông tin liên hệ của bạn. Cảm ơn bạn đã kết nối!',
        },
        { headers: rateHeaders }
      );
    }

    // 6b. Lớp chống bot 2: Minimum fill-time >= 2 giây
    const now = Date.now();
    const elapsed = now - startedAt;
    if (elapsed < MIN_FORM_FILL_TIME_MS || startedAt > now + 5000) {
      return apiError(
        400,
        'SUBMITTED_TOO_FAST',
        'Thao tác gửi diễn ra quá nhanh. Vui lòng đợi vài giây rồi thử lại.',
        { requestId, headers: rateHeaders }
      );
    }

    // 6c. Chống gửi trùng lặp (SHA-256 fingerprint trong 15 phút)
    const fingerprint = computeContactFingerprint(ip, email, message);
    const release = reserveContact(fingerprint);
    if (!release) {
      return apiError(
        409,
        'DUPLICATE_SUBMISSION',
        'Tin nhắn giống hệt vừa được gửi gần đây. Vui lòng không gửi lại liên tiếp.',
        { requestId, headers: rateHeaders }
      );
    }

    const delivery = await sendContactNotification({
      name,
      email,
      message,
      ip,
      submittedAt: new Date(now).toISOString(),
    }).catch(() => {
      console.error('[contact] Notification failed', requestId);
      return null;
    });

    if (!delivery) {
      release();
      return apiError(
        503,
        'CONTACT_UNAVAILABLE',
        'Chưa gửi được tin nhắn. Bạn có thể thử lại sau hoặc liên hệ trực tiếp qua TikTok.',
        { requestId, headers: rateHeaders }
      );
    }

    return apiOk(
      {
        received: true,
        message: 'Tin nhắn đã được gửi thành công. Tín sẽ phản hồi bạn sớm nhất có thể.',
      },
      { headers: rateHeaders }
    );
  } catch (error) {
    return handleApiError(error, 'contact', requestId);
  }
}

export async function GET() {
  return methodNotAllowed('POST');
}
