import { getEcosystemProjects } from '@/lib/ecosystem-repo';
import { ACCOUNT_OFFERS, FREE_RESOURCES } from '@/data/catalog';
import { resolveHubMedia } from '@/lib/assets';
import { ProfileHubClient } from '@/components/ProfileHubClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const projects = await getEcosystemProjects('all');
  const media = resolveHubMedia(projects);

  return (
    <ProfileHubClient
      initialProjects={projects}
      initialAccountCount={ACCOUNT_OFFERS.length}
      initialResourceCount={FREE_RESOURCES.length}
      initialStatus={null}
      media={media}
    />
  );
}
