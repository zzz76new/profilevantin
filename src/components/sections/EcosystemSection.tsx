'use client';

import { safeLink } from '@/lib/urls';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import {
  ArrowUpRight,
  RefreshCw,
  Pause,
  Play,
  Film,
  Sparkles,
  Tv,
  ChevronRight,
  ShoppingBag,
  BookOpen,
} from 'lucide-react';
import type { EcosystemProject } from '@/data/ecosystem';
import type { ServiceStatusPayload } from '@/lib/status-service';
import type { ResolvedMediaMap } from '@/lib/assets';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { SmartImage } from '@/components/ui/SmartImage';
import { BlueprintGraphic } from '@/components/ui/BlueprintGraphic';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSound } from '@/components/providers/SoundProvider';
import { cn, formatRelativeTime } from '@/lib/utils';

type FilterTab = 'all' | 'live' | 'coming_soon';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'live', label: 'Đang chạy' },
  { id: 'coming_soon', label: 'Sắp ra mắt' },
];

const ZZZ_SLIDES = [
  {
    title: 'Trang chủ',
    caption: 'Khám phá và lọc phim nhanh.',
    icon: Film,
    accent: 'Trang chủ',
  },
  {
    title: 'Trình phát',
    caption: 'Xem mượt trên điện thoại lẫn laptop.',
    icon: Tv,
    accent: 'Xem phim',
  },
  {
    title: 'Danh sách',
    caption: 'Gợi ý và xem tiếp gọn gàng.',
    icon: Sparkles,
    accent: 'Thư viện',
  },
];

const TIKTOK_FRAMES = [
  { label: 'Tờ 500k gấp ba' },
  { label: 'Hình nhân thứ bảy' },
  { label: 'Hồ sơ dân gian' },
];

const PREVIEW_APP_LOGOS = [
  { name: 'ChatGPT', src: '/logos/openai.svg' },
  { name: 'Claude', src: '/logos/claude.svg' },
  { name: 'Canva', src: '/logos/canva.svg' },
  { name: 'CapCut', src: '/logos/capcut.svg' },
  { name: 'YouTube', src: '/logos/youtube.svg' },
];

function ZzzStreamFallbackSlide({ index }: { index: number }) {
  const slide = ZZZ_SLIDES[index] ?? ZZZ_SLIDES[0]!;
  const Icon = slide.icon;

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#14171d] via-[#0e1014] to-[#0a0b0e] p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs font-medium text-skyaccent-soft">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {slide.accent}
        </span>
      </div>

      <div className="my-3 grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((col) => (
          <div
            key={col}
            className={cn(
              'relative h-16 overflow-hidden rounded-lg border transition-colors sm:h-20',
              col === index
                ? 'border-skyaccent-soft/35 bg-white/[0.08]'
                : 'border-white/10 bg-white/[0.03]'
            )}
          >
            <div className="absolute inset-x-2 bottom-2 space-y-1">
              <div className="h-1.5 w-3/4 rounded-full bg-white/25" />
              <div className="h-1 w-1/2 rounded-full bg-white/15" />
            </div>
          </div>
        ))}
      </div>

      <div>
        <p className="text-sm font-medium text-ink-primary">{slide.title}</p>
        <p className="text-xs text-ink-secondary">{slide.caption}</p>
      </div>
    </div>
  );
}

