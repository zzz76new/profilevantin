'use client';

import { motion } from 'framer-motion';
import {
  Home,
  LayoutGrid,
  Compass,
  Mail,
  Search,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { useSound } from '@/components/providers/SoundProvider';
import { cn } from '@/lib/utils';

export type NavSectionId = 'hero' | 'ecosystem' | 'about' | 'contact';

const NAV_ITEMS: { id: NavSectionId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'hero', label: 'Tổng quan', shortLabel: 'Trang chủ', icon: Home },
  { id: 'ecosystem', label: 'Hệ sinh thái', shortLabel: 'Dự án', icon: LayoutGrid },
  { id: 'about', label: 'Hành trình', shortLabel: 'Giới thiệu', icon: Compass },
  { id: 'contact', label: 'Liên hệ', shortLabel: 'Liên hệ', icon: Mail },
];

interface AdaptiveNavbarProps {
  activeSection: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  onOpenCommand: () => void;
  onReplayIntro: () => void;
  zzzOnline: boolean | null;
}

export function AdaptiveNavbar({
  activeSection,
  onNavigate,
  onOpenCommand,
  onReplayIntro,
  zzzOnline,
}: AdaptiveNavbarProps) {
  const { enabled, toggleSound, play } = useSound();

  const handleNav = (id: NavSectionId) => {
    play('click');
    onNavigate(id);
  };

  return (
    <>
      {/* Desktop floating top liquid navbar */}
      <header className="fixed inset-x-0 top-4 z-50 hidden justify-center px-4 md:flex">
        <nav
          aria-label="Điều hướng chính"
          className="liquid-glass-dock flex items-center gap-1 rounded-full px-2 py-1.5"
        >
          <button
            type="button"
            onClick={() => handleNav('hero')}
            className="flex h-9 items-center gap-2 rounded-full pl-2.5 pr-3 text-sm font-semibold tracking-tight text-ink-primary transition-colors hover:bg-white/[0.05]"
            aria-label="Về đầu trang — Văn Tín"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-skyaccent-soft/25 bg-white/[0.06] text-[11px] font-semibold">
              VT
            </span>
            <span className="hidden lg:inline">Văn Tín</span>
          </button>

          <div className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />

          <div className="flex items-center gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  onMouseEnter={() => play('hover')}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-9 items-center rounded-full px-3.5 text-[13px] font-medium transition-colors',
                    active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-skyaccent-soft/20 bg-white/[0.08]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                play('crystal');
                onReplayIntro();
              }}
              onMouseEnter={() => play('hover')}
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/[0.06] hover:text-ink-primary"
              aria-label="Phát lại màn mở đầu 3D"
              title="Phát lại Intro"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={toggleSound}
              onMouseEnter={() => play('hover')}
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-white/[0.06] hover:text-ink-primary"
              aria-label={enabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh'}
              aria-pressed={enabled}
              title={enabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
            >
              {enabled ? (
                <Volume2 className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                play('glass');
                onOpenCommand();
              }}
              onMouseEnter={() => play('hover')}
              className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 text-xs text-ink-secondary transition-colors hover:border-skyaccent-soft/25 hover:text-ink-primary"
              aria-label="Mở bảng lệnh nhanh (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Tìm nhanh</span>
              <kbd className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                ⌘K
              </kbd>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile compact top bar */}
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
        <button
          type="button"
          onClick={() => handleNav('hero')}
          className="liquid-glass-dock flex min-h-[44px] items-center gap-2.5 rounded-full pl-2 pr-3.5 text-sm font-semibold text-ink-primary"
          aria-label="Về đầu trang — Văn Tín"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-skyaccent-soft/25 bg-white/[0.06] text-[11px] font-semibold">
            VT
          </span>
          <span>Văn Tín</span>
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              zzzOnline === false ? 'bg-amber-400' : 'live-dot-pulse bg-skyaccent'
            )}
            aria-hidden="true"
          />
        </button>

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

      {/* Mobile thumb-friendly bottom liquid dock */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="liquid-glass-dock mx-auto grid max-w-sm grid-cols-4 gap-1 rounded-2xl p-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium transition-colors',
                  active ? 'text-ink-primary' : 'text-ink-muted'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-skyaccent-soft/20 bg-white/[0.08]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn('relative z-10 h-4 w-4', active && 'text-skyaccent')}
                  aria-hidden="true"
                />
                <span className="relative z-10 whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
