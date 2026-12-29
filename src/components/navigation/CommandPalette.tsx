'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ExternalLink,
  Compass,
  Mail,
  Home,
  LayoutGrid,
  BookOpen,
  ShoppingBag,
  Send,
  Copy,
  Check,
  Volume2,
  VolumeX,
  RotateCcw,
  Layers,
  X,
} from 'lucide-react';
import { OWNER_PROFILE, type EcosystemProject } from '@/data/ecosystem';
import { TELEGRAM_STORE_CONTACT } from '@/data/catalog';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import type { NavSectionId } from '@/components/navigation/AdaptiveNavbar';
import { cn } from '@/lib/utils';

interface CommandAction {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects: EcosystemProject[];
  onNavigate: (id: NavSectionId) => void;
  onSelectProject: (project: EcosystemProject) => void;
  onReplayIntro: () => void;
}

export function CommandPalette({
  open,
  onClose,
  projects,
  onNavigate,
  onSelectProject,
  onReplayIntro,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { enabled, toggleSound, play } = useSound();
  const { lockScroll, unlockScroll } = useSmoothScroll();

  useEffect(() => {
    if (!open) return;
    lockScroll();
    return () => unlockScroll();
  }, [open, lockScroll, unlockScroll]);

  const actions = useMemo<CommandAction[]>(() => {
    const comingSoonActions: CommandAction[] = projects
      .filter((p) => p.status === 'coming_soon')
      .map((p) => ({
        id: `project-${p.id}`,
        group: 'Lộ trình dự án',
        label: `Xem lộ trình ${p.title}`,
        hint: p.eta ?? 'Sắp ra mắt',
        keywords: `${p.title} ${p.tagline} ${p.category} roadmap coming soon`,
        icon: Layers,
        run: () => {
          onSelectProject(p);
          onClose();
        },
      }));

    return [
      {
        id: 'open-telegram',
        group: 'Liên kết nhanh',
        label: `Nhắn Telegram ${TELEGRAM_STORE_CONTACT.handle}`,
        hint: 'Mua tài khoản & hỗ trợ',
        keywords: 'telegram zzzbyu mua acc tai khoan lien he',
        icon: Send,
        run: () => {
          window.open(TELEGRAM_STORE_CONTACT.url, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'open-zzzstream',
        group: 'Liên kết nhanh',
        label: 'Mở ZzzStream',
        hint: 'zzzstream.vercel.app',
        keywords: 'zzzstream xem phim streaming live',
        icon: ExternalLink,
        run: () => {
          window.open(OWNER_PROFILE.links.zzzstream, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'open-tiktok',
        group: 'Liên kết nhanh',
        label: 'Mở TikTok cá nhân',
        hint: OWNER_PROFILE.links.tiktokHandle,
        keywords: 'tiktok 777666zzzst video social',
        icon: ExternalLink,
        run: () => {
          window.open(OWNER_PROFILE.links.tiktok, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'open-github',
        group: 'Liên kết nhanh',
        label: 'Mở GitHub cá nhân',
        hint: 'github.com/zzz76new',
        keywords: 'github code repo profilevantin',
        icon: ExternalLink,
        run: () => {
          window.open(OWNER_PROFILE.links.github, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        id: 'nav-hero',
        group: 'Điều hướng',
        label: 'Trang chủ',
        keywords: 'home hero tong quan 3d',
        icon: Home,
        run: () => {
          onNavigate('hero');
          onClose();
        },
      },
      {
        id: 'nav-ecosystem',
        group: 'Điều hướng',
        label: 'Hệ sinh thái dự án',
        keywords: 'ecosystem bento du an',
        icon: LayoutGrid,
        run: () => {
          onNavigate('ecosystem');
          onClose();
        },
      },
      {
        id: 'nav-resources',
        group: 'Điều hướng',
        label: 'Skill AI & Tài liệu miễn phí',
        keywords: 'skill ai tai lieu hoc thuat mien phi cmos verilog',
        icon: BookOpen,
        run: () => {
          onNavigate('resources');
          onClose();
        },
      },
      {
        id: 'nav-store',
        group: 'Điều hướng',
        label: 'Tài khoản & Gói dịch vụ',
        hint: TELEGRAM_STORE_CONTACT.handle,
        keywords: 'ban acc tai khoan chatgpt gemini canva youtube store',
        icon: ShoppingBag,
        run: () => {
          onNavigate('store');
          onClose();
        },
      },
      {
        id: 'nav-about',
        group: 'Điều hướng',
        label: 'Về mình',
        keywords: 'about vi mach ban dan phan mem',
        icon: Compass,
        run: () => {
          onNavigate('about');
          onClose();
        },
      },
      {
        id: 'nav-contact',
        group: 'Điều hướng',
        label: 'Liên hệ',
        keywords: 'contact form gui tin nhan',
        icon: Mail,
        run: () => {
          onNavigate('contact');
          onClose();
        },
      },
      ...comingSoonActions,
      {
        id: 'copy-telegram',
        group: 'Tiện ích',
        label:
          copiedId === 'telegram'
            ? `Đã sao chép ${TELEGRAM_STORE_CONTACT.handle}`
            : `Sao chép Telegram ${TELEGRAM_STORE_CONTACT.handle}`,
        hint: 'Copy',
        keywords: 'copy telegram zzzbyu',
        icon: copiedId === 'telegram' ? Check : Copy,
        run: () => {
          void navigator.clipboard?.writeText(TELEGRAM_STORE_CONTACT.handle).catch(() => undefined);
          setCopiedId('telegram');
          play('success');
          window.setTimeout(() => {
            setCopiedId(null);
            onClose();
          }, 550);
        },
      },
      {
        id: 'copy-url',
        group: 'Tiện ích',
        label: copiedId === 'url' ? 'Đã sao chép liên kết trang' : 'Sao chép liên kết trang',
        hint: 'Copy URL',
        keywords: 'copy link share url',
        icon: copiedId === 'url' ? Check : Copy,
        run: () => {
          void navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
          setCopiedId('url');
          play('success');
          window.setTimeout(() => {
            setCopiedId(null);
            onClose();
          }, 550);
        },
      },
      {
        id: 'toggle-sound',
        group: 'Tiện ích',
        label: enabled ? 'Tắt hiệu ứng âm thanh' : 'Bật hiệu ứng âm thanh',
        hint: enabled ? 'Đang bật' : 'Đang tắt',
        keywords: 'sound audio sfx mute am thanh',
        icon: enabled ? Volume2 : VolumeX,
        run: () => {
          toggleSound();
          onClose();
        },
      },
      {
        id: 'replay-intro',
        group: 'Tiện ích',
        label: 'Phát lại màn mở đầu 3D',
        keywords: 'intro replay animation 3d',
        icon: RotateCcw,
        run: () => {
          onClose();
          onReplayIntro();
        },
      },
    ];
  }, [
    projects,
    copiedId,
    enabled,
    onClose,
    onNavigate,
    onReplayIntro,
    onSelectProject,
    play,
    toggleSound,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q) ||
        (a.hint?.toLowerCase().includes(q) ?? false)
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        play('close');
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        play('click');
        filtered[activeIndex].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose, play]);

  const grouped = useMemo(() => {
    const map = new Map<string, { item: CommandAction; index: number }[]>();
    filtered.forEach((item, index) => {
      const list = map.get(item.group) ?? [];
      list.push({ item, index });
      map.set(item.group, list);
    });
    return [...map.entries()];
  }, [filtered]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Bảng lệnh nhanh"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              play('close');
              onClose();
            }}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-dock specular-rim relative z-10 w-full max-w-xl overflow-hidden rounded-[22px]"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-skyaccent" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Tìm dự án, tài liệu, gói tài khoản..."
                aria-label="Tìm kiếm lệnh nhanh"
                className="w-full bg-transparent text-base text-ink-primary placeholder:text-ink-muted focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  play('close');
                  onClose();
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink-primary"
                aria-label="Đóng bảng lệnh"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div data-lenis-prevent className="max-h-[58svh] overflow-y-auto overscroll-contain p-2">
              {grouped.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-ink-muted">
                  Không tìm thấy lệnh phù hợp với &ldquo;{query}&rdquo;.
                </div>
              ) : (
                grouped.map(([group, entries]) => (
                  <div key={group} className="mb-2 last:mb-0">
                    <div className="px-3 py-1.5 text-[11px] font-medium text-ink-muted">
                      {group}
                    </div>
                    {entries.map(({ item, index }) => {
                      const Icon = item.icon;
                      const selected = index === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => {
                            setActiveIndex(index);
                            play('hover');
                          }}
                          onClick={() => {
                            play('click');
                            item.run();
                          }}
                          className={cn(
                            'flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors',
                            selected
                              ? 'bg-white/[0.08] text-ink-primary'
                              : 'text-ink-secondary hover:bg-white/[0.05]'
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <Icon
                              className={cn(
                                'h-4 w-4 shrink-0',
                                selected ? 'text-skyaccent' : 'text-ink-muted'
                              )}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.hint && (
                            <span className="hidden truncate font-mono text-[11px] text-ink-muted sm:inline">
                              {item.hint}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2 text-[11px] text-ink-muted">
              <span>Dùng ↑ ↓ để chọn · Enter để mở</span>
              <span className="font-mono">ESC</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
