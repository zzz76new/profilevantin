'use client';

import { useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { useFinePointer } from '@/hooks/useFinePointer';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSound } from '@/components/providers/SoundProvider';
import { cn } from '@/lib/utils';

interface LiquidCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  interactiveTilt?: boolean;
  delay?: number;
}

/**
 * Interactive Liquid Glass Card:
 * - Desktop (`(hover: hover) and (pointer: fine)`): 3D micro-tilt tối đa 2.5deg,
 *   specular glare trắng-xanh da trời dịu (opacity ~0.09) bám chuột & hairline border sáng theo góc con trỏ.
 * - Mobile: tắt hoàn toàn tilt & mouse glare, dùng whileTap đàn hồi + lóe viền mảnh.
 */
export function LiquidCard({
  children,
  className,
  onClick,
  ariaLabel,
  interactiveTilt = true,
  delay = 0,
}: LiquidCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const isFine = useFinePointer();
  const reduced = useReducedMotion();
  const { play } = useSound();
  const [touchFlash, setTouchFlash] = useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacityRaw = useMotionValue(0);

  const springCfg = { stiffness: 260, damping: 24, mass: 0.45 };
  const rotateX = useSpring(rotateXRaw, springCfg);
  const rotateY = useSpring(rotateYRaw, springCfg);
  const glareOpacity = useSpring(glareOpacityRaw, { stiffness: 220, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(186, 230, 253, 0.11), rgba(255, 255, 255, 0.03) 42%, transparent 72%)`;
  const rimGlowBg = useMotionTemplate`radial-gradient(280px circle at ${glareX}% ${glareY}%, rgba(186, 230, 253, 0.34), rgba(255, 255, 255, 0.08) 45%, transparent 75%)`;

  const enableDesktopFx = interactiveTilt && isFine && !reduced;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableDesktopFx || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rotateXRaw.set((0.5 - py) * 5); // max ±2.5deg
    rotateYRaw.set((px - 0.5) * 5); // max ±2.5deg
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacityRaw.set(1);

    ref.current.style.setProperty('--px', `${(px - 0.5).toFixed(3)}`);
    ref.current.style.setProperty('--py', `${(py - 0.5).toFixed(3)}`);
  };

  const handleMouseEnter = () => {
    if (isFine) play('hover');
    if (enableDesktopFx) {
      glareOpacityRaw.set(1);
    }
  };

  const handleMouseLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    glareOpacityRaw.set(0);
    if (ref.current) {
      ref.current.style.setProperty('--px', '0');
      ref.current.style.setProperty('--py', '0');
    }
  };

  const handleTouchStart = () => {
    if (isFine) return;
    setTouchFlash(true);
    window.setTimeout(() => setTouchFlash(false), 260);
  };

  return (
    <motion.div
      ref={ref}
      layout
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      whileTap={!reduced ? { scale: 0.985 } : undefined}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={
        enableDesktopFx
          ? {
              rotateX,
              rotateY,
              transformPerspective: 1000,
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      className={cn(
        'liquid-glass specular-rim group relative overflow-hidden rounded-[22px] transition-colors duration-300',
        touchFlash && 'border-skyaccent-soft/30',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {/* Dynamic specular glare layer (desktop fine pointer only) */}
      {enableDesktopFx && (
        <>
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg, opacity: glareOpacity }}
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
          />
          <motion.div
            aria-hidden="true"
            style={{
              background: rimGlowBg,
              opacity: glareOpacity,
              padding: '1px',
              WebkitMask:
                'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
          />
        </>
      )}

      <div className="relative z-10 h-full w-full">{children}</div>
    </motion.div>
  );
}
