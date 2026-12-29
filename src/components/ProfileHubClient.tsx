'use client';

import { useCallback, useState } from 'react';
import type { EcosystemProject } from '@/data/ecosystem';
import type { ServiceStatusPayload } from '@/lib/status-service';
import type { ResolvedMediaMap } from '@/lib/assets';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { CinematicIntro } from '@/components/intro/CinematicIntro';
import { SiteShell } from '@/components/layout/SiteShell';
import { HeroSection } from '@/components/sections/HeroSection';
import { EcosystemSection } from '@/components/sections/EcosystemSection';
import { AboutCraftSection } from '@/components/sections/AboutCraftSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { ProjectRoadmapModal } from '@/components/ui/ProjectRoadmapModal';

interface ProfileHubClientProps {
  initialProjects: EcosystemProject[];
  accountCount: number;
  resourceCount: number;
  initialStatus: ServiceStatusPayload | null;
  media: ResolvedMediaMap;
}

export function ProfileHubClient({
  initialProjects,
  accountCount,
  resourceCount,
  initialStatus,
  media,
}: ProfileHubClientProps) {
  const [introDone, setIntroDone] = useState(false);
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [selectedProject, setSelectedProject] = useState<EcosystemProject | null>(null);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatusPayload | null>(initialStatus);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const { play } = useSound();
  const { scrollToElement } = useSmoothScroll();

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroDone(false);
    setReplayTrigger((n) => n + 1);
  }, []);

  const jumpToEcosystem = useCallback(() => {
    const el = document.getElementById('ecosystem');
    if (el) scrollToElement(el, -76);
  }, [scrollToElement]);

  const refreshStatus = useCallback(async () => {
    setRefreshingStatus(true);
    try {
      const res = await fetch('/api/status?refresh=1', { cache: 'no-store' });
      const json = (await res.json()) as { ok: boolean; data?: ServiceStatusPayload };
      if (res.ok && json.ok && json.data) {
        setServiceStatus(json.data);
        play('glass');
      } else {
        play('error');
      }
    } catch {
      play('error');
    } finally {
      setRefreshingStatus(false);
    }
  }, [play]);

  return (
    <>
      <CinematicIntro replayTrigger={replayTrigger} onComplete={handleIntroComplete} />
      <SiteShell
        zzzOnline={serviceStatus ? serviceStatus.status === 'online' : null}
        projects={initialProjects}
        onSelectProject={(project) => setSelectedProject(project)}
        onReplayIntro={handleReplayIntro}
      >
        <HeroSection
          introDone={introDone}
          avatarSrc={media.avatar}
          avatarAltSrc={media.avatarAlt}
          serviceStatus={serviceStatus}
          onJumpToEcosystem={jumpToEcosystem}
        />

        <EcosystemSection
          projects={initialProjects}
          media={media}
          serviceStatus={serviceStatus}
          refreshingStatus={refreshingStatus}
          onRefreshStatus={() => {
            void refreshStatus();
          }}
          onSelectProject={(project) => setSelectedProject(project)}
          accountCount={accountCount}
          resourceCount={resourceCount}
        />

        <AboutCraftSection hardwareImageSrc={media.aboutHardware ?? null} />
        <ContactSection />
      </SiteShell>

      <ProjectRoadmapModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </>
  );
}
