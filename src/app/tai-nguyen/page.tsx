import type { Metadata } from 'next';
import { getFreeResources } from '@/lib/catalog-repo';
import { ResourcesPageClient } from '@/components/pages/ResourcesPageClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Skill AI & Tài liệu miễn phí',
  description:
    'Kho chia sẻ miễn phí Skill AI, link công cụ và tài liệu học thuật nhiều định dạng (LINK, SKILL, PDF, DOCX, PPTX, TXT, APK, EXE, ZIP).',
};

export default async function ResourcesPage() {
  const resources = await getFreeResources('all');

  return <ResourcesPageClient resources={resources} />;
}
