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
import {
  deleteAccountOffer,
  getAccountLabels,
  listAdminAccounts,
  slugifyCatalogId,
  upsertAccountOffer,
} from '@/lib/catalog-repo';
import { isMissingTableError, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { isJsonContentType, isSameOriginRequest, readBoundedJson } from '@/lib/security';
import { accountOfferInputSchema, adminIdSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

function ensureAdminAccess(req: NextRequest, requestId: string) {
  if (!isAdminAuthConfigured()) {
    return apiError(
      503,
      'ADMIN_AUTH_UNAVAILABLE',
      'Chưa cấu hình ADMIN_PASSCODE trên máy chủ.',
      { requestId }
    );
  }
  if (!isAdminRequestAuthenticated(req)) {
    return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập quản trị trước.', { requestId });
  }
  return null;
}

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    const authError = ensureAdminAccess(req, requestId);
    if (authError) return authError;

    const result = await listAdminAccounts();
    return apiOk(result, {
      headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
    });
  } catch (error) {
    return handleApiError(error, 'admin-accounts-get', requestId);
  }
}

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
    const authError = ensureAdminAccess(req, requestId);
    if (authError) return authError;

    if (!isSupabaseAdminConfigured()) {
      return apiError(
        503,
        'SUPABASE_NOT_CONFIGURED',
        'Chưa cấu hình SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY trên máy chủ.',
        { requestId }
      );
    }

    const rawBody = await readBoundedJson(req, 8 * 1024);
    const parsed = accountOfferInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Dữ liệu sản phẩm tài khoản chưa hợp lệ.', {
        requestId,
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const id = parsed.data.id || slugifyCatalogId(parsed.data.title) || `acc-${Date.now()}`;
    const labels = getAccountLabels(parsed.data.category, parsed.data.status);
    const saved = await upsertAccountOffer(
      {
        id,
        title: parsed.data.title,
        logo: parsed.data.logo,
        category: parsed.data.category,
        categoryLabel: labels.categoryLabel,
        status: parsed.data.status,
        statusLabel: labels.statusLabel,
        summary: parsed.data.summary,
        telegramPrefill:
          parsed.data.telegramPrefill || `Chào Tín, mình muốn hỏi giá gói ${parsed.data.title}.`,
      },
      parsed.data.sortOrder
    );

    revalidatePath('/');
    revalidatePath('/tai-khoan');

    return apiOk(saved, {
      status: 201,
      headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
    });
  } catch (error) {
    const errObj = error as { code?: string; message?: string };
    if (isMissingTableError(errObj)) {
      return apiError(
        503,
        'DB_TABLE_MISSING',
        'Chưa tạo bảng account_offers trong Supabase. Hãy chạy SQL ở tab "SQL Database".',
        { requestId }
      );
    }
    return handleApiError(error, 'admin-accounts-post', requestId);
  }
}

export async function DELETE(req: NextRequest) {
  const requestId = getRequestId(req);
  try {
    if (!isSameOriginRequest(req)) {
      return apiError(403, 'FORBIDDEN_ORIGIN', 'Nguồn yêu cầu không hợp lệ.', { requestId });
    }
    const authError = ensureAdminAccess(req, requestId);
    if (authError) return authError;

    if (!isSupabaseAdminConfigured()) {
      return apiError(503, 'SUPABASE_NOT_CONFIGURED', 'Chưa cấu hình khóa Supabase server.', {
        requestId,
      });
    }

    const rawId = req.nextUrl.searchParams.get('id') ?? '';
    const parsed = adminIdSchema.safeParse(rawId);
    if (!parsed.success) {
      return apiError(400, 'INVALID_ID', 'ID tài khoản không hợp lệ.', { requestId });
    }

    await deleteAccountOffer(parsed.data);
    revalidatePath('/');
    revalidatePath('/tai-khoan');

    return apiOk(
      { deletedId: parsed.data },
      { headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId } }
    );
  } catch (error) {
    return handleApiError(error, 'admin-accounts-delete', requestId);
  }
}

export async function PUT() {
  return methodNotAllowed('GET, POST, DELETE');
}
