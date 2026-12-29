import { getEcosystemProjects } from '@/lib/ecosystem-repo';
import { getAccountOffers, getFreeResources } from '@/lib/catalog-repo';
import { getZzzStreamStatus } from '@/lib/status-service';
import { resolveHubMedia } from '@/lib/assets';
import { ProfileHubClient } from '@/components/ProfileHubClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [projects, offers, resources, initialStatus] = await Promise.all([
    getEcosystemProjects('all'),
    getAccountOffers('all'),
    getFreeResources('all'),
    getZzzStreamStatus().catch(() => null),
  ]);

  const media = resolveHubMedia(projects);

  return (
    <ProfileHubClient
      initialProjects={projects}
      initialOffers={offers}
      initialResources={resources}
      initialStatus={initialStatus}
      media={media}
    />
  );
}
