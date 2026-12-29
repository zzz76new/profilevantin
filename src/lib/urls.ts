export function isSafeExternalUrl(value: string | null | undefined): value is string {
  if (typeof value !== 'string' || !/^https:\/\/[^/]/i.test(value) || /[\\\s\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function safeLink(value: string | null | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (!value.startsWith('/')) return isSafeExternalUrl(value) ? value : undefined;
  if (!/^\/(?!\/)/.test(value) || /[\\\s\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(value)) {
    return undefined;
  }
  try {
    const url = new URL(value, 'https://internal.invalid');
    if (url.origin !== 'https://internal.invalid' || url.pathname.startsWith('//')) return undefined;
    return value;
  } catch {
    return undefined;
  }
}

export function storageOrigin(): string | undefined {
  const value = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return isSafeExternalUrl(value) ? new URL(value).origin : undefined;
}
