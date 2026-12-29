import { revalidatePath } from 'next/cache';
import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { isAdminAuthConfigured, isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { seedDefaultCatalogToSupabase } from '@/lib/catalog-repo';
import { isMissingTableError, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { isSameOriginRequest } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    if (!isSameOriginRequest(req)) {
      return apiError(403, 'FORBIDDEN_ORIGIN', 'Nguồn yêu cầu không hợp lệ.', { requestId });
    }
    if (!isAdminAuthConfigured()) {
      return apiError(503, 'ADMIN_AUTH_UNAVAILABLE', 'Đăng nhập quản trị hiện chưa khả dụng.', {
        requestId,
      });
    }
    if (!isAdminRequestAuthenticated(req)) {
      return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập quản trị trước.', { requestId });
    }
    if (!isSupabaseAdminConfigured()) {
      return apiError(
        503,
        'SUPABASE_NOT_CONFIGURED',
        'Dịch vụ cơ sở dữ liệu hiện chưa khả dụng.',
        { requestId }
      );
    }

    const result = await seedDefaultCatalogToSupabase();
    revalidatePath('/');
    revalidatePath('/tai-khoan');
    revalidatePath('/tai-nguyen');

    return apiOk(result, {
      headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
    });
  } catch (error) {
    const errObj = error as { code?: string; message?: string };
    if (isMissingTableError(errObj)) {
      return apiError(
        503,
        'DB_TABLE_MISSING',
        'Chưa tạo bảng trong Supabase. Hãy chạy SQL ở tab "SQL Database" trước.',
        { requestId }
      );
    }
    return handleApiError(error, 'admin-seed', requestId);
  }
}

export async function GET() {
  return methodNotAllowed('POST');
}
