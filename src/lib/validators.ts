import { z } from 'zod';
import { RESOURCE_FORMATS } from '@/data/catalog';

/**
 * Loại bỏ ký tự điều khiển ASCII nguy hiểm để chặn CRLF / header injection.
 */
export function stripControlChars(input: string, allowNewlines = false): string {
  const normalized = input.normalize('NFC');
  if (allowNewlines) {
    return normalized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }
  return normalized.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ');
}

/**
 * Chuẩn hóa plain text an toàn: Unicode NFC, loại thẻ HTML thô và ký tự điều khiển.
 */
export function sanitizePlainText(input: string, allowNewlines = false): string {
  const noControls = stripControlChars(input, allowNewlines);
  return noControls.replace(/[<>]/g, '').trim();
}

/**
 * Đếm số lượng URL xuất hiện trong nội dung để lọc spam link hàng loạt.
 */
export function countUrls(input: string): number {
  const matches = input.match(/(?:https?:\/\/|www\.)\S+/gi);
  return matches ? matches.length : 0;
}

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9-]+$/, 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang.');

export const ecosystemQuerySchema = z.object({
  status: z.enum(['all', 'live', 'coming_soon']).default('all'),
  q: z
    .string()
    .optional()
    .default('')
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length <= 50, 'Từ khóa tìm kiếm tối đa 50 ký tự.'),
});

export const storeQuerySchema = z.object({
  category: z.enum(['all', 'ai', 'design', 'study', 'media', 'custom']).default('all'),
});

export const resourcesQuerySchema = z.object({
  kind: z.enum(['all', 'skill', 'academic', 'link']).default('all'),
  format: z.enum(['all', ...RESOURCE_FORMATS]).default('all'),
  q: z
    .string()
    .optional()
    .default('')
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length <= 50, 'Từ khóa tìm kiếm tối đa 50 ký tự.'),
});

export const contactPayloadSchema = z.object({
  name: z
    .string({ error: 'Vui lòng nhập tên của bạn.' })
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length >= 2, 'Tên cần ít nhất 2 ký tự.')
    .refine((v) => v.length <= 80, 'Tên tối đa 80 ký tự.'),
  email: z
    .string({ error: 'Vui lòng nhập email.' })
    .transform((v) => stripControlChars(v, false).trim().toLowerCase())
    .refine((v) => v.length <= 120, 'Email tối đa 120 ký tự.')
    .refine((v) => z.string().email().safeParse(v).success, 'Định dạng email không hợp lệ.'),
  message: z
    .string({ error: 'Vui lòng nhập nội dung.' })
    .transform((v) => sanitizePlainText(v, true))
    .refine((v) => v.length >= 10, 'Nội dung cần ít nhất 10 ký tự.')
    .refine((v) => v.length <= 1500, 'Nội dung tối đa 1500 ký tự.')
    .refine((v) => countUrls(v) < 4, 'Nội dung chứa quá nhiều liên kết (tối đa 3 liên kết).'),
  website: z.string().max(200).optional().default(''),
  startedAt: z
    .number({ error: 'Thiếu dữ liệu thời gian mở form.' })
    .finite('Dữ liệu thời gian không hợp lệ.')
    .int(),
});

export type ContactPayload = z.infer<typeof contactPayloadSchema>;

// ------------------------------------------------------------------
// Admin & Supabase CMS Validators
// ------------------------------------------------------------------

export const adminLoginSchema = z.object({
  passcode: z
    .string({ error: 'Vui lòng nhập mật khẩu quản trị.' })
    .trim()
    .min(1, 'Vui lòng nhập mật khẩu quản trị.')
    .max(128, 'Mật khẩu quá dài.'),
});

export function isSafeExternalUrl(value: string | null | undefined): value is string {
  if (!value || !/^https:\/\/[^/]/i.test(value) || /[\\\s\x00-\x1f\x7f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

const safeHttpsUrlSchema = z
  .string()
  .trim()
  .max(500, 'Đường dẫn tối đa 500 ký tự.')
  .refine((value) => !value || isSafeExternalUrl(value), 'Nhập địa chỉ HTTPS hợp lệ.');

const safeLogoSchema = z
  .string()
  .trim()
  .max(300)
  .refine((val) => /^\/logos\/[a-z0-9-]+\.svg$/.test(val), 'Logo phải chọn từ danh sách /logos/*.svg có sẵn.');

export const freeResourceInputSchema = z.object({
  id: slugSchema.optional(),
  slug: slugSchema.optional(),
  kind: z.enum(['skill', 'academic', 'link']),
  title: z
    .string({ error: 'Vui lòng nhập tiêu đề.' })
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length >= 2 && v.length <= 120, 'Tiêu đề cần từ 2 đến 120 ký tự.'),
  format: z.enum(RESOURCE_FORMATS),
  tag: z
    .string()
    .optional()
    .default('Chung')
    .transform((v) => sanitizePlainText(v, false) || 'Chung')
    .refine((v) => v.length <= 40, 'Chủ đề tối đa 40 ký tự.'),
  summary: z
    .string({ error: 'Vui lòng nhập mô tả ngắn.' })
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length >= 4 && v.length <= 360, 'Mô tả cần từ 4 đến 360 ký tự.'),
  fileSize: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v ? sanitizePlainText(v, false) || null : null))
    .refine((v) => !v || v.length <= 32, 'Nhãn dung lượng tối đa 32 ký tự.'),
  highlights: z
    .array(
      z
        .string()
        .transform((v) => sanitizePlainText(v, false))
        .refine((v) => v.length > 0 && v.length <= 200)
    )
    .max(12)
    .optional()
    .default([]),
  snippetTitle: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v ? sanitizePlainText(v, false) || null : null))
    .refine((v) => !v || v.length <= 120, 'Tiêu đề nội dung tối đa 120 ký tự.'),
  snippet: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v ? stripControlChars(v, true).trim() || null : null))
    .refine((v) => !v || v.length <= 12000, 'Nội dung snippet tối đa 12.000 ký tự.'),
  externalUrl: safeHttpsUrlSchema
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  downloadUrl: safeHttpsUrlSchema
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
});

export const accountOfferInputSchema = z.object({
  id: slugSchema.optional(),
  title: z
    .string({ error: 'Vui lòng nhập tên tài khoản.' })
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length >= 2 && v.length <= 80, 'Tên cần từ 2 đến 80 ký tự.'),
  logo: safeLogoSchema,
  category: z.enum(['ai', 'design', 'study', 'media', 'custom']),
  status: z.enum(['available', 'limited', 'contact']).default('available'),
  summary: z
    .string({ error: 'Vui lòng nhập công dụng chính.' })
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length >= 4 && v.length <= 240, 'Công dụng cần từ 4 đến 240 ký tự.'),
  telegramPrefill: z
    .string()
    .optional()
    .default('')
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length <= 220, 'Tin nhắn Telegram tối đa 220 ký tự.'),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const adminIdSchema = slugSchema;
