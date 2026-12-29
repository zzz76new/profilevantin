'use client';

import { MotionConfig } from 'framer-motion';
import { createContext, useCallback, useContext, useMemo, useRef } from 'react';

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
 * SmoothScrollProvider tối ưu hiệu năng cao:
 * Dùng cuộn native compositor của trình duyệt trên cả PC và Mobile (không hijack wheel bằng Lenis JS loop),
 * loại bỏ hoàn toàn độ lì, tụt FPS và tiêu thụ CPU nền khi đứng yên — cực mượt trên cả máy yếu lẫn điện thoại.
 */
export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const lockCountRef = useRef(0);

  const scrollToElement = useCallback((target: HTMLElement | number, offset = 0) => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    if (lockCountRef.current === 1 && typeof document !== 'undefined') {
      document.documentElement.style.overflow = 'hidden';
    }
  }, []);

  const unlockScroll = useCallback(() => {
    lockCountRef.current = Math.max(0, lockCountRef.current - 1);
    if (lockCountRef.current === 0 && typeof document !== 'undefined') {
      document.documentElement.style.overflow = '';
    }
  }, []);

  const value = useMemo(
    () => ({ scrollToElement, lockScroll, unlockScroll }),
    [scrollToElement, lockScroll, unlockScroll]
  );

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>
    </MotionConfig>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
