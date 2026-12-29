import { z } from 'zod';

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50MB (khớp giới hạn gói Free Supabase Storage)

const MIME_TYPES: Record<string, string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  txt: ['text/plain'],
  md: ['text/markdown', 'text/plain', 'text/x-markdown'],
  apk: ['application/vnd.android.package-archive', 'application/zip'],
  exe: ['application/x-msdownload', 'application/x-msdos-program', 'application/vnd.microsoft.portable-executable', 'application/x-ms-application'],
  zip: ['application/zip', 'application/x-zip-compressed'],
  rar: ['application/vnd.rar', 'application/x-rar-compressed', 'application/x-rar'],
  '7z': ['application/x-7z-compressed'],
};

export const bucketMimeTypes = [...new Set(['application/octet-stream', ...Object.values(MIME_TYPES).flat()])];
export const uploadAccept = Object.keys(MIME_TYPES).map((ext) => '.' + ext).join(',');

export const uploadRequestSchema = z.object({
  fileName: z.string().min(1).max(180, 'Tên file tối đa 180 ký tự.')
    .refine((name) => name === name.trim(), 'Tên file không hợp lệ.')
    .refine((name) => !/[\\/:\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]|\.\.|\.(?:svgz?|html?|xhtml|[cm]?js|jsx|mhtml|xml|shtml)\./i.test(name),
      'Tên file không hợp lệ.'),
  fileSize: z.number().int().positive('File không được rỗng.').max(MAX_UPLOAD_BYTES, 'File tối đa 50MB.'),
  contentType: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .optional()
    .default('application/octet-stream')
    .transform((value) => value.split(';')[0]?.trim() || 'application/octet-stream'),
}).transform((file) => {
  const dot = file.fileName.lastIndexOf('.');
  return {
    ...file,
    baseName: file.fileName.slice(0, dot),
    ext: dot > 0 ? file.fileName.slice(dot + 1).toLowerCase() : '',
  };
});

export function checkUploadType({ ext, contentType }: z.output<typeof uploadRequestSchema>) {
  const allowed = Object.hasOwn(MIME_TYPES, ext) ? MIME_TYPES[ext] : undefined;
  if (!allowed) {
    return { status: 400, code: 'UNSUPPORTED_FILE_TYPE', message: 'Định dạng file chưa được hỗ trợ.' };
  }
  if (contentType !== 'application/octet-stream' && !allowed.includes(contentType)) {
    return { status: 415, code: 'MIME_MISMATCH', message: 'Loại nội dung không khớp với đuôi file.' };
  }
}

const zip = [0x50, 0x4b, 0x03, 0x04];
const office = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const signatures: Record<string, number[][]> = {
  pdf: [[0x25, 0x50, 0x44, 0x46, 0x2d]],
  doc: [office], ppt: [office],
  docx: [zip], pptx: [zip], apk: [zip],
  zip: [zip, [0x50, 0x4b, 0x05, 0x06], [0x50, 0x4b, 0x07, 0x08]],
  exe: [[0x4d, 0x5a]],
  rar: [[0x52, 0x61, 0x72, 0x21, 0x1a, 0x07]],
  '7z': [[0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]],
};

// Lightweight preflight only. The signed PUT sends the actual file directly to Storage.
export async function matchesFileHeader(file: File, ext: string) {
  const bytes = new Uint8Array(await file.slice(0, 8192).arrayBuffer());
  const expected = signatures[ext];
  if (expected) return expected.some((prefix) => prefix.every((byte, i) => bytes[i] === byte));

  const text = new TextDecoder().decode(bytes).trimStart();
  return !bytes.includes(0) && !/<(?:!doctype\s+html|html|svg|script|iframe|foreignObject)\b/i.test(text)
    && !/^(?:import\s+.+\s+from\s+|export\s+(?:default|function|const)\b|(?:window|document)\.|(?:alert|eval)\s*\()/i.test(text);
}
