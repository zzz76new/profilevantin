'use client';

import { useState } from 'react';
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
 * LiquidCard tối ưu 60–120fps trên mọi thiết bị:
 * - Loại bỏ 4 useSpring + 2 radial-gradient mask-composite + transformPerspective JS chạy liên tục khi cuộn.
 * - Dùng transition CSS compositor nhẹ nhàng (border-color + transform) mang lại phản hồi tức thì và cuộn siêu mượt kể cả trên máy yếu.
 */
export function LiquidCard({
  children,
  className,
  onClick,
  ariaLabel,
}: LiquidCardProps) {
  const { play } = useSound();
  const [pressed, setPressed] = useState(false);

  return (
    <div
      onMouseEnter={onClick ? () => play('hover') : undefined}
      onPointerDown={onClick ? () => setPressed(true) : undefined}
      onPointerUp={onClick ? () => setPressed(false) : undefined}
      onPointerLeave={onClick ? () => setPressed(false) : undefined}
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
        'liquid-glass specular-rim group relative overflow-hidden rounded-[22px] transition-[border-color,background-color,transform] duration-200 ease-optical hover:border-skyaccent-soft/28',
        onClick && 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]',
        pressed && 'border-skyaccent-soft/35',
        className
      )}
    >
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
