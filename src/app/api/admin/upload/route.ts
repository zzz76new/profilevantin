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
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const BUCKET_NAME = 'resources';
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50MB (khớp giới hạn gói Free Supabase Storage)

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'txt',
  'md',
  'apk',
  'exe',
  'zip',
  'rar',
  '7z',
]);

const uploadRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  fileSize: z.number().finite().positive().max(MAX_UPLOAD_BYTES, 'File tối đa 50MB.'),
  contentType: z.string().trim().max(120).optional().default('application/octet-stream'),
});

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
    });
    if (createError && !createError.message.toLowerCase().includes('already exists')) {
      throw createError;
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
      return apiError(503, 'ADMIN_AUTH_UNAVAILABLE', 'Chưa cấu hình ADMIN_PASSCODE.', {
        requestId,
      });
    }
    if (!isAdminRequestAuthenticated(req)) {
      return apiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập quản trị trước.', { requestId });
    }
    if (!isSupabaseAdminConfigured()) {
      return apiError(503, 'SUPABASE_NOT_CONFIGURED', 'Chưa cấu hình Supabase trên máy chủ.', {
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

    const rawName = parsed.data.fileName.replace(/\\/g, '/').split('/').pop() ?? '';
    const dotIdx = rawName.lastIndexOf('.');
    const ext = dotIdx > 0 ? rawName.slice(dotIdx + 1).toLowerCase() : '';
    const baseName = dotIdx > 0 ? rawName.slice(0, dotIdx) : rawName;

    if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
      return apiError(
        400,
        'UNSUPPORTED_FILE_TYPE',
        'Định dạng chưa hỗ trợ. Chấp nhận: PDF, DOC, DOCX, PPT, PPTX, TXT, MD, APK, EXE, ZIP, RAR, 7Z.',
        { requestId }
      );
    }

    const safeBase = sanitizeBaseName(baseName);
    const objectPath = `${Date.now()}-${safeBase}.${ext}`;

    const admin = await ensureResourcesBucket();
    const { data: signed, error: signError } = await admin.storage
      .from(BUCKET_NAME)
      .createSignedUploadUrl(objectPath);

    if (signError || !signed) {
      console.error('[api:admin-upload] Signed URL error:', signError?.message);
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
