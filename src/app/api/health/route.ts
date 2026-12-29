import type { NextRequest } from 'next/server';
import { apiOk, getRequestId, methodNotAllowed } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  return apiOk(
    {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
        'X-Request-Id': requestId,
      },
    }
  );
}

export async function POST() {
  return methodNotAllowed('GET');
}

export async function PUT() {
  return methodNotAllowed('GET');
}

export async function DELETE() {
  return methodNotAllowed('GET');
}
