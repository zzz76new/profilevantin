import { safeLink } from '@/lib/urls';
import fs from 'node:fs';
import path from 'node:path';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');

/**
 * Kiểm tra an toàn sự tồn tại của file ảnh trong `public/` phía server.
 * Chặn tuyệt đối path traversal. Nếu chưa bỏ file ảnh vào `public/`,
 * trả về `null` để component SmartImage render fallback kính lỏng,
 * đảm bảo 0 lỗi HTTP 404 trong Console/Network.
 */
export function resolvePublicAsset(webPath: string): string | null {
  if (!safeLink(webPath) || !webPath.startsWith('/') || webPath.includes('..') || webPath.includes('\\')) {
    return null;
  }

  const relative = webPath.slice(1);
  const fullPath = path.resolve(PUBLIC_ROOT, relative);

  if (!fullPath.startsWith(PUBLIC_ROOT + path.sep)) {
    return null;
  }

  try {
    const stat = fs.statSync(fullPath);
    return stat.isFile() && stat.size > 0 ? webPath : null;
  } catch {
    return null;
  }
}

export interface ResolvedMediaMap {
  avatar: string | null;
  avatarAlt: string | null;
  aboutHardware: string | null;
  previews: Record<string, (string | null)[]>;
}

export function resolveHubMedia(
  projects: readonly { id: string; previewImages: string[] }[]
): ResolvedMediaMap {
  const previews: Record<string, (string | null)[]> = {};
  for (const project of projects) {
    previews[project.id] = project.previewImages.map((img) => resolvePublicAsset(img));
  }

  return {
    avatar: resolvePublicAsset('/avatar.jpg'),
    avatarAlt: resolvePublicAsset('/avatar-alt.jpg'),
    aboutHardware: resolvePublicAsset('/previews/about-hardware.jpg'),
    previews,
  };
}
