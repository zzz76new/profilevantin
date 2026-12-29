'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, ArrowRight } from 'lucide-react';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useSound } from '@/components/providers/SoundProvider';

const INTRO_SESSION_KEY = 'vt-intro-seen';

interface CinematicIntroProps {
  replayTrigger: number;
  onComplete: () => void;
}

export function CinematicIntro({ replayTrigger, onComplete }: CinematicIntroProps) {
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const topShutterRef = useRef<HTMLDivElement | null>(null);
  const bottomShutterRef = useRef<HTMLDivElement | null>(null);
  const centerRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const scrambleRef = useRef<HTMLSpanElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const finishedRef = useRef(false);
  const { unlockAndEnable, play } = useSound();

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }

    const tl = timelineRef.current;
    if (tl) {
      tl.kill();
      timelineRef.current = null;
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !overlayRef.current) {
      setVisible(false);
      onComplete();
      return;
    }

    const exitTl = gsap.timeline({
      onComplete: () => {
        setVisible(false);
        onComplete();
      },
    });

    exitTl
      .to(centerRef.current, {
        autoAlpha: 0,
        scale: 0.96,
        duration: 0.28,
        ease: 'power2.in',
      })
      .to(
        topShutterRef.current,
        {
          yPercent: -102,
          duration: 0.62,
          ease: 'expo.inOut',
        },
        '-=0.06'
      )
      .to(
        bottomShutterRef.current,
        {
          yPercent: 102,
          duration: 0.62,
          ease: 'expo.inOut',
        },
        '<'
      );
  }, [onComplete]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      onComplete();
      return;
    }

    if (replayTrigger === 0) {
      try {
        if (window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1') {
          onComplete();
          return;
        }
      } catch {
        // continue showing intro
      }
    }

    finishedRef.current = false;
    setVisible(true);
  }, [replayTrigger, onComplete]);

  useEffect(() => {
    if (!visible || !overlayRef.current) return;

    ensureGsapRegistered();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const ctx = gsap.context(() => {
      const progressState = { value: 0 };

      gsap.set(topShutterRef.current, { yPercent: 0 });
      gsap.set(bottomShutterRef.current, { yPercent: 0 });
      gsap.set(centerRef.current, { autoAlpha: 1, scale: 1 });

      const tl = gsap.timeline({
        onComplete: () => {
          finishIntro();
        },
      });

      tl.fromTo(
        '.intro-trace',
        { drawSVG: '0% 0%' },
        {
          drawSVG: '0% 100%',
          duration: 0.85,
          stagger: 0.06,
          ease: 'power3.out',
        },
        0
      )
        .fromTo(
          '.intro-ring',
          { drawSVG: '0% 0%', rotation: -24, transformOrigin: '50% 50%' },
          {
            drawSVG: '0% 100%',
            rotation: 0,
            duration: 1.05,
            ease: 'expo.out',
          },
          0.08
        )
        .fromTo(
          '.intro-monogram',
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.5, ease: 'appleOut' },
          0.32
        )
        .to(
          progressState,
          {
            value: 100,
            duration: 1.35,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (counterRef.current) {
                counterRef.current.textContent = String(Math.round(progressState.value)).padStart(2, '0');
              }
            },
          },
          0.1
        )
        .to(
          scrambleRef.current,
          {
            duration: 0.95,
            scrambleText: {
              text: 'ĐINH VĂN TÍN · ECOSYSTEM',
              chars: '01ABCDEF·',
              speed: 0.55,
            },
          },
          0.25
        )
        .to({}, { duration: 0.42 });

      timelineRef.current = tl;
    }, overlayRef);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      ctx.revert();
    };
  }, [visible, finishIntro]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Màn hình khởi động Đinh Văn Tín Ecosystem"
    >
      {/* Split obsidian glass shutters */}
      <div
        ref={topShutterRef}
        className="absolute inset-x-0 top-0 h-1/2 border-b border-white/[0.06] bg-[#09090b]"
      />
      <div
        ref={bottomShutterRef}
        className="absolute inset-x-0 bottom-0 h-1/2 border-t border-white/[0.06] bg-[#09090b]"
      />

      {/* Subtle architectural reticle center */}
      <div
        ref={centerRef}
        className="relative z-10 flex flex-col items-center gap-6 px-6 text-center"
      >
        <div className="relative h-44 w-44 sm:h-52 sm:w-52">
          <svg
            viewBox="0 0 220 220"
            className="h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="98"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
            <circle
              className="intro-ring"
              cx="110"
              cy="110"
              r="98"
              fill="none"
              stroke="rgba(186,230,253,0.45)"
              strokeWidth="1.2"
            />
            <rect
              className="intro-trace"
              x="56"
              y="56"
              width="108"
              height="108"
              rx="18"
              fill="rgba(255,255,255,0.025)"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="1"
            />
            <path
              className="intro-trace"
              d="M12 110 H56 M164 110 H208 M110 12 V56 M110 164 V208"
              fill="none"
              stroke="rgba(125,211,252,0.42)"
              strokeWidth="1"
            />
            <path
              className="intro-trace"
              d="M56 84 H34 L24 74 M164 136 H186 L196 146"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
            />
            <text
              className="intro-monogram"
              x="110"
              y="121"
              textAnchor="middle"
              fill="#FAFAFA"
              fontSize="40"
              fontWeight="600"
              letterSpacing="-1.5"
              fontFamily="var(--font-sans), system-ui, sans-serif"
            >
              VT
            </text>
          </svg>
        </div>

        <div className="space-y-2">
          <span
            ref={scrambleRef}
            className="block font-mono text-xs tracking-[0.22em] text-skyaccent-soft/90"
          >
            SILICON.CORE // INIT
          </span>
          <p className="font-mono text-[11px] tabular-nums tracking-[0.18em] text-ink-muted">
            CALIBRATING <span ref={counterRef}>00</span>%
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              void unlockAndEnable();
              finishIntro();
            }}
            className="liquid-glass inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs font-medium text-ink-primary transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <Volume2 className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
            Bật âm &amp; Khám phá
          </button>
          <button
            type="button"
            onClick={() => {
              play('close');
              finishIntro();
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 px-4 text-xs text-ink-secondary transition-colors hover:border-white/25 hover:text-ink-primary"
          >
            Bỏ qua
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
