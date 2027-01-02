'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { OWNER_PROFILE, SKILL_MARQUEE_ITEMS } from '@/data/ecosystem';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { LanyardIdCard } from '@/components/ui/LanyardIdCard';

export function AboutCraftSection() {
  const [paused, setPaused] = useState(false);
  const marqueeLoop = [...SKILL_MARQUEE_ITEMS, ...SKILL_MARQUEE_ITEMS];

  return (
    <section
      id="about"
      className="cv-section mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-10 sm:px-8 md:py-14"
    >
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <h2
          className="font-semibold tracking-[-0.025em] text-ink-primary"
          style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)', lineHeight: 1.15 }}
        >
          Về mình
        </h2>

        <svg
          viewBox="0 0 220 32"
          className="hidden h-8 w-52 shrink-0 md:block"
          aria-hidden="true"
        >
          <path
            d="M4 16 H58 L72 6 H142 L156 16 H216"
            fill="none"
            stroke="rgba(186,230,253,0.75)"
            strokeWidth="1.3"
          />
          <circle cx="72" cy="6" r="2.4" fill="#7DD3FC" />
          <circle cx="156" cy="16" r="2.4" fill="#E2E8F0" />
        </svg>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <LiquidCard interactiveTilt={false} className="p-6 sm:p-8 lg:col-span-6">
          <div className="flex h-full flex-col justify-center gap-8">
            <div className="space-y-4 text-base leading-relaxed lg:text-[18px] lg:leading-[1.7] text-ink-secondary">
              <p>
                Mình đang học về ngành điện tử, nhưng mình lại thích vọc vạch thêm từ các loại phần
                mềm cơ bản, các dòng code đến việc tự tay thiết kế các sản phẩm theo ý thích.
              </p>
              <p>
                Ở đây mình gom lại các sản phẩm mình đã làm, danh sách tài khoản và kho tài liệu
                miễn phí.
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-ink-muted">Đang vận hành</dt>
                <dd className="mt-1 text-base font-semibold text-ink-primary">
                  ZzzStream &amp; TikTok
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-ink-muted">Khu vực</dt>
                <dd className="mt-1 text-base font-semibold text-ink-primary">
                  {OWNER_PROFILE.location}
                </dd>
              </div>
            </dl>
          </div>
        </LiquidCard>

        {/* Interactive Fragma-inspired Lanyard ID Badge */}
        <div className="lg:col-span-6">
          <LanyardIdCard />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <div className="marquee-container marquee-fade min-w-0 flex-1 overflow-hidden py-2">
          <div
            className="marquee-track flex items-center gap-2.5"
            style={paused ? { animationPlayState: 'paused' } : undefined}
          >
            {marqueeLoop.map((skill, idx) => (
              <span
                key={`${skill}-${idx}`}
                aria-hidden={idx >= SKILL_MARQUEE_ITEMS.length}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-surface-2 px-4 py-2 text-sm font-medium text-ink-primary"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-skyaccent" aria-hidden="true" />
                {skill}
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-ink-secondary hover:text-ink-primary motion-reduce:hidden"
          aria-label={paused ? 'Tiếp tục chạy danh sách kỹ năng' : 'Tạm dừng danh sách kỹ năng'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
        </button>
      </div>
    </section>
  );
}
