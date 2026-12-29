'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { OWNER_PROFILE } from '@/data/ecosystem';
import type { ServiceStatusPayload } from '@/lib/status-service';
import { ensureGsapRegistered, gsap, SplitText } from '@/lib/gsap';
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
      <div className="flex h-[310px] w-full max-w-[460px] items-center justify-center sm:h-[380px] lg:h-[440px]">
        <div className="h-44 w-44 animate-pulse rounded-3xl border border-white/[0.1] bg-white/[0.04]" />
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
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const telemetryRef = useRef<HTMLSpanElement | null>(null);
  const primaryBtnRef = useRef<HTMLAnchorElement | null>(null);
  const [avatarHover, setAvatarHover] = useState(false);
  const hasAnimatedRef = useRef(false);
  const isFine = useFinePointer();
  const reduced = useReducedMotion();
  const { play } = useSound();

  // GSAP SplitText masked reveal + ScrambleText once when intro finishes
  useEffect(() => {
    if (!introDone || hasAnimatedRef.current || !sectionRef.current || !headingRef.current) return;
    hasAnimatedRef.current = true;
    if (reduced) return;

    ensureGsapRegistered();
    let splitInstance: SplitText | null = null;

    const ctx = gsap.context(() => {
      splitInstance = SplitText.create(headingRef.current!, {
        type: 'lines, words',
        mask: 'lines',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.words, {
            yPercent: 108,
            opacity: 0,
            duration: 0.72,
            stagger: 0.045,
            ease: 'appleOut',
          });
        },
      });

      gsap.from('.hero-stagger', {
        y: 16,
        opacity: 0,
        duration: 0.54,
        stagger: 0.048,
        ease: 'appleOut',
        delay: 0.06,
      });

      if (telemetryRef.current) {
        gsap.to(telemetryRef.current, {
          duration: 0.75,
          delay: 0.2,
          scrambleText: {
            text: OWNER_PROFILE.roleHeadline,
            chars: '01·',
            speed: 0.65,
          },
        });
      }
    }, sectionRef);

    return () => {
      splitInstance?.revert();
      ctx.revert();
    };
  }, [introDone, reduced]);

  // Subtle magnetic pull on primary CTA (desktop fine pointer only)
  useEffect(() => {
    const btn = primaryBtnRef.current;
    if (!btn || !isFine || reduced) return;

    ensureGsapRegistered();
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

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
      btn.removeEventListener('mousemove', onMove);
      btn.removeEventListener('mouseleave', onLeave);
    };
  }, [isFine, reduced]);

  const isOnline = serviceStatus?.status === 'online';
  const statusText =
    serviceStatus === null
      ? 'ZzzStream · Đang kiểm tra'
      : isOnline
        ? `ZzzStream · Online${serviceStatus.latencyMs ? ` · ${serviceStatus.latencyMs}ms` : ''}`
        : 'ZzzStream · Tạm gián đoạn';

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative mx-auto flex min-h-[86svh] w-full max-w-6xl items-center px-5 pb-14 pt-28 sm:px-8 md:min-h-[84svh] md:pb-16 md:pt-32"
    >
      <TetHeroDecor />
      <div className="relative z-10 grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Left column: identity, chibi admin avatar morph, headline & CTAs */}
        <div className="order-1 flex flex-col items-start lg:col-span-7">
          {/* Status pill + Minimal Lunar New Year 2027 greeting */}
          <div className="hero-stagger mb-7 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                play('navigate');
                onJumpToEcosystem();
              }}
              onMouseEnter={() => play('hover')}
              className="liquid-glass-subtle inline-flex min-h-[38px] items-center gap-2.5 rounded-full border border-white/15 px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40"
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
              <span className="font-mono text-xs tabular-nums">{statusText}</span>
            </button>

            <span className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#f3ca7a]/25 bg-[#f3ca7a]/[0.06] px-3.5 text-xs font-medium text-ink-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F4C752]" aria-hidden="true" />
              <span className="text-[#F3CA7A]">Tết 2027</span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="text-ink-primary/90">Vạn sự như ý</span>
            </span>
          </div>

          {/* Admin Chibi Avatar Interactive Morph */}
          <div className="hero-stagger mb-6 flex items-center gap-4">
            <button
              type="button"
              onMouseEnter={() => {
                setAvatarHover(true);
                play('hover');
              }}
              onMouseLeave={() => setAvatarHover(false)}
              onClick={() => {
                setAvatarHover((v) => !v);
                play('glass');
              }}
              aria-label="Đổi biểu cảm ảnh đại diện Tín Aka Dev"
              className="relative h-[74px] w-[74px] shrink-0 rounded-full focus-visible:outline-skyaccent sm:h-[84px] sm:w-[84px]"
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
                    'absolute inset-0 transition-all duration-500 ease-optical',
                    avatarHover ? 'scale-[1.06] opacity-0' : 'scale-100 opacity-100'
                  )}
                >
                  <SmartImage
                    src={avatarSrc}
                    alt="Ảnh đại diện Admin Tín Aka Dev"
                    sizes="84px"
                    priority
                    fallback={
                      <div className="flex h-full w-full items-center justify-center bg-surface-2 text-lg font-semibold tracking-tight text-ink-primary">
                        VT
                      </div>
                    }
                  />
                </span>
                {/* Alternate chibi face */}
                <span
                  className={cn(
                    'absolute inset-0 transition-all duration-500 ease-optical',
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
                <p className="text-lg font-semibold tracking-tight text-ink-primary">
                  {OWNER_PROFILE.fullName}
                </p>
                <span className="rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-2.5 py-0.5 text-xs font-medium text-skyaccent-soft">
                  Admin
                </span>
              </div>
              <span
                ref={telemetryRef}
                className="block text-sm font-medium text-ink-secondary"
              >
                {OWNER_PROFILE.roleHeadline}
              </span>
            </div>
          </div>

          {/* Primary Display Headline */}
          <h1
            ref={headingRef}
            className="max-w-2xl text-balance font-semibold tracking-[-0.03em] text-ink-primary"
            style={{ fontSize: 'clamp(2.25rem, 5.2vw, 4.1rem)', lineHeight: 1.08 }}
          >
            Học vi mạch, làm sản phẩm web.
          </h1>

          <p className="hero-stagger mt-4 max-w-[58ch] text-base leading-relaxed text-ink-secondary sm:text-[17px]">
            {OWNER_PROFILE.summary}
          </p>

          {/* Primary CTAs */}
          <div className="hero-stagger mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <a
              ref={primaryBtnRef}
              href={OWNER_PROFILE.links.zzzstream}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => play('hover')}
              onClick={() => play('click')}
              className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-skyaccent px-6 text-sm font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft active:scale-[0.98]"
            >
              <span>Vào ZzzStream</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>

            <a
              href={OWNER_PROFILE.links.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => play('hover')}
              onClick={() => play('click')}
              className="liquid-glass specular-rim group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-sm font-medium text-ink-primary transition-colors hover:bg-white/[0.09] active:scale-[0.98]"
            >
              <span>TikTok {OWNER_PROFILE.links.tiktokHandle}</span>
              <ArrowUpRight
                className="h-4 w-4 text-ink-secondary transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-skyaccent"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>

        {/* Right column on PC / directly below CTAs on Mobile: interactive 3D Silicon Monolith */}
        <div className="hero-stagger order-2 flex items-center justify-center lg:col-span-5">
          <div className="relative flex w-full items-center justify-center">
            <TetChipCornerStickers />
            <SiliconMonolith3D />
          </div>
        </div>
      </div>
    </section>
  );
}
