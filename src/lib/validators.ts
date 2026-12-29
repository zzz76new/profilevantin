import { z } from 'zod';

/**
 * Loại bỏ ký tự điều khiển ASCII nguy hiểm để chặn CRLF / header injection.
 */
export function stripControlChars(input: string, allowNewlines = false): string {
  if (allowNewlines) {
    return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }
  return input.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ');
}

/**
 * Chuẩn hóa plain text an toàn: loại thẻ HTML thô và ký tự điều khiển.
 */
export function sanitizePlainText(input: string, allowNewlines = false): string {
  const noControls = stripControlChars(input, allowNewlines);
  return noControls.replace(/[<>]/g, '').trim();
}

export const ecosystemQuerySchema = z.object({
  status: z.enum(['all', 'live', 'coming_soon']).default('all'),
});

export const contactPayloadSchema = z.object({
  name: z
    .string({ error: 'Vui lòng nhập họ tên.' })
    .transform((v) => sanitizePlainText(v, false))
    .refine((v) => v.length >= 2, 'Họ tên cần ít nhất 2 ký tự.')
    .refine((v) => v.length <= 80, 'Họ tên tối đa 80 ký tự.'),
  email: z
    .string({ error: 'Vui lòng nhập email.' })
    .transform((v) => stripControlChars(v, false).trim().toLowerCase())
    .refine((v) => v.length <= 120, 'Email tối đa 120 ký tự.')
    .refine((v) => z.string().email().safeParse(v).success, 'Định dạng email không hợp lệ.'),
  message: z
    .string({ error: 'Vui lòng nhập nội dung tin nhắn.' })
    .transform((v) => sanitizePlainText(v, true))
    .refine((v) => v.length >= 10, 'Nội dung cần ít nhất 10 ký tự.')
    .refine((v) => v.length <= 1500, 'Nội dung tối đa 1500 ký tự.'),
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
