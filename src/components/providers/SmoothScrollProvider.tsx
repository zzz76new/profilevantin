'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import Lenis from 'lenis';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/gsap';

interface SmoothScrollContextValue {
  scrollToElement: (target: HTMLElement | number, offset?: number) => void;
  lockScroll: () => void;
  unlockScroll: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToElement: () => {},
  lockScroll: () => {},
  unlockScroll: () => {},
});

/**
 * SmoothScrollProvider:
 * - PC (`(hover: hover) and (pointer: fine)` & !reduced-motion): bật Lenis lerp mượt kiểu Apple/Linear,
 *   đồng bộ hoàn hảo với GSAP ScrollTrigger và cung cấp `scrollToElement` qua chính Lenis (không xung đột).
 * - Mobile / Touch: tắt hoàn toàn Lenis để giữ cuộn native 120Hz siêu mượt của iOS/Android.
 */
export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const lockCountRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFine || prefersReduced) return;

    ensureGsapRegistered();

    const lenis = new Lenis({
      lerp: 0.14,
      wheelMultiplier: 0.92,
      smoothWheel: true,
      autoRaf: false,
    });

    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on('scroll', onLenisScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToElement = useCallback((target: HTMLElement | number, offset = 0) => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (lenisRef.current && !prefersReduced) {
      lenisRef.current.scrollTo(target, {
        offset,
        duration: 0.72,
        easing: (t) => 1 - Math.pow(1 - t, 4),
      });
      return;
    }

    const top =
      typeof target === 'number'
        ? target
        : Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);

    window.scrollTo({
      top,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, []);

  const lockScroll = useCallback(() => {
    lockCountRef.current += 1;
    if (lockCountRef.current === 1) {
      lenisRef.current?.stop();
      if (typeof document !== 'undefined') {
        document.documentElement.style.overflow = 'hidden';
      }
    }
  }, []);

  const unlockScroll = useCallback(() => {
    lockCountRef.current = Math.max(0, lockCountRef.current - 1);
    if (lockCountRef.current === 0) {
      lenisRef.current?.start();
      if (typeof document !== 'undefined') {
        document.documentElement.style.overflow = '';
      }
    }
  }, []);

  const value = useMemo(
    () => ({ scrollToElement, lockScroll, unlockScroll }),
    [scrollToElement, lockScroll, unlockScroll]
  );

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>;
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
