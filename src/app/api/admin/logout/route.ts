import type { NextRequest } from 'next/server';
import { apiError, apiOk, getRequestId, methodNotAllowed } from '@/lib/api-response';
import { clearAdminSessionCookie } from '@/lib/admin-auth';
import { isSameOriginRequest } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isSameOriginRequest(req)) {
    return apiError(403, 'FORBIDDEN_ORIGIN', 'Nguồn yêu cầu không hợp lệ.', { requestId });
  }
  const res = apiOk(
    { authenticated: false },
    { headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId } }
  );
  clearAdminSessionCookie(res, req);
  return res;
}

export async function GET() {
  return methodNotAllowed('POST');
}
