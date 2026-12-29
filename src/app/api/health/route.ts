import { apiOk, methodNotAllowed } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  return apiOk(
    {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        'Cache-Control': 'no-store',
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
