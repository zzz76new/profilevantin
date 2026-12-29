import { ECOSYSTEM_PROJECTS, type EcosystemProject } from '@/data/ecosystem';

export type EcosystemFilter = 'all' | 'live' | 'coming_soon';

export interface EcosystemSummary {
  total: number;
  liveCount: number;
  comingSoonCount: number;
}

/**
 * Repository Pattern: tách hoàn toàn tầng đọc dữ liệu khỏi API Routes và Frontend.
 * Sau này khi chuyển sang Supabase / PostgreSQL / Prisma, chỉ cần tạo class mới
 * triển khai interface EcosystemRepository và đổi export `ecosystemRepo`.
 */
export interface EcosystemRepository {
  list(filter?: EcosystemFilter, query?: string): Promise<EcosystemProject[]>;
  findBySlug(slug: string): Promise<EcosystemProject | null>;
  summary(): Promise<EcosystemSummary>;
}

function normalizeSearch(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

class StaticEcosystemRepository implements EcosystemRepository {
  async list(filter: EcosystemFilter = 'all', query = ''): Promise<EcosystemProject[]> {
    let items: EcosystemProject[];
    if (filter === 'all') {
      items = [...ECOSYSTEM_PROJECTS];
    } else if (filter === 'live') {
      items = ECOSYSTEM_PROJECTS.filter(
        (item) => item.status === 'live' || item.status === 'active'
      );
    } else {
      items = ECOSYSTEM_PROJECTS.filter((item) => item.status === 'coming_soon');
    }

    const q = normalizeSearch(query);
    if (!q) return items;

    return items.filter((item) => {
      const haystack = normalizeSearch(
        [item.title, item.tagline, item.description, item.category, ...item.techStack].join(' ')
      );
      return haystack.includes(q);
    });
  }

  async findBySlug(slug: string): Promise<EcosystemProject | null> {
    const found = ECOSYSTEM_PROJECTS.find((item) => item.slug === slug);
    return found ? { ...found } : null;
  }

  async summary(): Promise<EcosystemSummary> {
    const total = ECOSYSTEM_PROJECTS.length;
    const liveCount = ECOSYSTEM_PROJECTS.filter(
      (item) => item.status === 'live' || item.status === 'active'
    ).length;
    const comingSoonCount = ECOSYSTEM_PROJECTS.filter(
      (item) => item.status === 'coming_soon'
    ).length;

    return { total, liveCount, comingSoonCount };
  }
}

export const ecosystemRepo: EcosystemRepository = new StaticEcosystemRepository();

export async function getEcosystemProjects(
  filter: EcosystemFilter = 'all',
  query = ''
): Promise<EcosystemProject[]> {
  return ecosystemRepo.list(filter, query);
}

export async function getEcosystemSummary(): Promise<EcosystemSummary> {
  return ecosystemRepo.summary();
}

export async function getEcosystemProjectBySlug(slug: string): Promise<EcosystemProject | null> {
  return ecosystemRepo.findBySlug(slug);
}
