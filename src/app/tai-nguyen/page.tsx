import type { Metadata } from 'next';
import { getFreeResources } from '@/lib/catalog-repo';
import { getZzzStreamStatus } from '@/lib/status-service';
import { ResourcesPageClient } from '@/components/pages/ResourcesPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Skill AI & Tài liệu miễn phí',
  description:
    'Kho chia sẻ miễn phí Skill AI, link công cụ và tài liệu học thuật nhiều định dạng (LINK, SKILL, PDF, DOCX, PPTX, TXT, APK, EXE, ZIP).',
};

export default async function ResourcesPage() {
  const [resources, status] = await Promise.all([
    getFreeResources('all'),
    getZzzStreamStatus().catch(() => null),
  ]);

  return (
    <ResourcesPageClient
      resources={resources}
      zzzOnline={status ? status.status === 'online' : null}
    />
  );
}
