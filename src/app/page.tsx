import { getEcosystemProjects } from '@/lib/ecosystem-repo';
import { getZzzStreamStatus } from '@/lib/status-service';
import { resolveHubMedia } from '@/lib/assets';
import { ProfileHubClient } from '@/components/ProfileHubClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [projects, initialStatus] = await Promise.all([
    getEcosystemProjects('all'),
    getZzzStreamStatus().catch(() => null),
  ]);

  const media = resolveHubMedia(projects);

  return (
    <ProfileHubClient
      initialProjects={projects}
      initialStatus={initialStatus}
      media={media}
    />
  );
}
