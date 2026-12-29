import type { NextRequest } from 'next/server';
import { apiError, apiOk, handleApiError, methodNotAllowed } from '@/lib/api-response';
import { getEcosystemProjects } from '@/lib/ecosystem-repo';
import { ecosystemQuerySchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const rawStatus = req.nextUrl.searchParams.get('status') ?? 'all';
    const parsed = ecosystemQuerySchema.safeParse({ status: rawStatus });

    if (!parsed.success) {
      return apiError(
        400,
        'INVALID_QUERY',
        'Tham số status chỉ chấp nhận: all, live hoặc coming_soon.',
        { fieldErrors: parsed.error.flatten().fieldErrors }
      );
    }

    const items = await getEcosystemProjects(parsed.data.status);

    return apiOk(
      {
        filter: parsed.data.status,
        total: items.length,
        items,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    return handleApiError(error, 'ecosystem');
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
