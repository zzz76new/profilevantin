import { storageOrigin } from '@/lib/urls';
import { NextRequest, NextResponse } from 'next/server';

function buildCsp(req: NextRequest, nonce: string): string {
  const isDev = process.env.NODE_ENV !== 'production';
  const isLocalHost = ['localhost', '127.0.0.1', '[::1]'].includes(req.nextUrl.hostname);
  const proto = req.headers.get('x-forwarded-proto') ?? req.nextUrl.protocol.replace(':', '');
  const shouldUpgradeInsecure = !isDev && !isLocalHost && proto === 'https';

  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : `script-src 'self' 'nonce-${nonce}'`;

  const storage = storageOrigin();
  const directives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "media-src 'self' blob:",
    ["connect-src 'self'", storage].filter(Boolean).join(' '),
    "script-src-attr 'none'",
    "frame-src 'none'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (shouldUpgradeInsecure) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

export function middleware(req: NextRequest) {
  const existingRequestId = req.headers.get('x-request-id');
  const requestId =
    existingRequestId && /^[A-Za-z0-9_-]{8,64}$/.test(existingRequestId)
      ? existingRequestId
      : crypto.randomUUID();

  const path = req.nextUrl.pathname;
  const lowerPath = path.toLowerCase();
  const isStaticSvg = lowerPath.endsWith('.svg') && /^\/(?:logos\/|tet\/|vt-die\.svg$)/.test(lowerPath);
  const nonce = isStaticSvg ? null : btoa(crypto.randomUUID());
  const csp = isStaticSvg
    ? "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; sandbox"
    : buildCsp(req, nonce!);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('Content-Security-Policy', csp);
  requestHeaders.set('x-request-id', requestId);
  if (nonce) requestHeaders.set('x-nonce', nonce);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  response.headers.set('X-Request-Id', requestId);
  response.headers.set('Content-Security-Policy', csp);
  if (/^\/(?:admin|api)(?:\/|$)/i.test(path)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if (/^\/(?:api\/)?admin(?:\/|$)/i.test(path)) {
    response.headers.set('Cache-Control', 'private, no-store');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sounds/).*)',
  ],
};
