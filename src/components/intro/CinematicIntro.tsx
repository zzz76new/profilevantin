'use client';

import Image from 'next/image';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Volume2, ArrowRight } from 'lucide-react';
import { useSound } from '@/components/providers/SoundProvider';
import { ModalLayer } from '@/components/ui/ModalLayer';

const INTRO_SESSION_KEY = 'vt-intro-seen';
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface CinematicIntroProps {
  replayTrigger: number;
  startVisible?: boolean;
  onClosingStart?: () => void;
  onComplete: () => void;
}

export function CinematicIntro({
  replayTrigger,
  startVisible = true,
  onClosingStart,
  onComplete,
}: CinematicIntroProps) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const { unlockAndEnable, play } = useSound();
  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    document.documentElement.classList.remove('vt-intro-pending');
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setVisible(false);
      setClosing(false);
      onClosingStart?.();
      onComplete();
      return;
    }

    onClosingStart?.();
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setClosing(false);
      onComplete();
    }, 320);
  }, [clearTimers, onClosingStart, onComplete]);

  useIsomorphicLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const automatic = replayTrigger === 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let skip = reduce || (automatic && (!startVisible || window.matchMedia('(max-width: 767px)').matches));
    if (automatic && !skip) {
      try {
        skip = window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
      } catch {
        // Keep the in-memory session preference if browser storage is unavailable.
      }
    }
    if (skip) {
      document.documentElement.classList.remove('vt-intro-pending');
      setVisible(false);
      onClosingStart?.();
      onComplete();
      return;
    }

    finishedRef.current = false;
    setClosing(false);
    setVisible(true);
  }, [replayTrigger, startVisible, onClosingStart, onComplete]);

  useEffect(() => {
    if (!visible) return;

    timerRef.current = window.setTimeout(() => {
      finishIntro();
    }, 720);

    return clearTimers;
  }, [visible, finishIntro, clearTimers]);

  if (!visible) return null;

  return (
    <ModalLayer
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      onCancel={(event) => {
        event.preventDefault();
        finishIntro();
      }}
      aria-label="Màn hình mở đầu Tín Aka Dev"
    >
      <div
        className={`intro-shutter intro-shutter-top ${closing ? 'is-closing' : ''}`}
        aria-hidden="true"
      />
      <div
        className={`intro-shutter intro-shutter-bottom ${closing ? 'is-closing' : ''}`}
        aria-hidden="true"
      />

      <div
        className={`intro-center relative z-10 flex flex-col items-center gap-5 px-6 text-center ${closing ? 'is-closing' : ''}`}
      >
        {/* Crosshair ring + avatar chibi của Tín Aka Dev ở chính giữa */}
        <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
          {/* Outer optical ring (CSS transform only, zero SVG DrawSVG JS overhead) */}
          <span
            aria-hidden="true"
            className="intro-ring-css pointer-events-none absolute inset-0 rounded-full border border-skyaccent-soft/40"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-skyaccent/25"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-skyaccent/25"
          />

          {/* Center rounded frame containing user's chibi avatar */}
          <div className="intro-avatar-frame relative h-28 w-28 overflow-hidden rounded-[24px] border-2 border-skyaccent-soft/55 bg-white shadow-[0_8px_28px_rgba(0,0,0,0.45)] sm:h-32 sm:w-32">
            <Image
              src="/avatar.jpg"
              alt="Ảnh đại diện Tín Aka Dev"
              fill
              sizes="128px"
              priority
              className="object-cover"
            />
          </div>
        </div>

        <p className="intro-fade-up text-base font-semibold tracking-tight text-ink-primary">
          Tín Aka Dev
        </p>

        <div className="intro-fade-up flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              void unlockAndEnable();
              finishIntro();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-[#151519] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40 active:scale-[0.98]"
          >
            <Volume2 className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
            Bật âm
          </button>
          <button
            type="button"
            onClick={() => {
              play('close');
              finishIntro();
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-[#111115] px-4 text-xs font-medium text-ink-secondary transition-colors hover:border-white/30 hover:text-ink-primary active:scale-[0.98]"
          >
            Bỏ qua
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </ModalLayer>
  );
}
