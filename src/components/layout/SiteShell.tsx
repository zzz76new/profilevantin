'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { EcosystemProject } from '@/data/ecosystem';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { ReadingProgress } from '@/components/ui/ReadingProgress';
import { AdaptiveNavbar } from '@/components/navigation/AdaptiveNavbar';
import { Footer } from '@/components/sections/Footer';

const CommandPalette = dynamic(
  () => import('@/components/navigation/CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);

interface SiteShellProps {
  children: React.ReactNode;
  zzzOnline?: boolean | null;
  projects?: EcosystemProject[];
  onSelectProject?: (project: EcosystemProject) => void;
  onReplayIntro?: () => void;
}

export function SiteShell({
  children,
  zzzOnline = null,
  projects = [],
  onSelectProject,
  onReplayIntro,
}: SiteShellProps) {
  const [commandOpen, setCommandOpen] = useState(false);
  const { play } = useSound();
  const { scrollToElement } = useSmoothScroll();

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

  return (
    <>
      <ReadingProgress />
      <AdaptiveNavbar
        onOpenCommand={() => setCommandOpen(true)}
        onReplayIntro={onReplayIntro}
        zzzOnline={zzzOnline}
      />

      <main className="relative min-h-[82svh]">{children}</main>

      <Footer onBackToTop={() => scrollToElement(0, 0)} />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        projects={projects}
        onSelectProject={onSelectProject}
        onReplayIntro={onReplayIntro}
      />
    </>
  );
}
