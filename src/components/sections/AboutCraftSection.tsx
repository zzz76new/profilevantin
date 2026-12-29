'use client';

import { useEffect, useRef } from 'react';
import { OWNER_PROFILE, SKILL_MARQUEE_ITEMS } from '@/data/ecosystem';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { SmartImage } from '@/components/ui/SmartImage';

interface AboutCraftSectionProps {
  hardwareImageSrc: string | null;
}

export function AboutCraftSection({ hardwareImageSrc }: AboutCraftSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!sectionRef.current || reduced) return;
    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.craft-trace',
        { drawSVG: '0% 0%' },
        {
          drawSVG: '0% 100%',
          duration: 1.05,
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  const marqueeLoop = [...SKILL_MARQUEE_ITEMS, ...SKILL_MARQUEE_ITEMS];

  return (
    <section
      id="about"
      ref={sectionRef}
      className="cv-section mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 md:py-24"
    >
      <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2
          className="font-semibold tracking-[-0.025em] text-ink-primary"
          style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', lineHeight: 1.15 }}
        >
          Về mình
        </h2>

        <svg
          viewBox="0 0 220 32"
          className="hidden h-8 w-52 shrink-0 md:block"
          aria-hidden="true"
        >
          <path
            className="craft-trace"
            d="M4 16 H58 L72 6 H142 L156 16 H216"
            fill="none"
            stroke="rgba(186,230,253,0.4)"
            strokeWidth="1.2"
          />
          <circle cx="72" cy="6" r="2.2" fill="#7DD3FC" />
          <circle cx="156" cy="16" r="2.2" fill="#E2E8F0" />
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <LiquidCard interactiveTilt={false} className="p-6 sm:p-8 lg:col-span-7">
          <div className="flex h-full flex-col justify-between gap-6">
            <div className="space-y-4 text-[15px] leading-relaxed text-ink-secondary">
              <p>
                Mình đang theo học ngành <span className="text-ink-primary">{OWNER_PROFILE.major}</span>.
                Ngoài giờ trên lớp với mạch số, Verilog và điện tử cơ bản, mình thích dành thời gian
                tự xây những trang web gọn, dễ dùng cho bản thân và bạn bè.
              </p>
              <p>
                Trang này là nơi mình gom lại các sản phẩm đang chạy như <span className="text-ink-primary">ZzzStream</span>,
                kênh <span className="text-ink-primary">TikTok</span> cá nhân và mấy dự án nhỏ đang làm dần mỗi tuần.
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-3">
              <div>
                <dt className="text-[11px] text-ink-muted">Chuyên ngành</dt>
                <dd className="mt-1 text-sm font-medium text-ink-primary">Vi mạch &amp; Điện tử</dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-muted">Đang vận hành</dt>
                <dd className="mt-1 text-sm font-medium text-ink-primary">ZzzStream</dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-muted">Khu vực</dt>
                <dd className="mt-1 text-sm font-medium text-ink-primary">{OWNER_PROFILE.location}</dd>
              </div>
            </dl>
          </div>
        </LiquidCard>

        <LiquidCard interactiveTilt={false} className="overflow-hidden p-0 lg:col-span-5">
          <div className="relative h-64 w-full sm:h-72 lg:h-full lg:min-h-[260px]">
            <SmartImage
              src={hardwareImageSrc}
              alt="Ảnh cận cảnh vi mạch bán dẫn"
              sizes="(max-width: 1024px) 100vw, 42vw"
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#14171f] to-[#0a0b0e]">
                  <span className="font-mono text-xs text-ink-muted">Silicon · Hardware</span>
                </div>
              }
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/75 via-[#09090b]/15 to-transparent"
            />
          </div>
        </LiquidCard>
      </div>

      {/* Infinite marquee with feathered edges */}
      <div className="marquee-container marquee-fade mt-10 overflow-hidden py-2">
        <div className="marquee-track flex items-center gap-2.5">
          {marqueeLoop.map((skill, idx) => (
            <span
              key={`${skill}-${idx}`}
              className="liquid-glass-subtle inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-ink-secondary"
            >
              <span className="h-1 w-1 rounded-full bg-skyaccent/65" aria-hidden="true" />
              {skill}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
