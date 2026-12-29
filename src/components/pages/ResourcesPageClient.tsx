'use client';

import { useState } from 'react';
import type { FreeResource } from '@/data/catalog';
import { SiteShell } from '@/components/layout/SiteShell';
import { ResourcesSection } from '@/components/sections/ResourcesSection';
import { ResourceDetailModal } from '@/components/ui/ResourceDetailModal';

interface ResourcesPageClientProps {
  resources: FreeResource[];
}

export function ResourcesPageClient({ resources }: ResourcesPageClientProps) {
  const [selectedResource, setSelectedResource] = useState<FreeResource | null>(null);

  return (
    <>
      <SiteShell>
        <ResourcesSection
          resources={resources}
          onSelectResource={(item) => setSelectedResource(item)}
          isStandalonePage
        />
      </SiteShell>

      <ResourceDetailModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
      />
    </>
  );
}
