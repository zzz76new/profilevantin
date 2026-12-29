import type { NextRequest } from 'next/server';
import {
  apiError,
  apiOkWithEtag,
  getRequestId,
  handleApiError,
  methodNotAllowed,
} from '@/lib/api-response';
import { getEcosystemProjectBySlug } from '@/lib/ecosystem-repo';
import { slugSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const requestId = getRequestId(req);
  try {
    const { slug } = await context.params;
    const parsedSlug = slugSchema.safeParse(slug);

    if (!parsedSlug.success) {
      return apiError(400, 'INVALID_SLUG', 'Đường dẫn dự án không hợp lệ.', {
        requestId,
      });
    }

    const project = await getEcosystemProjectBySlug(parsedSlug.data);
    if (!project) {
      return apiError(404, 'NOT_FOUND', 'Không tìm thấy dự án này trong hệ sinh thái.', {
        requestId,
      });
    }

    return apiOkWithEtag(req, project, {
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
    });
  } catch (error) {
    return handleApiError(error, 'ecosystem-slug', requestId);
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
