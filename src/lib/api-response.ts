import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { InvalidJsonError, PayloadTooLargeError } from '@/lib/security';

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[] | undefined>;
  };
}

export function getRequestId(req?: NextRequest): string {
  const incoming = req?.headers.get('x-request-id');
  if (incoming && /^[A-Za-z0-9_-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

export function computeWeakEtag(payload: unknown): string {
  const serialized = JSON.stringify(payload);
  const hash = crypto.createHash('sha256').update(serialized).digest('hex').slice(0, 20);
  return `W/"${hash}"`;
}

export function isEtagMatch(req: NextRequest, etag: string): boolean {
  const ifNoneMatch = req.headers.get('if-none-match');
  if (!ifNoneMatch) return false;
  return ifNoneMatch
    .split(',')
    .map((tag) => tag.trim())
    .some((tag) => tag === etag || tag === '*');
}

export function apiOk<T>(data: T, init?: ResponseInit): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ ok: true, data }, init);
}

export function apiOkWithEtag<T>(
  req: NextRequest,
  data: T,
  headers: Record<string, string> = {}
): NextResponse {
  const requestId = getRequestId(req);
  const etag = computeWeakEtag(data);
  const mergedHeaders: Record<string, string> = {
    ...headers,
    ETag: etag,
    'X-Request-Id': requestId,
  };

  if (isEtagMatch(req, etag)) {
    return new NextResponse(null, {
      status: 304,
      headers: mergedHeaders,
    });
  }

  return NextResponse.json({ ok: true, data }, { status: 200, headers: mergedHeaders });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  options?: {
    headers?: HeadersInit;
    fieldErrors?: Record<string, string[] | undefined>;
    requestId?: string;
  }
): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody = {
    ok: false,
    error: {
      code,
      message,
      ...(options?.fieldErrors ? { fieldErrors: options.fieldErrors } : {}),
    },
  };

  const merged = new Headers(options?.headers);
  if (options?.requestId) {
    merged.set('X-Request-Id', options.requestId);
  } else if (!merged.has('X-Request-Id')) {
    merged.set('X-Request-Id', crypto.randomUUID());
  }

  return NextResponse.json(body, {
    status,
    headers: merged,
  });
}

export function methodNotAllowed(allowedMethods: string): NextResponse<ApiErrorBody> {
  return apiError(405, 'METHOD_NOT_ALLOWED', 'Phương thức HTTP này không được hỗ trợ.', {
    headers: { Allow: allowedMethods },
  });
}

/**
 * Xử lý lỗi tập trung — tuyệt đối không rò rỉ stack trace, đường dẫn file hay secret ra client.
 */
export function handleApiError(
  error: unknown,
  routeName: string,
  requestId?: string
): NextResponse<ApiErrorBody> {
  if (error instanceof PayloadTooLargeError) {
    return apiError(413, 'PAYLOAD_TOO_LARGE', error.message, { requestId });
  }
  if (error instanceof InvalidJsonError) {
    return apiError(400, 'INVALID_JSON', error.message, { requestId });
  }

  console.error(
    `[api:${routeName}] Unhandled error:`,
    error instanceof Error ? error.name : 'UnknownError'
  );

  return apiError(500, 'INTERNAL_ERROR', 'Hệ thống đang bận, vui lòng thử lại sau ít phút.', {
    requestId,
  });
}
