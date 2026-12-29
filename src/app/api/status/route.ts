import { apiOk, handleApiError, methodNotAllowed } from '@/lib/api-response';
import { getZzzStreamStatus } from '@/lib/status-service';

export const dynamic = 'force-dynamic';

/**
 * Không nhận bất kỳ tham số URL nào từ client (chống SSRF tuyệt đối).
 * Danh sách đích kiểm tra nằm trong allowlist cứng ở status-service.ts.
 */
export async function GET() {
  try {
    const result = await getZzzStreamStatus();

    return apiOk(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=60',
      },
    });
  } catch (error) {
    return handleApiError(error, 'status');
  }
}

export async function POST() {
  return methodNotAllowed('GET');
}
