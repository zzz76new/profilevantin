'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCw } from 'lucide-react';
import { OWNER_PROFILE } from '@/data/ecosystem';
import { useSound } from '@/components/providers/SoundProvider';
import { cn } from '@/lib/utils';

/**
 * Lanyard ID Card (lấy cảm hứng từ Fragma UI — Lanyard ID):
 * - Thẻ đeo kỹ sư tương tác kéo-thả có vật lý lò xo giảm chấn (damped spring).
 * - Chỉ chạy requestAnimationFrame KHI người dùng kéo/thả thẻ, tự dừng về 0 CPU khi thẻ đứng yên!
 * - Hỗ trợ lật mặt trước/sau mượt, touch-action thân thiện mobile, đồng bộ màu Đen – Trắng – Xanh da trời nhẹ.
 */
export function LanyardIdCard() {
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const strapPathRef = useRef<SVGPathElement | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [dragging, setDragging] = useState(false);
  const { play } = useSound();

  // Physics state kept strictly in refs (zero React re-renders during drag/spring!)
  const physicsRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    rafId: 0,
  });

  useEffect(() => {
    const p = physicsRef.current;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyTransform = () => {
      const wrap = cardWrapRef.current;
      if (wrap) {
        const rotateZ = Math.max(-14, Math.min(14, p.x * 0.22));
        const rotateX = Math.max(-8, Math.min(8, -p.y * 0.14));
        wrap.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotateZ(${rotateZ.toFixed(2)}deg) rotateX(${rotateX.toFixed(2)}deg)`;
      }
      const path = strapPathRef.current;
      if (path) {
        // Dynamic SVG lanyard strap anchored at top center (130, 0) -> clip point (130 + x, 58 + y)
        const endX = 130 + p.x;
        const endY = 58 + p.y;
        const ctrlX = 130 + p.x * 0.35;
        const ctrlY = 28 + p.y * 0.55;
        path.setAttribute('d', `M 130 0 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`);
      }
    };

    const tick = () => {
      p.rafId = 0;
      if (reduced.matches) {
        p.x = p.targetX;
        p.y = p.targetY;
        p.vx = p.vy = 0;
        applyTransform();
        return;
      }
      const stiffness = p.active ? 0.34 : 0.15;
      const damping = p.active ? 0.62 : 0.78;

      const ax = (p.targetX - p.x) * stiffness;
      const ay = (p.targetY - p.y) * stiffness;
      p.vx = (p.vx + ax) * damping;
      p.vy = (p.vy + ay) * damping;
      p.x += p.vx;
      p.y += p.vy;

      applyTransform();

      const stillMoving =
        Math.abs(p.targetX - p.x) > 0.15 ||
        Math.abs(p.targetY - p.y) > 0.15 ||
        Math.abs(p.vx) > 0.15 ||
        Math.abs(p.vy) > 0.15;

      if (stillMoving) {
        p.rafId = window.requestAnimationFrame(tick);
      } else {
        p.x = p.targetX;
        p.y = p.targetY;
        p.vx = 0;
        p.vy = 0;
        applyTransform();
      }
    };

    (physicsRef.current as typeof p & { startLoop?: () => void }).startLoop = () => {
      if (!p.rafId) {
        p.rafId = window.requestAnimationFrame(tick);
      }
    };

    applyTransform();

    return () => {
      window.cancelAnimationFrame(p.rafId);
      p.rafId = 0;
    };
  }, []);

  const wakePhysics = () => {
    const fn = (physicsRef.current as typeof physicsRef.current & { startLoop?: () => void })
      .startLoop;
    fn?.();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Không chiếm quyền bấm link/button bên trong thẻ
    if (!e.isPrimary || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('a, button')) return;
    const p = physicsRef.current;
    p.active = true;
    p.pointerId = e.pointerId;
    p.startX = e.clientX - p.x;
    p.startY = e.clientY - p.y;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    play('hover');
    wakePhysics();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.active || p.pointerId !== e.pointerId) return;
    const rawX = e.clientX - p.startX;
    const rawY = e.clientY - p.startY;
    // Clamp đàn hồi tự nhiên giống dây đeo thật (mở rộng nhẹ để kéo đã tay hơn)
    p.targetX = Math.max(-68, Math.min(68, rawX * 0.78));
    p.targetY = Math.max(-28, Math.min(54, rawY * 0.72));
    wakePhysics();
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.active || p.pointerId !== e.pointerId) return;
    p.active = false;
    p.pointerId = -1;
    p.targetX = 0;
    p.targetY = 0;
    setDragging(false);
    play('glass');
    wakePhysics();
  };

  return (
    <div className="liquid-glass specular-rim relative flex h-full min-h-[385px] flex-col items-center justify-between overflow-hidden rounded-[22px] px-4 pb-6 pt-0 sm:min-h-[410px]">
      {/* Subtle engineering grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(rgba(186, 230, 253, 0.22) 0.75px, transparent 0.75px)',
          backgroundSize: '18px 18px',
          maskImage: 'radial-gradient(ellipse at 50% 45%, black 35%, transparent 80%)',
        }}
      />

      {/* Top anchor + dynamic lanyard strap SVG */}
      <div className="relative flex w-full max-w-[320px] flex-col items-center">
        <div
          aria-hidden="true"
          className="z-10 h-3 w-16 rounded-b-lg border-x border-b border-white/20 bg-surface-3"
        />
        <svg
          viewBox="0 0 260 66"
          className="pointer-events-none -mt-1 h-[68px] w-[260px] overflow-visible"
          aria-hidden="true"
        >
          <path
            ref={strapPathRef}
            d="M 130 0 Q 130 28 130 58"
            fill="none"
            stroke="rgba(186, 230, 253, 0.45)"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M 130 0 V 14"
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="2"
          />
        </svg>

        {/* Draggable Lanyard Card — larger, bolder, still fits cleanly on 360px mobile */}
        <div
          ref={cardWrapRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={handlePointerEnd}
          style={{ transformOrigin: '50% -24px', perspective: '900px' }}
          className={cn(
            'relative -mt-3 w-full max-w-[292px] select-none touch-pan-y touch-pinch-zoom rounded-[22px] border border-white/15 bg-gradient-to-b from-[#1a1b22] via-[#121318] to-[#0c0d11] p-5 shadow-[0_16px_38px_rgba(0,0,0,0.58)] sm:max-w-[310px] sm:p-6',
            dragging ? 'cursor-grabbing border-skyaccent-soft/45' : 'cursor-grab hover:border-skyaccent-soft/35'
          )}
        >
          {/* Metal clasp & punch hole */}
          <div className="mb-4 flex flex-col items-center">
            <span
              aria-hidden="true"
              className="-mt-7 mb-2.5 h-5 w-8 rounded-md border border-skyaccent-soft/40 bg-[#1c202a]"
            />
            <span
              aria-hidden="true"
              className="h-2 w-11 rounded-full bg-black/75 ring-1 ring-white/15"
            />
          </div>

          {!flipped ? (
            /* Front of ID Badge */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium tracking-wider text-skyaccent-soft">
                  ID · VT-2027
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(true);
                    play('switch');
                  }}
                  aria-label="Lật mặt sau thẻ cá nhân"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 text-xs text-ink-secondary transition-colors hover:border-skyaccent-soft/40 hover:text-ink-primary"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lật</span>
                </button>
              </div>

              <div className="flex items-center gap-4">
                <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-skyaccent-soft/40 bg-white sm:h-[72px] sm:w-[72px]">
                  <Image
                    src="/avatar.jpg"
                    alt="Tín Aka Dev"
                    fill
                    sizes="72px"
                    className="object-cover"
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-ink-primary">
                    {OWNER_PROFILE.fullName}
                  </p>
                  <p className="truncate text-xs text-ink-secondary sm:text-sm">Vi mạch · Điện tử</p>
                  <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/30 bg-skyaccent/10 px-2.5 py-0.5 font-mono text-[11px] text-skyaccent-soft">
                    <span className="h-1.5 w-1.5 rounded-full bg-skyaccent" aria-hidden="true" />
                    Newbie
                  </span>
                </div>
              </div>

              {/* Minimal IC contact chip + barcode */}
              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <div
                  aria-hidden="true"
                  className="grid h-7 w-9 grid-cols-3 gap-0.5 rounded border border-skyaccent-soft/35 bg-skyaccent/10 p-1"
                >
                  <span className="rounded-[1px] bg-skyaccent-soft/60" />
                  <span className="rounded-[1px] bg-white/30" />
                  <span className="rounded-[1px] bg-skyaccent-soft/60" />
                  <span className="rounded-[1px] bg-white/30" />
                  <span className="rounded-[1px] bg-skyaccent-soft/80" />
                  <span className="rounded-[1px] bg-white/30" />
                </div>
                <span className="font-mono text-xs tracking-[0.2em] text-ink-muted">
                  ||| || ||| |
                </span>
              </div>
            </div>
          ) : (
            /* Back of ID Badge: Quick Verified Links */
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-skyaccent-soft">
                  Liên kết
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    play('switch');
                  }}
                  aria-label="Quay lại mặt trước thẻ"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 text-xs text-ink-secondary transition-colors hover:border-skyaccent-soft/40 hover:text-ink-primary"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Trước</span>
                </button>
              </div>

              <div className="space-y-2">
                {[
                  { label: 'ZzzStream', href: OWNER_PROFILE.links.zzzstream },
                  { label: `TikTok ${OWNER_PROFILE.links.tiktokHandle}`, href: OWNER_PROFILE.links.tiktok },
                  { label: `Telegram ${OWNER_PROFILE.links.telegramHandle}`, href: OWNER_PROFILE.links.telegram },
                ].map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => play('click')}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40 hover:text-skyaccent-soft sm:text-sm"
                  >
                    <span className="truncate">{link.label}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="relative z-10 mt-5 text-balance text-center text-[13px] text-ink-secondary">
        {flipped ? 'Chọn một liên kết hoặc lật lại thẻ' : 'Kéo ngang để thử thẻ · Lật để xem liên kết'}
      </p>
    </div>
  );
}
