'use client';

import { useEffect } from 'react';
import type { EcosystemProject } from '@/data/ecosystem';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { useNavigationChrome } from '@/components/providers/NavigationChromeProvider';
import { Footer } from '@/components/sections/Footer';

interface SiteShellProps {
  children: React.ReactNode;
  zzzOnline?: boolean | null;
  projects?: EcosystemProject[];
  onSelectProject?: (project: EcosystemProject) => void;
  onReplayIntro?: () => void;
}

export function SiteShell({
  children,
  zzzOnline,
  projects,
  onSelectProject,
  onReplayIntro,
}: SiteShellProps) {
  const { scrollToElement } = useSmoothScroll();
  const { registerPageChrome, resetPageChrome } = useNavigationChrome();

  useEffect(() => {
    registerPageChrome({
      zzzOnline,
      projects,
      onSelectProject,
      onReplayIntro,
    });
    return () => {
      resetPageChrome();
    };
  }, [zzzOnline, projects, onSelectProject, onReplayIntro, registerPageChrome, resetPageChrome]);

  return (
    <>
      <main className="relative min-h-[82svh]">{children}</main>
      <Footer onBackToTop={() => scrollToElement(0, 0)} />
    </>
  );
}
