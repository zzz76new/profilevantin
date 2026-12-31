import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { MAX_UPLOAD_BYTES } from './upload';

export const MAX_FOLDER_FILES = 2000;
export const MAX_FOLDER_DEPTH = 12;
export const MAX_FOLDER_RAW_BYTES = 250 * 1024 * 1024; // 250MB dữ liệu thô trước khi nén
const MAX_SKILL_PREVIEW_BYTES = 200 * 1024;

const IGNORED_OS_FILES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);
const IGNORED_DIRS = new Set(['.git', '__pycache__']);

const ALREADY_COMPRESSED_EXTS = new Set([
  'zip',
  'rar',
  '7z',
  'gz',
  'tgz',
  'bz2',
  'xz',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'avif',
  'mp4',
  'mkv',
  'mov',
  'webm',
  'mp3',
  'aac',
  'm4a',
  'flac',
  'ogg',
  'pdf',
  'docx',
  'pptx',
  'xlsx',
  'apk',
  'woff2',
]);

export interface FolderFileEntry {
  relativePath: string;
  file: File;
}

export interface DroppedUploadPayload {
  kind: 'file' | 'folder';
  file?: File;
  folderName: string;
  entries: FolderFileEntry[];
}

export interface ZippedFolderResult {
  zipFile: File;
  fileCount: number;
  rawSize: number;
  skillMarkdown: string | null;
}

type FsEntry = {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
};

type FsFileEntry = FsEntry & {
  file: (success: (file: File) => void, error?: (err: unknown) => void) => void;
};

type FsDirectoryReader = {
  readEntries: (success: (entries: FsEntry[]) => void, error?: (err: unknown) => void) => void;
};

type FsDirectoryEntry = FsEntry & {
  createReader: () => FsDirectoryReader;
};

type WebkitDataTransferItem = DataTransferItem & {
  webkitGetAsEntry?: () => FsEntry | null;
};

function hasUnsafeChars(value: string): boolean {
  return /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(value);
}

export function sanitizeZipBaseName(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[-.\s]+|[-.\s]+$/g, '')
    .slice(0, 120);
  return cleaned || 'folder';
}

export function sanitizeRelativePath(raw: string): string | null {
  const normalized = raw.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.length > 260 || hasUnsafeChars(normalized)) return null;

  const segments = normalized.split('/').filter((seg) => seg.length > 0 && seg !== '.');
  if (segments.length === 0 || segments.length > MAX_FOLDER_DEPTH + 1) return null;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!;
    if (seg === '..' || seg.includes(':') || hasUnsafeChars(seg)) return null;
    if (i < segments.length - 1 && IGNORED_DIRS.has(seg.toLowerCase())) return null;
  }

  const fileName = segments[segments.length - 1]?.toLowerCase() ?? '';
  if (!fileName || IGNORED_OS_FILES.has(fileName)) return null;

  return segments.join('/');
}

function readEntryAsFile(entry: FsFileEntry): Promise<File> {
  return new Promise((resolve, reject) => {
    entry.file(resolve, reject);
  });
}

function readAllDirectoryEntries(reader: FsDirectoryReader): Promise<FsEntry[]> {
  return new Promise((resolve, reject) => {
    const collected: FsEntry[] = [];
    const readNext = () => {
      reader.readEntries(
        (batch) => {
          if (batch.length === 0) {
            resolve(collected);
            return;
          }
          collected.push(...batch);
          if (collected.length > MAX_FOLDER_FILES * 3) {
            reject(new Error(`Thư mục có quá nhiều mục (tối đa ${MAX_FOLDER_FILES} file).`));
            return;
          }
          readNext();
        },
        (err) => reject(err)
      );
    };
    readNext();
  });
}

