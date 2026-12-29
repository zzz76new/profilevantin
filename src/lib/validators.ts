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
  website: z
    .string()
    .max(200)
    .optional()
    .default(''),
  startedAt: z
    .number({ error: 'Thiếu dữ liệu thời gian mở form.' })
    .finite('Dữ liệu thời gian không hợp lệ.')
    .int(),
});

export type ContactPayload = z.infer<typeof contactPayloadSchema>;
