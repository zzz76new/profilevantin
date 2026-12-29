'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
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

  const activeId: RouteNavId = pathname.startsWith('/tai-khoan')
    ? 'accounts'
    : pathname.startsWith('/tai-nguyen')
      ? 'resources'
      : 'home';

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_ITEMS)[number]
  ) => {
    play('navigate');

    if (item.id === 'home' && pathname === '/') {
      e.preventDefault();
      scrollToElement(0, 0);
      return;
    }

    if (item.id === 'contact') {
      if (pathname === '/') {
        e.preventDefault();
        const el = document.getElementById('contact');
        if (el) scrollToElement(el, -76);
      } else {
        e.preventDefault();
        router.push('/#contact');
      }
    }
  };

  return (
    <>
      {/* Desktop floating top liquid navbar — 4 primary routes, clean & crisp */}
      <header className="fixed inset-x-0 top-4 z-50 hidden justify-center px-3 md:flex">
        <nav
          aria-label="Điều hướng chính"
          className="liquid-glass-dock flex max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full px-2 py-1.5"
        >
          <Link
            href="/"
            onClick={(e) => {
              play('navigate');
              if (pathname === '/') {
                e.preventDefault();
                scrollToElement(0, 0);
              }
            }}
            className="flex h-9 shrink-0 items-center gap-2.5 rounded-full pl-1.5 pr-3 text-sm font-semibold tracking-tight text-ink-primary transition-colors hover:bg-white/[0.06]"
            aria-label="Về trang chủ — Đinh Văn Tín"
          >
            <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-skyaccent-soft/40 bg-white">
              <Image
                src="/avatar.jpg"
                alt="Văn Tín"
                fill
                sizes="28px"
                className="object-cover"
              />
            </span>
            <span>Văn Tín</span>
          </Link>

          <div className="mx-0.5 h-4 w-px shrink-0 bg-white/15" aria-hidden="true" />

          <div className="flex items-center gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = activeId === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  onMouseEnter={() => play('hover')}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors',
                    active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-skyaccent-soft/30 bg-white/[0.09]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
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
                className="hidden h-9 w-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink-primary lg:flex"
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
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink-primary"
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
              className="flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/35 hover:text-ink-primary"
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
          onClick={(e) => {
            play('navigate');
            if (pathname === '/') {
              e.preventDefault();
              scrollToElement(0, 0);
            }
          }}
          className="liquid-glass-dock flex min-h-[44px] items-center gap-2.5 rounded-full pl-1.5 pr-3.5 text-sm font-semibold text-ink-primary"
          aria-label="Về trang chủ — Văn Tín"
        >
          <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-skyaccent-soft/40 bg-white">
            <Image
              src="/avatar.jpg"
              alt="Văn Tín"
              fill
              sizes="32px"
              className="object-cover"
            />
          </span>
          <span>Văn Tín</span>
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
            className="flex h-[38px] w-[38px] items-center justify-center rounded-full text-ink-secondary active:bg-white/10"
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
            className="flex h-[38px] w-[38px] items-center justify-center rounded-full text-ink-secondary active:bg-white/10"
            aria-label="Mở bảng lệnh nhanh"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile thumb-friendly 4-item bottom liquid dock */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="liquid-glass-dock mx-auto grid max-w-md grid-cols-4 gap-1 rounded-2xl p-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeId === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors',
                  active ? 'text-ink-primary' : 'text-ink-secondary'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-skyaccent-soft/30 bg-white/[0.1]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn('relative z-10 h-4 w-4', active && 'text-skyaccent')}
                  aria-hidden="true"
                />
                <span className="relative z-10 whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