async function walkEntry(
  entry: FsEntry,
  prefix: string,
  depth: number,
  state: { entries: FolderFileEntry[]; totalBytes: number }
): Promise<void> {
  if (depth > MAX_FOLDER_DEPTH) {
    throw new Error(`Thư mục lồng quá sâu (tối đa ${MAX_FOLDER_DEPTH} cấp).`);
  }

  if (entry.isFile) {
    const file = await readEntryAsFile(entry as FsFileEntry);
    const rel = sanitizeRelativePath(prefix ? `${prefix}/${entry.name}` : entry.name);
    if (!rel) return;

    if (state.entries.length >= MAX_FOLDER_FILES) {
      throw new Error(`Thư mục có quá nhiều file (tối đa ${MAX_FOLDER_FILES} file).`);
    }
    state.totalBytes += file.size;
    if (state.totalBytes > MAX_FOLDER_RAW_BYTES) {
      throw new Error('Tổng dung lượng thư mục quá lớn (tối đa 250MB trước khi nén).');
    }
    state.entries.push({ relativePath: rel, file });
    return;
  }

  if (entry.isDirectory) {
    if (IGNORED_DIRS.has(entry.name.toLowerCase())) return;
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const reader = (entry as FsDirectoryEntry).createReader();
    const children = await readAllDirectoryEntries(reader);
    for (const child of children) {
      await walkEntry(child, nextPrefix, depth + 1, state);
    }
  }
}

export async function extractDroppedUpload(
  dataTransfer: DataTransfer
): Promise<DroppedUploadPayload | null> {
  // Đọc toàn bộ webkitGetAsEntry đồng bộ trước mọi await (trình duyệt giải phóng DataTransfer sau tick hiện tại)
  const rawItems = Array.from(dataTransfer.items ?? []);
  const fsEntries: FsEntry[] = [];
  for (const item of rawItems) {
    if (item.kind !== 'file') continue;
    const entry = (item as WebkitDataTransferItem).webkitGetAsEntry?.() ?? null;
    if (entry) fsEntries.push(entry);
  }

  const hasDirectory = fsEntries.some((entry) => entry.isDirectory);
  if (!hasDirectory && fsEntries.length <= 1) {
    const singleFile = dataTransfer.files?.[0];
    if (!singleFile) return null;
    return { kind: 'file', file: singleFile, folderName: '', entries: [] };
  }

  if (fsEntries.length === 0) {
    const droppedFiles = Array.from(dataTransfer.files ?? []);
    if (droppedFiles.length === 0) return null;
    if (droppedFiles.length === 1) {
      return { kind: 'file', file: droppedFiles[0], folderName: '', entries: [] };
    }
    const entries: FolderFileEntry[] = [];
    for (const file of droppedFiles) {
      const rel = sanitizeRelativePath(file.name);
      if (rel) entries.push({ relativePath: rel, file });
    }
    return { kind: 'folder', folderName: 'bundle', entries };
  }

  const folderName =
    fsEntries.length === 1 && fsEntries[0]?.isDirectory
      ? sanitizeZipBaseName(fsEntries[0].name)
      : 'bundle';

  const state: { entries: FolderFileEntry[]; totalBytes: number } = {
    entries: [],
    totalBytes: 0,
  };
  for (const entry of fsEntries) {
    await walkEntry(entry, '', 0, state);
  }

  if (state.entries.length === 0) {
    throw new Error('Thư mục đang trống hoặc không có file hợp lệ.');
  }

  return { kind: 'folder', folderName, entries: state.entries };
}

