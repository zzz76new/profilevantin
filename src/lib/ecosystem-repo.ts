import { ECOSYSTEM_PROJECTS, type EcosystemProject } from '@/data/ecosystem';

export type EcosystemFilter = 'all' | 'live' | 'coming_soon';

/**
 * Repository Pattern: tách hoàn toàn tầng đọc dữ liệu khỏi API Routes và Frontend.
 * Sau này khi chuyển sang Supabase / PostgreSQL / Prisma, chỉ cần tạo class mới
 * triển khai interface EcosystemRepository và đổi export `ecosystemRepo`.
 */
export interface EcosystemRepository {
  list(filter?: EcosystemFilter): Promise<EcosystemProject[]>;
  findBySlug(slug: string): Promise<EcosystemProject | null>;
}

class StaticEcosystemRepository implements EcosystemRepository {
  async list(filter: EcosystemFilter = 'all'): Promise<EcosystemProject[]> {
    if (filter === 'all') {
      return [...ECOSYSTEM_PROJECTS];
    }
    if (filter === 'live') {
      return ECOSYSTEM_PROJECTS.filter(
        (item) => item.status === 'live' || item.status === 'active'
      );
    }
    return ECOSYSTEM_PROJECTS.filter((item) => item.status === 'coming_soon');
  }

  async findBySlug(slug: string): Promise<EcosystemProject | null> {
    const found = ECOSYSTEM_PROJECTS.find((item) => item.slug === slug);
    return found ? { ...found } : null;
  }
}

export const ecosystemRepo: EcosystemRepository = new StaticEcosystemRepository();

export async function getEcosystemProjects(
  filter: EcosystemFilter = 'all'
): Promise<EcosystemProject[]> {
  return ecosystemRepo.list(filter);
}
