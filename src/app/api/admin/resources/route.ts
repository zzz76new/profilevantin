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
  deleteFreeResource,
  listAdminResources,
  slugifyCatalogId,
  upsertFreeResource,
} from '@/lib/catalog-repo';
import { isMissingTableError, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { isJsonContentType, isSameOriginRequest, readBoundedJson } from '@/lib/security';
import { adminIdSchema, freeResourceInputSchema } from '@/lib/validators';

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

    const result = await listAdminResources();
    return apiOk(result, {
      headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
    });
  } catch (error) {
    return handleApiError(error, 'admin-resources-get', requestId);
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

    const rawBody = await readBoundedJson(req, 32 * 1024);
    const parsed = freeResourceInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Dữ liệu tài nguyên chưa hợp lệ.', {
        requestId,
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const baseSlug = parsed.data.slug || slugifyCatalogId(parsed.data.title) || `res-${Date.now()}`;
    const id = parsed.data.id || `${parsed.data.kind}-${baseSlug}`;
    const now = new Date();
    const updatedAt = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    const saved = await upsertFreeResource({
      id,
      slug: baseSlug,
      kind: parsed.data.kind,
      title: parsed.data.title,
      format: parsed.data.format,
      tag: parsed.data.tag,
      summary: parsed.data.summary,
      updatedAt,
      fileSize: parsed.data.fileSize,
      highlights: parsed.data.highlights,
      snippetTitle: parsed.data.snippetTitle,
      snippet: parsed.data.snippet,
      externalUrl: parsed.data.externalUrl,
      downloadUrl: parsed.data.downloadUrl,
    });

    revalidatePath('/');
    revalidatePath('/tai-nguyen');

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
        'Chưa tạo bảng free_resources trong Supabase. Hãy chạy SQL ở tab "SQL Database".',
        { requestId }
      );
    }
    if (errObj?.code === '23505') {
      return apiError(409, 'DUPLICATE_SLUG', 'Tiêu đề/slug này đã tồn tại trên database.', {
        requestId,
      });
    }
    return handleApiError(error, 'admin-resources-post', requestId);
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
      return apiError(400, 'INVALID_ID', 'ID tài nguyên không hợp lệ.', { requestId });
    }

    await deleteFreeResource(parsed.data);
    revalidatePath('/');
    revalidatePath('/tai-nguyen');

    return apiOk(
      { deletedId: parsed.data },
      { headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId } }
    );
  } catch (error) {
    return handleApiError(error, 'admin-resources-delete', requestId);
  }
}

export async function PUT() {
  return methodNotAllowed('GET, POST, DELETE');
}
