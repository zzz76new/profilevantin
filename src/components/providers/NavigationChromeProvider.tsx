'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { EcosystemProject } from '@/data/ecosystem';
import { useSound } from '@/components/providers/SoundProvider';
import { ReadingProgress } from '@/components/ui/ReadingProgress';
import { AdaptiveNavbar } from '@/components/navigation/AdaptiveNavbar';

const CommandPalette = dynamic(
  () => import('@/components/navigation/CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);

interface ChromeRegistration {
  zzzOnline?: boolean | null;
  projects?: EcosystemProject[];
  onSelectProject?: (project: EcosystemProject) => void;
  onReplayIntro?: () => void;
}

interface NavigationChromeContextValue {
  openCommand: () => void;
  registerPageChrome: (config: ChromeRegistration) => void;
  resetPageChrome: () => void;
  introSeenInSession: boolean;
  setIntroActive: (active: boolean) => void;
  markIntroSeen: () => void;
}

const NavigationChromeContext = createContext<NavigationChromeContextValue>({
  openCommand: () => {},
  registerPageChrome: () => {},
  resetPageChrome: () => {},
  introSeenInSession: false,
  setIntroActive: () => {},
  markIntroSeen: () => {},
});

/**
 * NavigationChromeProvider nằm tại RootLayout:
 * Giữ AdaptiveNavbar, ReadingProgress và CommandPalette sống XUYÊN SUỐT giữa mọi trang
 * (không bao giờ unmount/remount khi chuyển tab -> viên thuốc trượt mượt 120Hz trên cả PC & Mobile).
 */
export function NavigationChromeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { play } = useSound();
  const [commandOpen, setCommandOpen] = useState(false);
  const [zzzOnline, setZzzOnline] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<EcosystemProject[]>([]);
  const [introSeenInSession, setIntroSeenInSession] = useState(false);
  const [introActive, setIntroActiveState] = useState(false);
  const [onSelectProject, setOnSelectProject] = useState<
    ((project: EcosystemProject) => void) | undefined
  >(undefined);
  const [onReplayIntro, setOnReplayIntro] = useState<(() => void) | undefined>(undefined);

  const isAdminRoute = pathname.startsWith('/admin');
  const isHomeRoute = pathname === '/';
  const hideChromeForIntro = isHomeRoute && (!introSeenInSession || introActive);

  const openCommand = useCallback(() => {
    setCommandOpen(true);
  }, []);

  const setIntroActive = useCallback((active: boolean) => {
    setIntroActiveState(active);
  }, []);

  const markIntroSeen = useCallback(() => {
    setIntroSeenInSession(true);
    setIntroActiveState(false);
  }, []);

  const registerPageChrome = useCallback((config: ChromeRegistration) => {
    if (config.zzzOnline !== undefined) setZzzOnline(config.zzzOnline);
    if (config.projects !== undefined) setProjects(config.projects);
    setOnSelectProject(() => config.onSelectProject);
    setOnReplayIntro(() => config.onReplayIntro);
  }, []);

  const resetPageChrome = useCallback(() => {
    setOnSelectProject(undefined);
    setOnReplayIntro(undefined);
  }, []);

  // Prefetch tất cả route chính sau khi trang sẵn sàng để chuyển tab gần như 0ms
  useEffect(() => {
    if (isAdminRoute) return;
    const timer = window.setTimeout(() => {
      router.prefetch('/');
      router.prefetch('/tai-khoan');
      router.prefetch('/tai-nguyen');
    }, 600);
    return () => window.clearTimeout(timer);
  }, [router, isAdminRoute]);

  // Global Ctrl+K / Cmd+K
  useEffect(() => {
    if (isAdminRoute) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (hideChromeForIntro) return;
        if (e.repeat || (!commandOpen && document.querySelector('dialog:modal'))) return;
        play(commandOpen ? 'close' : 'glass');
        setCommandOpen(!commandOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [play, isAdminRoute, hideChromeForIntro, commandOpen]);

  const value = useMemo(
    () => ({
      openCommand,
      registerPageChrome,
      resetPageChrome,
      introSeenInSession,
      setIntroActive,
      markIntroSeen,
    }),
    [
      openCommand,
      registerPageChrome,
      resetPageChrome,
      introSeenInSession,
      setIntroActive,
      markIntroSeen,
    ]
  );

  return (
    <NavigationChromeContext.Provider value={value}>
      {!isAdminRoute && (
        <div
          className={hideChromeForIntro ? 'invisible pointer-events-none' : undefined}
          aria-hidden={hideChromeForIntro || undefined}
        >
          <ReadingProgress />
          <AdaptiveNavbar
            onOpenCommand={openCommand}
            onReplayIntro={pathname === '/' ? onReplayIntro : undefined}
            zzzOnline={zzzOnline}
          />
        </div>
      )}

      {children}

      {!isAdminRoute && (
        <CommandPalette
          open={commandOpen && !hideChromeForIntro}
          onClose={() => setCommandOpen(false)}
          projects={projects}
          onSelectProject={onSelectProject}
          onReplayIntro={pathname === '/' ? onReplayIntro : undefined}
        />
      )}
    </NavigationChromeContext.Provider>
  );
}

export function useNavigationChrome() {
  return useContext(NavigationChromeContext);
}
