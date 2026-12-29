'use client';

import { ArrowUp } from 'lucide-react';
import { OWNER_PROFILE } from '@/data/ecosystem';
import { useSound } from '@/components/providers/SoundProvider';

interface FooterProps {
  onBackToTop: () => void;
}

export function Footer({ onBackToTop }: FooterProps) {
  const { play } = useSound();

  return (
    <footer className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 sm:px-8 md:pb-12">
      <div className="flex flex-col items-start justify-between gap-5 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center">
        <p className="text-sm text-ink-secondary">
          © 2026 {OWNER_PROFILE.fullName}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href={OWNER_PROFILE.links.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Telegram
          </a>
          <a
            href={OWNER_PROFILE.links.zzzstream}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ink-secondary transition-colors hover:text-ink-primary"
          >
            ZzzStream
          </a>
          <a
            href={OWNER_PROFILE.links.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ink-secondary transition-colors hover:text-ink-primary"
          >
            TikTok
          </a>
          <a
            href={OWNER_PROFILE.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-ink-secondary transition-colors hover:text-ink-primary"
          >
            GitHub
          </a>
          <button
            type="button"
            onClick={() => {
              play('click');
              onBackToTop();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 text-xs text-ink-secondary transition-colors hover:border-skyaccent-soft/30 hover:text-ink-primary"
            aria-label="Cuộn về đầu trang"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Đầu trang</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
