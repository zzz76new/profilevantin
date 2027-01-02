'use client';

import { ModalLayer } from '@/components/ui/ModalLayer';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ExternalLink,
  Mail,
  Home,
  BookOpen,
  ShoppingBag,
  Send,
  Copy,
  Check,
  Volume2,
  VolumeX,
  RotateCcw,
  Layers,
  Shield,
  X,
} from 'lucide-react';
import { OWNER_PROFILE, type EcosystemProject } from '@/data/ecosystem';
import { TELEGRAM_STORE_CONTACT } from '@/data/catalog';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { isSafeExternalUrl } from '@/lib/urls';
import { cn, normalizeSearch } from '@/lib/utils';

function openSafeExternal(url: string) {
  if (!isSafeExternalUrl(url)) return;
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (win) win.opener = null;
}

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
  projects?: EcosystemProject[];
  onSelectProject?: (project: EcosystemProject) => void;
  onReplayIntro?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  projects = [],
  onSelectProject,
  onReplayIntro,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { enabled, toggleSound, play } = useSound();
  const { scrollToElement } = useSmoothScroll();

  const actions = useMemo<CommandAction[]>(() => {
    const comingSoonActions: CommandAction[] = onSelectProject
      ? projects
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
          }))
      : [];

    const list: CommandAction[] = [
      {
        id: 'route-home',
        group: 'Các trang',
        label: 'Trang chủ',
        hint: '/',
        keywords: 'home trang chu tong quan du an zzzstream tiktok',
        icon: Home,
        run: () => {
          onClose();
          if (pathname === '/') {
            scrollToElement(0, 0);
          } else {
            router.push('/');
          }
        },
      },
      {
        id: 'route-accounts',
        group: 'Các trang',
        label: 'Các loại tài khoản',
        hint: '/tai-khoan',
        keywords: 'ban acc tai khoan chatgpt claude gemini canva capcut netflix youtube spotify',
        icon: ShoppingBag,
        run: () => {
          onClose();
          router.push('/tai-khoan');
        },
      },
      {
        id: 'route-resources',
        group: 'Các trang',
        label: 'Skill AI & Tài liệu miễn phí',
        hint: '/tai-nguyen',
        keywords: 'skill ai tai lieu hoc thuat mien phi pdf word ppt txt apk exe link',
        icon: BookOpen,
        run: () => {
          onClose();
          router.push('/tai-nguyen');
        },
      },
      {
        id: 'route-contact',
        group: 'Các trang',
        label: 'Liên hệ trực tiếp',
        hint: '/#contact',
        keywords: 'contact form gui tin nhan email lien he',
        icon: Mail,
        run: () => {
          onClose();
          if (pathname === '/') {
            const el = document.getElementById('contact');
            if (el) scrollToElement(el, -76);
          } else {
            router.push('/#contact');
          }
        },
      },
      {
        id: 'route-admin',
        group: 'Quản trị',
        label: 'Trang quản trị nội dung (Admin)',
        hint: '/admin',
        keywords: 'admin quan tri nhap tai lieu san pham database',
        icon: Shield,
        run: () => {
          onClose();
          router.push('/admin');
        },
      },
      {
        id: 'open-telegram',
        group: 'Liên kết nhanh',
        label: `Nhắn Telegram ${TELEGRAM_STORE_CONTACT.handle}`,
        hint: 'Hỏi giá & hỗ trợ',
        keywords: 'telegram zzzbyu mua acc tai khoan lien he',
        icon: Send,
        run: () => {
          openSafeExternal(TELEGRAM_STORE_CONTACT.url);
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
          openSafeExternal(OWNER_PROFILE.links.zzzstream);
          onClose();
        },
      },
      {
        id: 'open-tiktok',
        group: 'Liên kết nhanh',
        label: 'Mở TikTok cá nhân',
        hint: OWNER_PROFILE.links.tiktokHandle,
        keywords: 'tiktok 777666zzzst nolovenolife video social',
        icon: ExternalLink,
        run: () => {
          openSafeExternal(OWNER_PROFILE.links.tiktok);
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
          openSafeExternal(OWNER_PROFILE.links.github);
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
        label: copiedId === 'url' ? 'Đã sao chép liên kết trang' : 'Sao chép liên kết hiện tại',
        hint: 'Copy URL',
        keywords: 'copy link share url',
        icon: copiedId === 'url' ? Check : Copy,
        run: () => {
          void navigator.clipboard?.writeText(window.location.origin + pathname).catch(() => undefined);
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
    ];

    if (onReplayIntro) {
      list.push({
        id: 'replay-intro',
        group: 'Tiện ích',
        label: 'Phát lại màn mở đầu 3D',
        keywords: 'intro replay animation 3d',
        icon: RotateCcw,
        run: () => {
          onClose();
          onReplayIntro();
        },
      });
    }

    return list;
  }, [
    projects,
    copiedId,
    enabled,
    pathname,
    router,
    scrollToElement,
    onClose,
    onReplayIntro,
    onSelectProject,
    play,
    toggleSound,
  ]);

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return actions;
    return actions.filter((action) =>
      [action.label, action.group, action.keywords, action.hint].some(
        (text) => text && normalizeSearch(text).includes(q)
      )
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.target !== inputRef.current) return;
      if (e.key === 'ArrowDown') {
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
  }, [open, filtered, activeIndex, play]);

  useEffect(() => {
    if (open) {
      document.getElementById('command-' + activeIndex)?.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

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
        <ModalLayer
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[max(1rem,8dvh)]"
          onCancel={(event) => {
            event.preventDefault();
            play('close');
            onClose();
          }}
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
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-skyaccent" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Tìm trang hoặc lệnh…"
                aria-label="Tìm kiếm lệnh nhanh"
                className="min-w-0 flex-1 bg-transparent text-base text-ink-primary placeholder:text-ink-muted focus:outline-none sm:text-sm"
              />
              <span role="status" className="sr-only">
                {filtered[activeIndex]?.label ?? 'Không có lệnh phù hợp'}
              </span>
              <button
                type="button"
                onClick={() => {
                  play('close');
                  onClose();
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-white/[0.08] hover:text-ink-primary"
                aria-label="Đóng bảng lệnh"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div data-lenis-prevent className="max-h-[min(58svh,calc(90dvh-8rem))] overflow-y-auto overscroll-contain p-2">
              {grouped.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-ink-secondary">
                  Không tìm thấy lệnh phù hợp với &ldquo;{query}&rdquo;.
                </div>
              ) : (
                grouped.map(([group, entries]) => (
                  <div key={group} className="mb-2 last:mb-0">
                    <div className="px-3 py-1.5 text-xs font-medium text-ink-muted">{group}</div>
                    {entries.map(({ item, index }) => {
                      const Icon = item.icon;
                      const selected = index === activeIndex;
                      return (
                        <button
                          key={item.id}
                          id={'command-' + index}
                          aria-current={selected ? 'true' : undefined}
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
                              ? 'bg-white/[0.1] text-ink-primary'
                              : 'text-ink-secondary hover:bg-white/[0.06]'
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
                            <span className="hidden truncate font-mono text-xs text-ink-muted sm:inline">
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

            <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-xs text-ink-muted">
              <span>Dùng ↑ ↓ để chọn · Enter để mở</span>
              <span className="font-mono">ESC</span>
            </div>
          </motion.div>
        </ModalLayer>
      )}
    </AnimatePresence>
  );
}
