import { z } from 'zod';

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50MB (khớp giới hạn gói Free Supabase Storage)

const INLINE_UNSAFE_EXTS = new Set([
  'html',
  'htm',
  'xhtml',
  'shtml',
  'mhtml',
  'svg',
  'svgz',
  'xml',
  'xsl',
  'xslt',
  'js',
  'mjs',
  'cjs',
  'jsx',
  'php',
  'asp',
  'aspx',
  'jsp',
]);

const INLINE_UNSAFE_MIME_PREFIXES = [
  'text/html',
  'application/xhtml',
  'image/svg',
  'text/xml',
  'application/xml',
  'text/javascript',
  'application/javascript',
  'application/ecmascript',
  'text/ecmascript',
];

export function normalizeContentType(value?: string | null): string {
  const base = (value ?? '').trim().toLowerCase().split(';')[0]?.trim() || '';
  return base || 'application/octet-stream';
}

export function resolveUploadContentType(ext: string, rawType?: string | null): string {
  const cleanExt = ext.trim().toLowerCase();
  const normalized = normalizeContentType(rawType);
  if (!cleanExt || INLINE_UNSAFE_EXTS.has(cleanExt)) {
    return 'application/octet-stream';
  }
  if (INLINE_UNSAFE_MIME_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return 'application/octet-stream';
  }
  return normalized;
}

export const uploadRequestSchema = z
  .object({
    fileName: z
      .string()
      .min(1, 'Tên file không được rỗng.')
      .max(180, 'Tên file tối đa 180 ký tự.')
      .refine((name) => name === name.trim(), 'Tên file không hợp lệ.')
      .refine(
        (name) => !/[\\/:\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]|\.\./.test(name),
        'Tên file không hợp lệ.'
      ),
    fileSize: z
      .number()
      .int()
      .positive('File không được rỗng.')
      .max(MAX_UPLOAD_BYTES, 'File tối đa 50MB.'),
    contentType: z
      .string()
      .max(120)
      .optional()
      .default('application/octet-stream')
      .transform((value) => normalizeContentType(value)),
  })
  .transform((file) => {
    const dot = file.fileName.lastIndexOf('.');
    const rawExt = dot > 0 ? file.fileName.slice(dot + 1).toLowerCase() : '';
    const ext = /^[a-z0-9]{1,16}$/.test(rawExt) ? rawExt : '';
    const baseName = ext ? file.fileName.slice(0, dot) : file.fileName;
    return {
      ...file,
      baseName,
      ext,
    };
  });
