import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { publicEnv } from '@/lib/env';

export const MAX_CONTACT_PAYLOAD_BYTES = 8 * 1024; // 8KB
export const MIN_FORM_FILL_TIME_MS = 2000; // >= 2 giây
export const DUPLICATE_CONTACT_WINDOW_MS = 15 * 60 * 1000; // 15 phút

export class PayloadTooLargeError extends Error {
  constructor(message = 'Dung lượng dữ liệu gửi lên vượt giới hạn cho phép (8KB).') {
    super(message);
    this.name = 'PayloadTooLargeError';
  }
}

export class InvalidJsonError extends Error {
  constructor(message = 'Dữ liệu JSON không hợp lệ.') {
    super(message);
    this.name = 'InvalidJsonError';
  }
}

export function isJsonContentType(req: NextRequest): boolean {
  const contentType = req.headers.get('content-type') ?? '';
  return contentType.toLowerCase().split(';')[0]?.trim() === 'application/json';
}

function normalizeHost(rawHost: string | null): string | null {
  if (!rawHost) return null;
  const first = rawHost.split(',')[0]?.trim().toLowerCase();
  if (!first) return null;
  return first;
}

function extractUrlHost(rawUrl: string): string | null {
  try {
    return new URL(rawUrl).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Kiểm tra Same-Origin cơ bản chống CSRF:
 * - Bắt buộc Origin hoặc Referer khớp host hiện tại (hoặc NEXT_PUBLIC_SITE_URL).
 * - Từ chối request cross-origin hoặc request thiếu hoàn toàn ngữ cảnh nguồn (trừ Sec-Fetch-Site same-origin).
 */
export function isSameOriginRequest(req: NextRequest): boolean {
  const allowedHosts = new Set<string>();
  const forwardedHost = normalizeHost(req.headers.get('x-forwarded-host'));
  const hostHeader = normalizeHost(req.headers.get('host'));
  const configuredHost = extractUrlHost(publicEnv.NEXT_PUBLIC_SITE_URL);

  if (forwardedHost) allowedHosts.add(forwardedHost);
  if (hostHeader) allowedHosts.add(hostHeader);
  if (configuredHost) allowedHosts.add(configuredHost);

  const origin = req.headers.get('origin');
  if (origin) {
    const originHost = extractUrlHost(origin);
    return originHost !== null && allowedHosts.has(originHost);
  }

  const referer = req.headers.get('referer');
  if (referer) {
    const refererHost = extractUrlHost(referer);
    return refererHost !== null && allowedHosts.has(refererHost);
  }

  const secFetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') {
    return true;
  }

  return false;
}

/**
 * Đọc body có giới hạn byte theo stream (chống giả mạo Content-Length / chunked DoS).
 */
export async function readBoundedJson(
  req: NextRequest,
  maxBytes: number = MAX_CONTACT_PAYLOAD_BYTES
): Promise<unknown> {
  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const parsedLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      throw new PayloadTooLargeError();
    }
  }

  const reader = req.body?.getReader();
  if (!reader) {
    throw new InvalidJsonError('Body yêu cầu không được để trống.');
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new PayloadTooLargeError();
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(combined);
  if (!text.trim()) {
    throw new InvalidJsonError('Body JSON không được rỗng.');
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new InvalidJsonError();
  }
}

export function getClientIp(req: NextRequest): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp && firstIp.length <= 64) {
      return firstIp;
    }
  }

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp && realIp.length <= 64) {
    return realIp;
  }

  return '127.0.0.1';
}

export function isSafeExternalUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface GlobalDedupState {
  __vtContactDedup?: Map<string, number>;
}

const gDedup = globalThis as typeof globalThis & GlobalDedupState;

export function computeContactFingerprint(ip: string, email: string, message: string): string {
  const normalized = `${ip}|${email.trim().toLowerCase()}|${message.trim().toLowerCase().replace(/\s+/g, ' ')}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function isDuplicateContact(
  fingerprint: string,
  windowMs: number = DUPLICATE_CONTACT_WINDOW_MS
): boolean {
  if (!gDedup.__vtContactDedup) {
    gDedup.__vtContactDedup = new Map<string, number>();
  }
  const map = gDedup.__vtContactDedup;
  const now = Date.now();

  for (const [key, expiresAt] of map.entries()) {
    if (expiresAt <= now) {
      map.delete(key);
    }
  }

  const existingExpiry = map.get(fingerprint);
  if (existingExpiry && existingExpiry > now) {
    return true;
  }

  map.set(fingerprint, now + windowMs);
  return false;
}
