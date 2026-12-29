'use client';

import { useEffect, useRef } from 'react';

/**
 * ReadingProgress siêu nhẹ:
 * Cập nhật trực tiếp transform: scaleX() trên GPU qua passive scroll + rAF throttle,
 * KHÔNG tạo vòng useScroll/useSpring của Framer Motion chạy nền khi cuộn.
 */
export function ReadingProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      style={{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[1.5px] bg-skyaccent/85"
    />
  );
}
