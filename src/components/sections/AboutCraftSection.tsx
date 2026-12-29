'use client';

import { useEffect, useRef } from 'react';
import { Cpu, Layers, ShieldCheck } from 'lucide-react';
import { SKILL_MARQUEE_ITEMS } from '@/data/ecosystem';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { LiquidCard } from '@/components/ui/LiquidCard';

const PILLARS = [
  {
    icon: Cpu,
    title: 'Tư duy từ phần cứng',
    description:
      'Học sâu về logic số, CMOS và điện tử giúp mình luôn để tâm đến hiệu năng, tài nguyên và độ tin cậy của từng dòng mã.',
  },
  {
    icon: Layers,
    title: 'Thiết kế tối giản có chủ đích',
    description:
      'Ưu tiên khoảng thở, tương phản rõ ràng và chuyển động tinh tế phục vụ trải nghiệm thay vì phô diễn hiệu ứng.',
  },
  {
    icon: ShieldCheck,
    title: 'Kiến trúc & Bảo mật sạch',
    description:
      'Phân tầng API rõ ràng, validate bằng Zod, chống SSRF/CSRF, giới hạn tốc độ và bảo vệ dữ liệu chuẩn OWASP.',
  },
];

export function AboutCraftSection() {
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
          duration: 1.15,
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
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 md:py-24"
    >
      <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="space-y-2.5">
          <h2
            className="font-semibold tracking-[-0.025em] text-ink-primary"
            style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', lineHeight: 1.15 }}
          >
            Giao điểm Phần cứng &amp; Phần mềm
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            Từ nguyên lý mạch bán dẫn đến hệ thống web hiện đại — mình chọn cách làm sản phẩm bền
            bỉ, gọn gàng và dễ mở rộng.
          </p>
        </div>

        {/* Minimalist animated circuit bus vector (GSAP DrawSVG + ScrollTrigger) */}
        <svg
          viewBox="0 0 260 44"
          className="hidden h-11 w-64 shrink-0 md:block"
          aria-hidden="true"
        >
          <path
            className="craft-trace"
            d="M4 22 H62 L78 10 H156 L172 22 H256"
            fill="none"
            stroke="rgba(186,230,253,0.42)"
            strokeWidth="1.2"
          />
          <path
            className="craft-trace"
            d="M4 34 H96 L112 22 H200 L216 34 H256"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
          <circle cx="78" cy="10" r="2.5" fill="#7DD3FC" />
          <circle cx="172" cy="22" r="2.5" fill="#E2E8F0" />
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PILLARS.map((pillar, idx) => {
          const Icon = pillar.icon;
          return (
            <LiquidCard key={pillar.title} delay={idx * 0.06} className="p-6">
              <div className="flex h-full flex-col gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-skyaccent-soft">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="space-y-2">
                  <h3 className="text-base font-semibold tracking-tight text-ink-primary">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {pillar.description}
                  </p>
                </div>
              </div>
            </LiquidCard>
          );
        })}
      </div>

      {/* Infinite marquee with feathered edges */}
      <div className="marquee-container marquee-fade mt-12 overflow-hidden py-3">
        <div className="marquee-track flex items-center gap-3">
          {marqueeLoop.map((skill, idx) => (
            <span
              key={`${skill}-${idx}`}
              className="liquid-glass-subtle inline-flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium text-ink-secondary"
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
