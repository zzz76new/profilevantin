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

export function apiOk<T>(data: T, init?: ResponseInit): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ ok: true, data }, init);
}

export function apiError(
  status: number,
  code: string,
  message: string,
  options?: {
    headers?: HeadersInit;
    fieldErrors?: Record<string, string[] | undefined>;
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

  return NextResponse.json(body, {
    status,
    headers: options?.headers,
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
export function handleApiError(error: unknown, routeName: string): NextResponse<ApiErrorBody> {
  if (error instanceof PayloadTooLargeError) {
    return apiError(413, 'PAYLOAD_TOO_LARGE', error.message);
  }
  if (error instanceof InvalidJsonError) {
    return apiError(400, 'INVALID_JSON', error.message);
  }

  console.error(
    `[api:${routeName}] Unhandled error:`,
    error instanceof Error ? error.name : 'UnknownError'
  );

  return apiError(500, 'INTERNAL_ERROR', 'Hệ thống đang bận, vui lòng thử lại sau ít phút.');
}
