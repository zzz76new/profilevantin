'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ArrowLeft, BookOpen, Search, ShoppingBag } from 'lucide-react';
import { useNavigationChrome } from '@/components/providers/NavigationChromeProvider';
import { useSound } from '@/components/providers/SoundProvider';

/**
 * Void Wake 404 (lấy cảm hứng từ Fragma UI — Void Wake):
 * Các vòng sóng đồng tâm quang học phản ứng nhẹ theo vị trí con trỏ trên PC (chỉ dùng CSS transform, 0 WebGL nặng),
 * đồng bộ 100% bảng màu #09090B – #FAFAFA – #7DD3FC.
 */
export function VoidWakeNotFound() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const rings = useRef<HTMLDivElement>(null);
  const { openCommand } = useNavigationChrome();
  const { play } = useSound();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !hostRef.current || !rings.current) return;
    const rect = hostRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rings.current.style.setProperty('--wake-x', nx * 14 + 'px');
    rings.current.style.setProperty('--wake-y', ny * 14 + 'px');
  };

  const parallax = (depth: number) =>
    reduced ? 'none' :
      `translate3d(calc(var(--wake-x, 0px) * ${depth}), calc(var(--wake-y, 0px) * ${depth}), 0)`;

  return (
    <main
      ref={hostRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        rings.current?.style.removeProperty('--wake-x');
        rings.current?.style.removeProperty('--wake-y');
      }}
      className="relative flex min-h-[90svh] w-full items-center justify-center overflow-hidden px-5 pb-28 pt-28 sm:px-8 md:pb-16"
    >
      {/* Concentric Void Wake rings — pure CSS transform + opacity */}
      <div
        ref={rings}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        {[1, 2, 3, 4].map((ring) => {
          const size = 210 + ring * 115;
          const depth = ring * 0.28;
          return (
            <span
              key={ring}
              style={{
                width: size,
                height: size,
                transform: parallax(depth),
                animationDelay: `${ring * 0.45}s`,
              }}
              className="void-wake-pulse absolute rounded-full border border-skyaccent-soft/[0.14] transition-transform duration-300 ease-optical"
            />
          );
        })}
        <span
          style={{
            transform: parallax(0.6),
          }}
          className="h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.11)_0%,transparent_72%)] transition-transform duration-300 ease-optical"
        />
      </div>

      {/* Foreground content */}
      <div className="liquid-glass specular-rim relative z-10 w-full max-w-lg rounded-[26px] p-7 text-center sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-1 font-mono text-xs font-medium text-skyaccent-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-skyaccent" aria-hidden="true" />
          SIGNAL LOST · 404
        </span>

        <h1
          className="mt-5 font-mono font-semibold tracking-[-0.04em] text-ink-primary"
          style={{ fontSize: 'clamp(3.25rem, 11vw, 5.25rem)', lineHeight: 1 }}
        >
          404
        </h1>

        <p className="mt-3 text-lg font-semibold tracking-tight text-ink-primary">
          Không tìm thấy trang này
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-secondary">
          Đường dẫn bạn vừa mở không tồn tại hoặc đã được chuyển sang mục khác.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            onClick={() => play('navigate')}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-skyaccent px-6 text-sm font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft active:scale-[0.98]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Về trang chủ</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              play('glass');
              openCommand();
            }}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-5 text-sm font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40 hover:bg-white/[0.09] active:scale-[0.98]"
          >
            <Search className="h-4 w-4 text-skyaccent" aria-hidden="true" />
            <span>Tìm nhanh</span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-5">
          <Link
            href="/tai-khoan"
            onClick={() => play('navigate')}
            className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/35 hover:text-ink-primary"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
            <span>Các loại tài khoản</span>
          </Link>
          <Link
            href="/tai-nguyen"
            onClick={() => play('navigate')}
            className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/35 hover:text-ink-primary"
          >
            <BookOpen className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
            <span>Skill AI &amp; Tài liệu</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