export function extractFolderFromFileList(fileList: FileList): DroppedUploadPayload {
  const files = Array.from(fileList);
  if (files.length === 0) {
    throw new Error('Không tìm thấy file nào trong thư mục đã chọn.');
  }

  let rawFolderName = 'folder';
  let totalBytes = 0;
  const entries: FolderFileEntry[] = [];

  for (const file of files) {
    const rawRel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    if (rawFolderName === 'folder' && rawRel.includes('/')) {
      rawFolderName = rawRel.split('/')[0] || 'folder';
    }
    const rel = sanitizeRelativePath(rawRel);
    if (!rel) continue;

    if (entries.length >= MAX_FOLDER_FILES) {
      throw new Error(`Thư mục có quá nhiều file (tối đa ${MAX_FOLDER_FILES} file).`);
    }
    totalBytes += file.size;
    if (totalBytes > MAX_FOLDER_RAW_BYTES) {
      throw new Error('Tổng dung lượng thư mục quá lớn (tối đa 250MB trước khi nén).');
    }
    entries.push({ relativePath: rel, file });
  }

  if (entries.length === 0) {
    throw new Error('Thư mục đang trống hoặc không có file hợp lệ.');
  }

  return {
    kind: 'folder',
    folderName: sanitizeZipBaseName(rawFolderName),
    entries,
  };
}

function isTopLevelSkillMd(relativePath: string): boolean {
  const parts = relativePath.split('/');
  if (parts.length === 1) {
    return parts[0]?.toLowerCase() === 'skill.md';
  }
  if (parts.length === 2) {
    return parts[1]?.toLowerCase() === 'skill.md';
  }
  return false;
}

export async function zipFolderFiles(
  folderName: string,
  entries: FolderFileEntry[],
  onProgress?: (done: number, total: number) => void
): Promise<ZippedFolderResult> {
  const chunks: Uint8Array[] = [];
  let zipError: unknown = null;

  const zipper = new Zip((err, chunk) => {
    if (err) {
      zipError = err;
      return;
    }
    if (chunk && chunk.length > 0) {
      chunks.push(chunk);
    }
  });

  let rawSize = 0;
  let skillMarkdown: string | null = null;
  const seenPaths = new Set<string>();
  const uniqueEntries = entries.filter((item) => {
    if (seenPaths.has(item.relativePath)) return false;
    seenPaths.add(item.relativePath);
    return true;
  });
  const total = uniqueEntries.length;

  for (let i = 0; i < total; i++) {
    const item = uniqueEntries[i]!;
    const buffer = await item.file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    rawSize += bytes.byteLength;

    if (
      skillMarkdown === null &&
      isTopLevelSkillMd(item.relativePath) &&
      bytes.byteLength > 0 &&
      bytes.byteLength < MAX_SKILL_PREVIEW_BYTES
    ) {
      skillMarkdown = new TextDecoder().decode(bytes).trim() || null;
    }

    const dot = item.relativePath.lastIndexOf('.');
    const ext = dot > 0 ? item.relativePath.slice(dot + 1).toLowerCase() : '';
    const skipCompress = ALREADY_COMPRESSED_EXTS.has(ext) || bytes.byteLength < 64;

    const entry = skipCompress
      ? new ZipPassThrough(item.relativePath)
      : new ZipDeflate(item.relativePath, { level: 6 });

    zipper.add(entry);
    entry.push(bytes, true);
    if (zipError) throw zipError;

    onProgress?.(i + 1, total);
    if ((i + 1) % 8 === 0) {
      await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
    }
  }

  zipper.end();
  if (zipError) throw zipError;

  const totalZipBytes = chunks.reduce((sum, part) => sum + part.byteLength, 0);
  if (totalZipBytes === 0) {
    throw new Error('Không thể đóng gói thư mục rỗng.');
  }
  if (totalZipBytes > MAX_UPLOAD_BYTES) {
    const sizeMb = (totalZipBytes / (1024 * 1024)).toFixed(1);
    throw new Error(`Thư mục sau khi nén nặng ${sizeMb} MB, vượt quá giới hạn 50MB.`);
  }

  const safeBase = sanitizeZipBaseName(folderName);
  const blobParts: BlobPart[] = chunks.map((part) => Uint8Array.from(part));
  const zipFile = new File(blobParts, `${safeBase}.zip`, {
    type: 'application/zip',
    lastModified: Date.now(),
  });

  return {
    zipFile,
    fileCount: total,
    rawSize,
    skillMarkdown,
  };
}
