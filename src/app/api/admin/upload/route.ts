import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { isAdminAuthConfigured, isAdminRequestAuthenticated } from '@/lib/admin-auth';
import { getSupabaseAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { isJsonContentType, isSameOriginRequest, readBoundedJson } from '@/lib/security';
import { checkRateLimit } from '@/lib/rate-limit';
import { bucketMimeTypes, checkUploadType, MAX_UPLOAD_BYTES, uploadRequestSchema } from '@/lib/upload';

export const dynamic = 'force-dynamic';

const BUCKET_NAME = 'resources';
let bucketHardened = false;

function sanitizeBaseName(name: string): string {
  return name
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'file';
}

async function ensureResourcesBucket() {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const { data: buckets, error: listError } = await admin.storage.listBuckets();
  if (listError) throw listError;

  const exists = (buckets ?? []).some((b) => b.name === BUCKET_NAME);
  if (!exists) {
    const { error: createError } = await admin.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: MAX_UPLOAD_BYTES,
      allowedMimeTypes: bucketMimeTypes,
    });
    if (createError && !createError.message.toLowerCase().includes('already exists')) {
      throw createError;
    }
    bucketHardened = true;
  } else if (!bucketHardened) {
    const { error: updateError } = await admin.storage.updateBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: MAX_UPLOAD_BYTES,
      allowedMimeTypes: bucketMimeTypes,
    });
    if (!updateError) {
      bucketHardened = true;
    }
  }
  return admin;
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
    if (!isAdminAuthConfigured()) {
      return apiError(503, 'ADMIN_AUTH_UNAVAILABLE', 'Đăng nhập quản trị hiện chưa khả dụng.', {
        requestId,
      });
    }
    if (!isAdminRequestAuthenticated(req)) {
      return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập quản trị trước.', { requestId });
    }
    if (!isSupabaseAdminConfigured()) {
      return apiError(503, 'SUPABASE_NOT_CONFIGURED', 'Dịch vụ lưu trữ tệp hiện chưa khả dụng.', {
        requestId,
      });
    }

    const rawBody = await readBoundedJson(req, 4096);
    const parsed = uploadRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        400,
        'INVALID_FILE',
        parsed.error.issues[0]?.message ?? 'Thông tin file không hợp lệ (tối đa 50MB).',
        { requestId }
      );
    }

    const typeError = checkUploadType(parsed.data);
    if (typeError) {
      return apiError(typeError.status, typeError.code, typeError.message, { requestId });
    }
    const { baseName, ext } = parsed.data;

    // One shared admin account. Limit signing even when the client changes IP.
    const rate = await checkRateLimit('admin-upload', 'resources', { limit: 20, windowMs: 60_000 });
    if (!rate.allowed) {
      return apiError(429, 'UPLOAD_LIMIT', 'Bạn tải lên quá nhanh. Hãy thử lại sau.', {
        requestId,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      });
    }

    const safeBase = sanitizeBaseName(baseName);
    const objectPath = `${crypto.randomUUID()}-${safeBase}.${ext}`;

    const admin = await ensureResourcesBucket();
    const { data: signed, error: signError } = await admin.storage
      .from(BUCKET_NAME)
      .createSignedUploadUrl(objectPath);

    if (signError || !signed) {
      console.error('[api:admin-upload] Signed URL error:', requestId);
      return apiError(500, 'UPLOAD_SIGN_FAILED', 'Không thể tạo liên kết tải lên Supabase Storage.', {
        requestId,
      });
    }

    const { data: publicData } = admin.storage.from(BUCKET_NAME).getPublicUrl(objectPath);

    return apiOk(
      {
        signedUrl: signed.signedUrl,
        publicUrl: publicData.publicUrl,
        path: objectPath,
        ext,
      },
      {
        headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
      }
    );
  } catch (error) {
    return handleApiError(error, 'admin-upload', requestId);
  }
}

export async function GET() {
  return methodNotAllowed('POST');
}