function ZzzStreamCard({
  project,
  mediaList,
  serviceStatus,
  refreshing,
  onRefreshStatus,
}: {
  project: EcosystemProject;
  mediaList: (string | null)[];
  serviceStatus: ServiceStatusPayload | null;
  refreshing: boolean;
  onRefreshStatus: () => void;
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [relativeChecked, setRelativeChecked] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const { play } = useSound();
  const preview = useRef<HTMLDivElement>(null);
  const inView = useInView(preview, { amount: 0.2 });
  const [tabActive, setTabActive] = useState(true);

  useEffect(() => {
    const sync = () => setTabActive(!document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  useEffect(() => {
    if (!serviceStatus?.checkedAt) {
      setRelativeChecked(null);
      return;
    }
    const update = () => setRelativeChecked(formatRelativeTime(serviceStatus.checkedAt));
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, [serviceStatus?.checkedAt]);

  const shouldAutoPlay = inView && tabActive && !paused && !hovered && !reduced;

  useEffect(() => {
    if (!shouldAutoPlay) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ZZZ_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [shouldAutoPlay]);

  const isOnline = serviceStatus?.status === 'online';

  return (
    <LiquidCard className="h-full border-skyaccent-soft/20 p-5 sm:p-6">
      <div className="flex h-full flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 text-xs font-medium text-skyaccent-soft">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    isOnline ? 'live-dot-pulse bg-skyaccent' : 'bg-amber-400'
                  )}
                  aria-hidden="true"
                />
                {serviceStatus === null ? 'Đang kiểm tra' : isOnline ? 'Live' : 'Ngoại tuyến'}
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-ink-primary">
                Sản phẩm thật
              </span>
              <div className="inline-flex items-center gap-1.5">
                {serviceStatus?.latencyMs != null && (
                  <span className="whitespace-nowrap font-mono text-xs tabular-nums text-ink-secondary">
                    {serviceStatus.latencyMs}ms{relativeChecked ? ` · ${relativeChecked}` : ''}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    play('click');
                    onRefreshStatus();
                  }}
                  disabled={refreshing}
                  aria-label="Kiểm tra lại trạng thái ZzzStream"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-ink-secondary transition-colors hover:border-skyaccent-soft/40 hover:text-ink-primary disabled:opacity-50"
                >
                  <RefreshCw
                    className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
            <h3 className="text-2xl font-semibold tracking-tight text-ink-primary">
              {project.title}
            </h3>
            <p className="max-w-lg text-sm leading-relaxed text-ink-secondary">
              {project.description}
            </p>
          </div>

          {safeLink(project.href) && (
            <a
              href={safeLink(project.href)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play('click')}
              aria-label="Mở ZzzStream trong tab mới"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-ink-primary transition-colors hover:border-skyaccent-soft/45 hover:bg-skyaccent hover:text-[#09090b]"
            >
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          )}
        </div>

        {/* Auto Crossfade & Hover Switch Showcase */}
        <div
          ref={preview}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setHovered(true);
          }}
          onPointerLeave={() => setHovered(false)}
          className="relative overflow-hidden rounded-2xl border border-white/12 bg-surface-1"
        >
          <div className="relative h-[220px] w-full sm:h-[260px]">
            <AnimatePresence initial={false} mode="sync">
              <motion.div
                key={activeSlide}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="ken-burns absolute inset-0"
                style={{ animationPlayState: shouldAutoPlay ? 'running' : 'paused' }}
              >
                <SmartImage
                  src={mediaList[activeSlide] ?? null}
                  alt={`Ảnh chụp thật ZzzStream khung ${activeSlide + 1}`}
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  fallback={<ZzzStreamFallbackSlide index={activeSlide} />}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Slim progress bar */}
          <div className="h-[2px] w-full bg-white/[0.08]" aria-hidden="true">
            {shouldAutoPlay && (
              <motion.div
                key={`${activeSlide}-${paused}-${hovered}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 4.5, ease: 'linear' }}
                style={{ transformOrigin: '0% 50%' }}
                className="h-full w-full bg-skyaccent/85"
              />
            )}
          </div>

          {/* Accessible controls */}
          <div className="flex items-center justify-between gap-1 px-2 py-2.5 sm:gap-3 sm:px-3.5">
            <div className="flex items-center gap-0 sm:gap-1.5" role="group" aria-label="Chọn khung ảnh ZzzStream">
              {ZZZ_SLIDES.map((slide, idx) => {
                const selected = idx === activeSlide;
                return (
                  <button
                    key={slide.title}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Khung ${idx + 1}: ${slide.title}`}
                    onMouseEnter={() => {
                      setActiveSlide(idx);
                      play('hover');
                    }}
                    onClick={() => {
                      setActiveSlide(idx);
                      play('click');
                    }}
                    className={cn(
                      'flex h-8 items-center justify-center rounded-full px-2 transition-all',
                      selected ? 'bg-white/[0.1]' : 'hover:bg-white/[0.06]'
                    )}
                  >
                    <span
                      className={cn(
                        'block h-1.5 rounded-full transition-all duration-300',
                        selected ? 'w-5 bg-skyaccent' : 'w-2 bg-white/35'
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setPaused((p) => !p);
                play('switch');
              }}
              aria-label={paused ? 'Tiếp tục tự chuyển ảnh' : 'Tạm dừng tự chuyển ảnh'}
              className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 px-2 sm:px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-white/25 hover:text-ink-primary"
            >
              {paused ? (
                <>
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>Phát</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" aria-hidden="true" />
                  <span>Tạm dừng</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-2">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-xs text-ink-secondary"
              >
                {tech}
              </span>
            ))}
          </div>

          {safeLink(project.href) && (
            <a
              href={safeLink(project.href)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play('click')}
              className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-1.5 text-sm font-semibold text-skyaccent-soft transition-colors hover:text-ink-primary"
            >
              <span>zzzstream.vercel.app</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </LiquidCard>
  );
}

function TikTokFanCard({
  project,
  mediaList,
}: {
  project: EcosystemProject;
  mediaList: (string | null)[];
}) {
  const [fanned, setFanned] = useState(false);
  const reduced = useReducedMotion();
  const { play } = useSound();

  return (
    <LiquidCard className="h-full border-skyaccent-soft/20 p-5 sm:p-6">
      <div
        className="flex h-full flex-col gap-5"
        onMouseEnter={() => setFanned(true)}
        onMouseLeave={() => setFanned(false)}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 text-xs font-medium text-skyaccent-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-skyaccent" aria-hidden="true" />
                Active
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-xs font-medium text-ink-primary">
                Kênh thật
              </span>
            </div>
            <h3 className="text-2xl font-semibold tracking-tight text-ink-primary">
              {project.title}
            </h3>
            <p className="text-sm font-medium text-ink-secondary">{project.tagline}</p>
          </div>

          {safeLink(project.href) && (
            <a
              href={safeLink(project.href)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play('click')}
              aria-label="Mở kênh TikTok @777666zzzst"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-ink-primary transition-colors hover:border-skyaccent-soft/45 hover:bg-white hover:text-[#09090b]"
            >
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          )}
        </div>

        {/* Fan-out 9:16 real TikTok video stack */}
        <motion.div
          whileInView={!reduced ? 'open' : undefined}
          viewport={{ once: true, amount: 0.45 }}
          className="relative mx-auto flex h-[245px] w-full max-w-[300px] items-center justify-center py-2"
        >
          {[0, 2, 1].map((idx) => {
            const isCenter = idx === 1;
            const isLeft = idx === 0;
            const frame = TIKTOK_FRAMES[idx] ?? TIKTOK_FRAMES[0]!;
            const transformStyle = isCenter
              ? fanned
                ? 'translateY(-8px) scale(1.04)'
                : 'translateY(0px) scale(1)'
              : isLeft
                ? fanned
                  ? 'translateX(-60px) translateY(8px) rotate(-8deg) scale(0.92)'
                  : 'translateX(-30px) translateY(10px) rotate(-4deg) scale(0.9)'
                : fanned
                  ? 'translateX(60px) translateY(8px) rotate(8deg) scale(0.92)'
                  : 'translateX(30px) translateY(10px) rotate(4deg) scale(0.9)';

            return (
              <div
                key={frame.label}
                style={{
                  transform: reduced ? undefined : transformStyle,
                  zIndex: isCenter ? 20 : 10,
                }}
                className={cn(
                  'absolute aspect-[9/16] h-[222px] overflow-hidden rounded-2xl border border-white/15 bg-surface-2 shadow-glass transition-transform duration-500 ease-optical',
                  isCenter && 'border-skyaccent-soft/40'
                )}
              >
                <SmartImage
                  src={mediaList[idx] ?? null}
                  alt={`Video TikTok ${frame.label}`}
                  sizes="150px"
                  fallback={
                    <div className="flex h-full w-full flex-col justify-end bg-gradient-to-b from-[#171920] to-[#0c0d11] p-3">
                      <div className="space-y-1.5">
                        <div className="h-1 w-7 rounded-full bg-skyaccent/60" />
                        <p className="text-xs font-medium leading-tight text-ink-primary">
                          {frame.label}
                        </p>
                      </div>
                    </div>
                  }
                />
                {mediaList[idx] && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-[#09090b]/85 via-transparent to-transparent p-2.5"
                  >
                    <span className="text-[11px] font-medium text-white">{frame.label}</span>
                  </div>
                )}
              </div>
            );
          })}
        </motion.div>

        <div className="mt-auto space-y-3">
          <p className="text-sm leading-relaxed text-ink-secondary">{project.description}</p>
          {safeLink(project.href) && (
            <a
              href={safeLink(project.href)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => play('click')}
              className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-1.5 text-sm font-semibold text-ink-primary transition-colors hover:text-skyaccent-soft"
            >
              <span>Xem kênh @777666zzzst</span>
              <ChevronRight className="h-4 w-4 text-skyaccent" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </LiquidCard>
  );
}

function ComingSoonBlueprintCard({
  project,
  mediaSrc,
  onSelect,
}: {
  project: EcosystemProject;
  mediaSrc: string | null;
  onSelect: (project: EcosystemProject) => void;
}) {
  const { play } = useSound();

  return (
    <LiquidCard
      onClick={() => {
        play('open');
        onSelect(project);
      }}
      ariaLabel={`Xem lộ trình dự án ${project.title}`}
      className="h-full p-5 sm:p-6"
    >
      <div className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                {project.badgeLabel}
              </span>
              {project.eta && (
                <span className="font-mono text-xs text-ink-muted">{project.eta}</span>
              )}
            </div>
            <h3 className="text-xl font-semibold tracking-tight text-ink-primary">
              {project.title}
            </h3>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-ink-secondary transition-colors group-hover:border-skyaccent-soft/40 group-hover:text-skyaccent">
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>

        {/* Frosted Blueprint Reveal — dùng opacity/scale thay vì CSS filter: blur để cuộn không giật trên máy yếu */}
        <div className="relative h-36 overflow-hidden rounded-xl border border-white/12 bg-surface-1">
          <div className="h-full w-full opacity-80 transition-[opacity,transform] duration-300 ease-optical group-hover:scale-[1.03] group-hover:opacity-100">
            <SmartImage
              src={mediaSrc}
              alt={project.title}
              sizes="(max-width: 1024px) 100vw, 48vw"
              fallback={<BlueprintGraphic variant={project.blueprintVariant} />}
            />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/85 via-[#09090b]/25 to-transparent" />
          <div className="pointer-events-none absolute bottom-3 right-3 translate-y-1 opacity-90 transition-all duration-300 ease-optical group-hover:translate-y-0 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1 rounded-full border border-skyaccent-soft/40 bg-[#09090b]/90 px-3 py-1 text-xs font-medium text-skyaccent-soft">
              Xem lộ trình
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-ink-secondary">{project.tagline}</p>
      </div>
    </LiquidCard>
  );
}

interface EcosystemSectionProps {
  projects: EcosystemProject[];
  media: ResolvedMediaMap;
  serviceStatus: ServiceStatusPayload | null;
  refreshingStatus: boolean;
  onRefreshStatus: () => void;
  onSelectProject: (project: EcosystemProject) => void;
  accountCount: number;
  resourceCount: number;
}

export function EcosystemSection({
  projects,
  media,
  serviceStatus,
  refreshingStatus,
  onRefreshStatus,
  onSelectProject,
  accountCount,
  resourceCount,
}: EcosystemSectionProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const { play } = useSound();

  const comingSoonCount = useMemo(
    () => projects.filter((p) => p.status === 'coming_soon').length,
    [projects]
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return projects;
    if (filter === 'live') {
      return projects.filter((p) => p.status === 'live' || p.status === 'active');
    }
    return projects.filter((p) => p.status === 'coming_soon');
  }, [projects, filter]);

  return (
    <section
      id="ecosystem"
      className="cv-section mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8 md:py-20"
    >
      <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div className="flex items-center gap-2.5">
          <h2
            className="font-semibold tracking-[-0.025em] text-ink-primary"
            style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)', lineHeight: 1.15 }}
          >
            Sản phẩm đã làm
          </h2>
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-full bg-[#F4C752]/80"
            title="Tết 2027"
          />
        </div>

        {/* Filter tabs */}
        <div
          role="group"
          aria-label="Lọc dự án"
          className="liquid-glass-subtle no-scrollbar inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (active) return;
                  setFilter(tab.id);
                  play('filter');
                }}
                className={cn(
                  'relative min-h-[44px] md:min-h-[40px] shrink-0 rounded-full px-4 text-xs font-medium transition-colors sm:text-[13px]',
                  active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="ecosystem-filter-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full border border-skyaccent-soft/30 bg-white/[0.1]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 12-column responsive Bento Grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {filtered.map((project) => {
            const spanClass =
              project.previewType === 'showcase'
                ? 'lg:col-span-7'
                : project.previewType === 'tiktok-stack'
                  ? 'lg:col-span-5'
                  : 'lg:col-span-6';

            return (
              <div key={project.id} className={spanClass}>
                {project.previewType === 'showcase' ? (
                  <ZzzStreamCard
                    project={project}
                    mediaList={media.previews[project.id] ?? []}
                    serviceStatus={serviceStatus}
                    refreshing={refreshingStatus}
                    onRefreshStatus={onRefreshStatus}
                  />
                ) : project.previewType === 'tiktok-stack' ? (
                  <TikTokFanCard
                    project={project}
                    mediaList={media.previews[project.id] ?? []}
                  />
                ) : (
                  <ComingSoonBlueprintCard
                    project={project}
                    mediaSrc={media.previews[project.id]?.[0] ?? null}
                    onSelect={onSelectProject}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {filter !== 'live' && comingSoonCount === 0 && (
        <div className={filtered.length > 0 ? 'mt-5' : undefined}>
          <div className="liquid-glass-subtle inline-flex min-h-[52px] items-center rounded-2xl border border-white/10 px-5 py-3 text-sm font-medium text-ink-secondary">
            Chờ ra mắt
          </div>
        </div>
      )}

      {/* Direct portals to dedicated pages */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Link
          href="/tai-khoan"
          onClick={() => play('navigate')}
          className="liquid-glass specular-rim group flex flex-col justify-between gap-5 rounded-[22px] p-6 transition-colors hover:border-skyaccent-soft/35"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 text-xs font-medium text-skyaccent-soft">
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                {accountCount} dịch vụ
              </span>
              <h3 className="text-xl font-semibold tracking-tight text-ink-primary">
                Các loại tài khoản
              </h3>
              <p className="text-sm leading-relaxed text-ink-secondary">
                AI, thiết kế, học tập và giải trí. Hỏi giá trực tiếp qua Telegram @zzzbyu.
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-ink-primary transition-colors group-hover:border-skyaccent-soft/45 group-hover:bg-skyaccent group-hover:text-[#09090b]">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              {PREVIEW_APP_LOGOS.map((app) => (
                <span
                  key={app.name}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06] p-1.5"
                >
                  <Image
                    src={app.src}
                    alt={app.name}
                    width={18}
                    height={18}
                    className="h-4 w-4 object-contain"
                  />
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-skyaccent-soft">
              Mở danh sách
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Link>

        <Link
          href="/tai-nguyen"
          onClick={() => play('navigate')}
          className="liquid-glass specular-rim group flex flex-col justify-between gap-5 rounded-[22px] p-6 transition-colors hover:border-skyaccent-soft/35"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 text-xs font-medium text-skyaccent-soft">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Miễn phí · {resourceCount} mục
              </span>
              <h3 className="text-xl font-semibold tracking-tight text-ink-primary">
                Skill AI &amp; Tài liệu học thuật
              </h3>
              <p className="text-sm leading-relaxed text-ink-secondary">
                Link hay, Skill AI, tài liệu PDF, Word, PPT, TXT và bộ cài APK, EXE.
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-ink-primary transition-colors group-hover:border-skyaccent-soft/45 group-hover:bg-skyaccent group-hover:text-[#09090b]">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap gap-1.5">
              {['LINK', 'SKILL', 'PDF', 'DOCX', 'PPTX', 'APK', 'EXE'].map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-md border border-white/15 bg-white/[0.05] px-2 py-0.5 font-mono text-xs text-ink-secondary"
                >
                  {fmt}
                </span>
              ))}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-skyaccent-soft">
              Xem kho
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
