import type { NextRequest } from 'next/server';
import { apiOk, getRequestId, handleApiError, methodNotAllowed } from '@/lib/api-response';
import { isAdminAuthConfigured, isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { getCatalogHealth } from '@/lib/catalog-repo';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    const authConfigured = isAdminAuthConfigured();
    const authenticated = authConfigured && isAdminRequestAuthenticated(req);
    const health = await getCatalogHealth(authenticated);

    return apiOk(
      {
        authConfigured,
        authenticated,
        supabase: health,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
          'X-Request-Id': requestId,
        },
      }
    );
  } catch (error) {
    return handleApiError(error, 'admin-session', requestId);
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
