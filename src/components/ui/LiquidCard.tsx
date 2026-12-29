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
 * Tách riêng đường render nhẹ cho Mobile / non-tilt (không khởi tạo MotionValue & Spring thừa),
 * giúp loại bỏ hoàn toàn overhead React/Framer Motion khi cuộn qua nhiều thẻ trên điện thoại.
 */
function DesktopTiltLiquidCard({
  children,
  className,
  onClick,
  ariaLabel,
}: Omit<LiquidCardProps, 'interactiveTilt' | 'delay'>) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { play } = useSound();

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacityRaw = useMotionValue(0);

  const springCfg = { stiffness: 280, damping: 26, mass: 0.4 };
  const rotateX = useSpring(rotateXRaw, springCfg);
  const rotateY = useSpring(rotateYRaw, springCfg);
  const glareOpacity = useSpring(glareOpacityRaw, { stiffness: 240, damping: 28 });

  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, rgba(186, 230, 253, 0.10), rgba(255, 255, 255, 0.025) 42%, transparent 72%)`;
  const rimGlowBg = useMotionTemplate`radial-gradient(260px circle at ${glareX}% ${glareY}%, rgba(186, 230, 253, 0.30), rgba(255, 255, 255, 0.06) 45%, transparent 75%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rotateXRaw.set((0.5 - py) * 4.4); // max ±2.2deg
    rotateYRaw.set((px - 0.5) * 4.4); // max ±2.2deg
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacityRaw.set(1);
  };

  const handleMouseEnter = () => {
    play('hover');
    glareOpacityRaw.set(1);
  };

  const handleMouseLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    glareOpacityRaw.set(0);
  };

  return (
    <motion.div
      ref={ref}
      whileTap={{ scale: 0.99 }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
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
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1000,
      }}
      className={cn(
        'liquid-glass specular-rim group relative overflow-hidden rounded-[22px] transition-colors duration-200',
        onClick && 'cursor-pointer',
        className
      )}
    >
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
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
      />
      <div className="relative z-10 h-full w-full">{children}</div>
    </motion.div>
  );
}

export function LiquidCard({
  children,
  className,
  onClick,
  ariaLabel,
  interactiveTilt = true,
}: LiquidCardProps) {
  const isFine = useFinePointer();
  const reduced = useReducedMotion();
  const [touchFlash, setTouchFlash] = useState(false);

  if (interactiveTilt && isFine && !reduced) {
    return (
      <DesktopTiltLiquidCard className={className} onClick={onClick} ariaLabel={ariaLabel}>
        {children}
      </DesktopTiltLiquidCard>
    );
  }

  return (
    <div
      onTouchStart={
        onClick
          ? () => {
              setTouchFlash(true);
              window.setTimeout(() => setTouchFlash(false), 220);
            }
          : undefined
      }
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
      className={cn(
        'liquid-glass specular-rim group relative overflow-hidden rounded-[22px] transition-transform duration-150 ease-optical',
        onClick && 'cursor-pointer active:scale-[0.985]',
        touchFlash && 'border-skyaccent-soft/30',
        className
      )}
    >
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
