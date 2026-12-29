'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import type { EcosystemProject } from '@/data/ecosystem';
import type { AccountOffer, FreeResource } from '@/data/catalog';
import type { ServiceStatusPayload } from '@/lib/status-service';
import type { ResolvedMediaMap } from '@/lib/assets';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { CinematicIntro } from '@/components/intro/CinematicIntro';
import { ReadingProgress } from '@/components/ui/ReadingProgress';
import { AdaptiveNavbar, type NavSectionId } from '@/components/navigation/AdaptiveNavbar';
import { HeroSection } from '@/components/sections/HeroSection';
import { EcosystemSection } from '@/components/sections/EcosystemSection';
import { ResourcesSection } from '@/components/sections/ResourcesSection';
import { AccountStoreSection } from '@/components/sections/AccountStoreSection';
import { AboutCraftSection } from '@/components/sections/AboutCraftSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { Footer } from '@/components/sections/Footer';
import { ProjectRoadmapModal } from '@/components/ui/ProjectRoadmapModal';
import { ResourceDetailModal } from '@/components/ui/ResourceDetailModal';

const CommandPalette = dynamic(
  () => import('@/components/navigation/CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);

interface ProfileHubClientProps {
  initialProjects: EcosystemProject[];
  initialOffers: AccountOffer[];
  initialResources: FreeResource[];
  initialStatus: ServiceStatusPayload | null;
  media: ResolvedMediaMap;
}

export function ProfileHubClient({
  initialProjects,
  initialOffers,
  initialResources,
  initialStatus,
  media,
}: ProfileHubClientProps) {
  const [introDone, setIntroDone] = useState(false);
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [activeSection, setActiveSection] = useState<NavSectionId>('hero');
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<EcosystemProject | null>(null);
  const [selectedResource, setSelectedResource] = useState<FreeResource | null>(null);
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

  const navigateTo = useCallback(
    (id: NavSectionId) => {
      if (id === 'hero') {
        scrollToElement(0, 0);
        return;
      }
      const el = document.getElementById(id);
      if (!el) return;
      scrollToElement(el, -72);
    },
    [scrollToElement]
  );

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

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => {
          const next = !prev;
          play(next ? 'glass' : 'close');
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [play]);

  // Active section scroll spy
  useEffect(() => {
    const ids: NavSectionId[] = ['hero', 'ecosystem', 'resources', 'store', 'about', 'contact'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const topId = visible[0]?.target.id as NavSectionId | undefined;
        if (topId && ids.includes(topId)) {
          setActiveSection(topId);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <CinematicIntro replayTrigger={replayTrigger} onComplete={handleIntroComplete} />
      <ReadingProgress />
      <AdaptiveNavbar
        activeSection={activeSection}
        onNavigate={navigateTo}
        onOpenCommand={() => setCommandOpen(true)}
        onReplayIntro={handleReplayIntro}
        zzzOnline={serviceStatus ? serviceStatus.status === 'online' : null}
      />

      <main className="relative">
        <HeroSection
          introDone={introDone}
          avatarSrc={media.avatar}
          avatarAltSrc={media.avatarAlt}
          serviceStatus={serviceStatus}
          onJumpToEcosystem={() => navigateTo('ecosystem')}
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
        />

        <ResourcesSection
          resources={initialResources}
          onSelectResource={(resource) => setSelectedResource(resource)}
        />

        <AccountStoreSection offers={initialOffers} />

        <AboutCraftSection hardwareImageSrc={media.aboutHardware ?? null} />
        <ContactSection />
      </main>

      <Footer onBackToTop={() => navigateTo('hero')} />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        projects={initialProjects}
        onNavigate={navigateTo}
        onSelectProject={(p) => setSelectedProject(p)}
        onReplayIntro={handleReplayIntro}
      />

      <ProjectRoadmapModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <ResourceDetailModal
        resource={selectedResource}
        onClose={() => setSelectedResource(null)}
      />
    </>
  );
}
