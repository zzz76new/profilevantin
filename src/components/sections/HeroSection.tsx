'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { OWNER_PROFILE } from '@/data/ecosystem';
import type { ServiceStatusPayload } from '@/lib/status-service';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useFinePointer } from '@/hooks/useFinePointer';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSound } from '@/components/providers/SoundProvider';
import { SmartImage } from '@/components/ui/SmartImage';
import { TetHeroDecor, TetChipCornerStickers } from '@/components/home/TetHeroDecor';
import { cn } from '@/lib/utils';

const SiliconMonolith3D = dynamic(
  () => import('@/components/three/SiliconMonolith3D').then((m) => m.SiliconMonolith3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[min(75vw,300px)] max-[359px]:h-[215px] w-full max-w-[460px] items-center justify-center sm:h-[380px] lg:h-[440px]">
        <div className="h-44 w-44 motion-safe:animate-pulse rounded-3xl border border-white/[0.1] bg-white/[0.04]" />
      </div>
    ),
  }
);

interface HeroSectionProps {
  introDone: boolean;
  avatarSrc: string | null;
  avatarAltSrc: string | null;
  serviceStatus: ServiceStatusPayload | null;
  onJumpToEcosystem: () => void;
}

export function HeroSection({
  introDone,
  avatarSrc,
  avatarAltSrc,
  serviceStatus,
  onJumpToEcosystem,
}: HeroSectionProps) {
  const primaryBtnRef = useRef<HTMLAnchorElement | null>(null);
  const [avatarHover, setAvatarHover] = useState(false);
  const isFine = useFinePointer();
  const reduced = useReducedMotion();
  const { play } = useSound();

  // Subtle magnetic pull on primary CTA (desktop fine pointer only)
  useEffect(() => {
    const btn = primaryBtnRef.current;
    if (!introDone || !btn || !isFine || reduced) return;

    ensureGsapRegistered();
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'appleOut' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'appleOut' });

    const onMove = (e: MouseEvent) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
      xTo(Math.max(-6, Math.min(6, dx)));
      yTo(Math.max(-4, Math.min(4, dy)));
    };
    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    btn.addEventListener('mousemove', onMove);
    btn.addEventListener('mouseleave', onLeave);
    return () => {
      xTo.tween.kill();
      yTo.tween.kill();
      gsap.set(btn, { clearProps: 'transform' });
      btn.removeEventListener('mousemove', onMove);
      btn.removeEventListener('mouseleave', onLeave);
    };
  }, [introDone, isFine, reduced]);

  const isOnline = serviceStatus?.status === 'online';
  const statusText =
    serviceStatus === null
      ? 'ZzzStream · Đang kiểm tra'
      : isOnline
        ? 'ZzzStream · Online'
        : 'ZzzStream · Tạm gián đoạn';

  return (
    <section
      id="hero"
      className="relative mx-auto flex w-full max-w-6xl items-center px-5 pb-10 pt-20 sm:px-8 md:pt-28 lg:min-h-[82svh] lg:pb-16 lg:pt-32"
    >
      <TetHeroDecor />
      <div className="relative z-10 grid w-full grid-cols-1 items-center gap-4 md:grid-cols-12 md:gap-5 lg:gap-8">
        {/* Left column: identity, chibi admin avatar morph, headline & CTAs */}
        <div className="order-1 flex flex-col items-start md:col-span-7">
          <div className="mb-1 flex w-full min-[360px]:mb-3 flex-wrap items-center gap-x-4 pr-8 sm:mb-5">
            <button
              type="button"
              onClick={() => {
                play('navigate');
                onJumpToEcosystem();
              }}
              onMouseEnter={() => play('hover')}
              className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg hover:text-skyaccent-soft text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  serviceStatus === null
                    ? 'bg-ink-muted'
                    : isOnline
                      ? 'live-dot-pulse bg-skyaccent'
                      : 'bg-amber-400'
                )}
                aria-hidden="true"
              />
              <span className="text-xs text-ink-secondary">{statusText}</span>
            </button>

            <span className="inline-flex min-h-7 items-center gap-2 text-xs font-medium text-ink-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F4C752]" aria-hidden="true" />
              <span className="text-[#F3CA7A]">Tết 2027</span>
              <span className="hidden text-white/30 sm:inline" aria-hidden="true">·</span>
              <span className="hidden text-ink-secondary sm:inline">Vạn sự như ý</span>
            </span>
          </div>

          {/* Admin Chibi Avatar Interactive Morph */}
          <div className="mb-3 flex items-center gap-4 min-[360px]:mb-5 sm:mb-7">
            <button
              type="button"
              onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse') return;
                setAvatarHover(true);
                play('hover');
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') setAvatarHover(false);
              }}
              onClick={() => {
                setAvatarHover((v) => !v);
                play('glass');
              }}
              aria-label="Đổi biểu cảm ảnh đại diện Tín Aka Dev"
              className="relative h-14 w-14 shrink-0 rounded-full focus-visible:outline-skyaccent sm:h-[72px] sm:w-[72px]"
            >
              {/* Slow rotating optical hairline ring */}
              <span
                aria-hidden="true"
                className="orbit-ring pointer-events-none absolute -inset-1.5 rounded-full border border-dashed border-skyaccent-soft/35"
              />
              <span className="relative block h-full w-full overflow-hidden rounded-full border-2 border-skyaccent-soft/45 bg-white shadow-glass">
                {/* Primary chibi face */}
                <span
                  className={cn(
                    'absolute inset-0 transition-[transform,opacity] duration-300 ease-optical',
                    avatarHover ? 'scale-[1.06] opacity-0' : 'scale-100 opacity-100'
                  )}
                >
                  <SmartImage
                    src={avatarSrc}
                    alt="Ảnh đại diện Admin Tín Aka Dev"
                    sizes="84px"
                    priority
                    fallback={
                      <div className="flex h-full w-full items-center justify-center bg-surface-2 text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
                        VT
                      </div>
                    }
                  />
                </span>
                {/* Alternate chibi face */}
                <span
                  className={cn(
                    'absolute inset-0 transition-[transform,opacity] duration-300 ease-optical',
                    avatarHover ? 'scale-100 opacity-100' : 'scale-[1.06] opacity-0'
                  )}
                >
                  <SmartImage
                    src={avatarAltSrc ?? avatarSrc}
                    alt="Biểu tượng ý tưởng Tín Aka Dev"
                    sizes="84px"
                    fallback={
                      <div className="flex h-full w-full flex-col items-center justify-center bg-surface-3 font-mono text-xs leading-tight text-skyaccent-soft">
                        <span>Si</span>
                        <span className="text-[11px] text-ink-secondary">01</span>
                      </div>
                    }
                  />
                </span>
              </span>
            </button>

            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
                  {OWNER_PROFILE.fullName}
                </p>
                <span className="border-l border-white/20 pl-2 text-xs font-medium text-ink-muted">
                  Admin
                </span>
              </div>
              <span className="block text-sm font-medium text-ink-secondary">
                {OWNER_PROFILE.roleHeadline}
              </span>
            </div>
          </div>

          {/* Primary Display Headline */}
          <h1 className="hero-title font-semibold text-ink-primary">
            Đam mê vọc vạch,<br />công nghệ số, AI
          </h1>

          <p className="mt-3 max-w-[45ch] min-[360px]:mt-4 text-pretty text-[15px] leading-relaxed text-ink-secondary sm:text-[17px]">
            Mình là Tín, sinh viên UD UTE. Ở đây mình chia sẻ những sản phẩm tự làm,
            tài liệu học tập và công cụ mình hay dùng.
          </p>

          {/* Primary CTAs */}
          <div className="mt-3 flex w-full flex-wrap items-center gap-3 min-[360px]:mt-5 sm:mt-7">
            <a
              ref={primaryBtnRef}
              href={OWNER_PROFILE.links.zzzstream}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => play('hover')}
              onClick={() => play('click')}
              className="group inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-skyaccent px-3 sm:flex-none sm:px-6 text-sm font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft active:scale-[0.98]"
            >
              <span>Vào ZzzStream</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>

            <a
              aria-label={`TikTok ${OWNER_PROFILE.links.tiktokHandle}`}
              href={OWNER_PROFILE.links.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => play('hover')}
              onClick={() => play('click')}
              className="liquid-glass specular-rim group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 sm:px-5 text-sm font-medium text-ink-primary transition-colors hover:bg-white/[0.09] active:scale-[0.98]"
            >
              <span>TikTok<span className="hidden lg:inline"> {OWNER_PROFILE.links.tiktokHandle}</span></span>
              <ArrowUpRight
                className="h-4 w-4 text-ink-secondary transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-skyaccent"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        {/* Right column on PC / directly below CTAs on Mobile: interactive 3D Silicon Monolith */}
        <div className="order-2 flex items-center justify-center md:col-span-5">
          <div className="relative flex w-full items-center justify-center">
            <TetChipCornerStickers />
            <SiliconMonolith3D />
          </div>
        </div>
      </div>
    </section>
  );
}
