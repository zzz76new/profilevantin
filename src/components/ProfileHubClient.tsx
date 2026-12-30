'use client';

import { useCallback, useEffect, useState } from 'react';
import type { EcosystemProject } from '@/data/ecosystem';
import type { ServiceStatusPayload } from '@/lib/status-service';
import type { ResolvedMediaMap } from '@/lib/assets';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { useNavigationChrome } from '@/components/providers/NavigationChromeProvider';
import { CinematicIntro } from '@/components/intro/CinematicIntro';
import { SiteShell } from '@/components/layout/SiteShell';
import { HeroSection } from '@/components/sections/HeroSection';
import { EcosystemSection } from '@/components/sections/EcosystemSection';
import { AboutCraftSection } from '@/components/sections/AboutCraftSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { ProjectRoadmapModal } from '@/components/ui/ProjectRoadmapModal';

interface ProfileHubClientProps {
  initialProjects: EcosystemProject[];
  initialAccountCount: number;
  initialResourceCount: number;
  initialStatus: ServiceStatusPayload | null;
  media: ResolvedMediaMap;
}

export function ProfileHubClient({
  initialProjects,
  initialAccountCount,
  initialResourceCount,
  initialStatus,
  media,
}: ProfileHubClientProps) {
  const { introSeenInSession, setIntroActive, markIntroSeen } = useNavigationChrome();
  const [introStartVisible] = useState(() => !introSeenInSession);
  const [introDone, setIntroDone] = useState(() => introSeenInSession);
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [selectedProject, setSelectedProject] = useState<EcosystemProject | null>(null);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatusPayload | null>(initialStatus);
  const [accountCount, setAccountCount] = useState(initialAccountCount);
  const [resourceCount, setResourceCount] = useState(initialResourceCount);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const { play } = useSound();
  const { scrollToElement } = useSmoothScroll();

  const handleIntroClosingStart = useCallback(() => {
    markIntroSeen();
  }, [markIntroSeen]);

  const handleIntroComplete = useCallback(() => {
    markIntroSeen();
    setIntroDone(true);
  }, [markIntroSeen]);

  const handleReplayIntro = useCallback(() => {
    setIntroActive(true);
    setIntroDone(false);
    setReplayTrigger((n) => n + 1);
  }, [setIntroActive]);

  // Nạp trạng thái ZzzStream và số lượng mới nhất từ DB ở nền để không chặn intro khi mở trang chủ
  useEffect(() => {
    let active = true;

    const loadLiveData = async () => {
      const [statusRes, storeRes, resourcesRes] = await Promise.allSettled([
        fetch('/api/status').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/store').then((r) => (r.ok ? r.json() : null)),
        fetch('/api/resources').then((r) => (r.ok ? r.json() : null)),
      ]);

      if (!active) return;

      if (
        statusRes.status === 'fulfilled' &&
        statusRes.value?.ok &&
        statusRes.value?.data
      ) {
        setServiceStatus(statusRes.value.data as ServiceStatusPayload);
      }

      if (
        storeRes.status === 'fulfilled' &&
        storeRes.value?.ok &&
        typeof storeRes.value?.data?.total === 'number'
      ) {
        setAccountCount(storeRes.value.data.total);
      }

      if (
        resourcesRes.status === 'fulfilled' &&
        resourcesRes.value?.ok &&
        typeof resourcesRes.value?.data?.total === 'number'
      ) {
        setResourceCount(resourcesRes.value.data.total);
      }
    };

    void loadLiveData();
    return () => {
      active = false;
    };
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
      <CinematicIntro
        replayTrigger={replayTrigger}
        startVisible={introStartVisible}
        onClosingStart={handleIntroClosingStart}
        onComplete={handleIntroComplete}
      />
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

        <AboutCraftSection />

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

        <ContactSection />
      </SiteShell>

      <ProjectRoadmapModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </>
  );
}
