'use client';

import { motion, useScroll, useSpring } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function ReadingProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothScaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX: reduced ? scrollYProgress : smoothScaleX,
        transformOrigin: '0% 50%',
      }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[1.5px] will-change-transform bg-skyaccent/85"
    />
  );
}
