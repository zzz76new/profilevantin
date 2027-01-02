'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Home,
  ShoppingBag,
  BookOpen,
  Mail,
  Search,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { cn } from '@/lib/utils';

export type RouteNavId = 'home' | 'accounts' | 'resources' | 'contact';

const NAV_ITEMS: {
  id: RouteNavId;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Trang chủ', href: '/', icon: Home },
  { id: 'accounts', label: 'Tài khoản', href: '/tai-khoan', icon: ShoppingBag },
  { id: 'resources', label: 'Tài nguyên', href: '/tai-nguyen', icon: BookOpen },
  { id: 'contact', label: 'Liên hệ', href: '/#contact', icon: Mail },
];

interface AdaptiveNavbarProps {
  onOpenCommand: () => void;
  onReplayIntro?: () => void;
  zzzOnline: boolean | null;
}

export function AdaptiveNavbar({
  onOpenCommand,
  onReplayIntro,
  zzzOnline,
}: AdaptiveNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { enabled, toggleSound, play } = useSound();
  const { scrollToElement } = useSmoothScroll();

  const [pendingId, setPendingId] = useState<RouteNavId | null>(null);
  const [contactInView, setContactInView] = useState(false);

  // Desktop sliding indicator refs (pure GPU transform, zero Framer Motion layout thrashing)
  const desktopListRef = useRef<HTMLDivElement | null>(null);
  const desktopItemRefs = useRef<Record<RouteNavId, HTMLAnchorElement | null>>({
    home: null,
    accounts: null,
    resources: null,
    contact: null,
  });
  const [pillRect, setPillRect] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
    animate: false,
  });

  // Clear pending indicator as soon as route commits
  useEffect(() => {
    setPendingId(null);
    if (pathname !== '/') {
      setContactInView(false);
    }
  }, [pathname]);

  // Theo dõi nhẹ mục #contact khi đang ở trang chủ để pill tự chuyển sang "Liên hệ" khi cuộn tới cuối
  useEffect(() => {
    if (pathname !== '/') return;
    const el = document.getElementById('contact');
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setContactInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);

  const routeActiveId: RouteNavId = pathname.startsWith('/tai-khoan')
    ? 'accounts'
    : pathname.startsWith('/tai-nguyen')
      ? 'resources'
      : contactInView
        ? 'contact'
        : 'home';

  const activeId: RouteNavId = pendingId ?? routeActiveId;
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeId)
  );
  const isNavigating = pendingId !== null && pendingId !== routeActiveId;

  const measureDesktopPill = useCallback(() => {
    const container = desktopListRef.current;
    const activeEl = desktopItemRefs.current[activeId];
    if (!container || !activeEl) return;
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setPillRect((prev) => ({
      left,
      width,
      ready: true,
      animate: prev.ready,
    }));
  }, [activeId]);

  useLayoutEffect(() => {
    measureDesktopPill();
  }, [measureDesktopPill]);

  useEffect(() => {
    const list = desktopListRef.current;
    if (!list) return;
    const observer = new ResizeObserver(measureDesktopPill);
    observer.observe(list);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measureDesktopPill();
      });
    }
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [measureDesktopPill]);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_ITEMS)[number]
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    play('navigate');

    if (item.id === 'home' && pathname === '/') {
      e.preventDefault();
      setContactInView(false);
      setPendingId(null);
      scrollToElement(0, 0);
      return;
    }

    if (item.id === 'contact') {
      if (pathname === '/') {
        e.preventDefault();
        setPendingId(null);
        setContactInView(true);
        const el = document.getElementById('contact');
        if (el) scrollToElement(el, -76);
        return;
      }
      e.preventDefault();
      setPendingId('contact');
      router.push('/#contact');
      return;
    }

    if (item.href !== pathname) {
      // Optimistic slide immediately on tap/click
      setPendingId(item.id);
    }
  };

  return (
    <>
      {/* Desktop floating top liquid navbar — persistent across routes, GPU-accelerated sliding pill */}
      <header className="fixed inset-x-0 top-4 z-50 hidden justify-center px-3 md:flex">
        <nav
          aria-label="Điều hướng chính"
          className="liquid-glass-dock relative flex max-w-[calc(100vw-1.5rem)] items-center gap-1 overflow-hidden rounded-full px-2 py-1.5"
        >
          {/* Subtle top route-transition shimmer line */}
          {isNavigating && (
            <span
              aria-hidden="true"
              className="nav-progress-bar pointer-events-none absolute inset-x-4 bottom-0 h-[1.5px] rounded-full"
            />
          )}

          <Link
            href="/"
            prefetch
            onClick={(e) => {
              play('navigate');
              if (pathname === '/') {
                e.preventDefault();
                setContactInView(false);
                scrollToElement(0, 0);
              } else {
                setPendingId('home');
              }
            }}
            className="flex h-11 shrink-0 items-center gap-2.5 rounded-full pl-1.5 pr-3 text-sm font-semibold tracking-tight text-ink-primary transition-colors hover:bg-white/[0.06] active:scale-[0.98]"
            aria-label="Về trang chủ — Tín Aka Dev"
          >
            <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-skyaccent-soft/45 bg-white">
              <Image
                src="/avatar.jpg"
                alt="Tín Aka Dev"
                fill
                sizes="28px"
                className="object-cover"
              />
            </span>
            <span>Tín Aka Dev</span>
          </Link>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-white/15" aria-hidden="true" />

          <div ref={desktopListRef} className="relative flex items-center gap-0.5">
            {/* Persistent GPU sliding pill */}
            <span
              aria-hidden="true"
              style={{
                width: pillRect.width,
                transform: `translate3d(${pillRect.left}px, 0, 0)`,
                opacity: pillRect.ready ? 1 : 0,
              }}
              className={cn(
                'pointer-events-none absolute inset-y-0 left-0 rounded-full border border-skyaccent-soft/35 bg-white/[0.1] shadow-[inset_0_1px_0_rgba(186,230,253,0.22)]',
                pillRect.animate && 'transition-[transform,opacity] duration-200 ease-optical'
              )}
            />

            {NAV_ITEMS.map((item) => {
              const active = activeId === item.id;
              return (
                <Link
                  key={item.id}
                  ref={(node) => {
                    desktopItemRefs.current[item.id] = node;
                  }}
                  href={item.href}
                  prefetch
                  onClick={(e) => handleNavClick(e, item)}
                  onMouseEnter={() => {
                    play('hover');
                    if (item.href.startsWith('/') && !item.href.includes('#')) {
                      router.prefetch(item.href);
                    }
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative z-10 flex h-11 shrink-0 touch-manipulation items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 active:scale-[0.97]',
                    active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-white/15" aria-hidden="true" />

          <div className="flex shrink-0 items-center gap-1">
            {onReplayIntro && (
              <button
                type="button"
                onClick={() => {
                  play('crystal');
                  onReplayIntro();
                }}
                onMouseEnter={() => play('hover')}
                className="hidden h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink-primary active:scale-95 lg:flex"
                aria-label="Phát lại màn mở đầu 3D"
                title="Phát lại Intro"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleSound}
              onMouseEnter={() => play('hover')}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink-primary active:scale-95"
              aria-label={enabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
              aria-pressed={enabled}
              title={enabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
            >
              {enabled ? (
                <Volume2 className="h-4 w-4 text-skyaccent" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                play('glass');
                onOpenCommand();
              }}
              onMouseEnter={() => play('hover')}
              className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/35 hover:text-ink-primary active:scale-[0.98]"
              aria-label="Mở bảng lệnh nhanh (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Tìm nhanh</span>
              <kbd className="hidden rounded border border-white/15 bg-black/35 px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary lg:inline">
                ⌘K
              </kbd>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile compact top bar */}
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
        <Link
          href="/"
          prefetch
          onClick={(e) => {
            play('navigate');
            if (pathname === '/') {
              e.preventDefault();
              setContactInView(false);
              scrollToElement(0, 0);
            } else {
              setPendingId('home');
            }
          }}
          className="liquid-glass-dock flex min-h-[44px] touch-manipulation items-center gap-2.5 rounded-full pl-1.5 pr-3.5 text-sm font-semibold text-ink-primary active:scale-[0.97]"
          aria-label="Về trang chủ — Tín Aka Dev"
        >
          <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-skyaccent-soft/45 bg-white">
            <Image
              src="/avatar.jpg"
              alt="Tín Aka Dev"
              fill
              sizes="32px"
              className="object-cover"
            />
          </span>
          <span>Tín Aka Dev</span>
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              zzzOnline === false ? 'bg-amber-400' : 'live-dot-pulse bg-skyaccent'
            )}
            aria-hidden="true"
          />
        </Link>

        <div className="liquid-glass-dock flex items-center gap-1 rounded-full p-1">
          <button
            type="button"
            onClick={toggleSound}
            className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full text-ink-secondary active:scale-95 active:bg-white/10"
            aria-label={enabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
            aria-pressed={enabled}
          >
            {enabled ? (
              <Volume2 className="h-4 w-4 text-skyaccent" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              play('glass');
              onOpenCommand();
            }}
            className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full text-ink-secondary active:scale-95 active:bg-white/10"
            aria-label="Mở bảng lệnh nhanh"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile thumb-friendly 4-item bottom dock — persistent GPU sliding pill (120Hz native feel) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="liquid-glass-dock relative mx-auto max-w-md overflow-hidden rounded-2xl p-1.5">
          {isNavigating && (
            <span
              aria-hidden="true"
              className="nav-progress-bar pointer-events-none absolute inset-x-4 top-0 h-[1.5px] rounded-full"
            />
          )}

          <div className="relative grid grid-cols-4">
            {/* Pure CSS GPU sliding indicator across the 4 equal columns */}
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
              }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-xl border border-skyaccent-soft/35 bg-white/[0.11] shadow-[inset_0_1px_0_rgba(186,230,253,0.22)] transition-transform duration-200 ease-optical"
            />

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeId === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  prefetch
                  onClick={(e) => handleNavClick(e, item)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative z-10 flex min-h-[50px] touch-manipulation flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-[color,transform] duration-200 active:scale-[0.94]',
                    active ? 'text-ink-primary' : 'text-ink-secondary'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 transition-colors duration-200',
                      active && 'text-skyaccent'
                    )}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
