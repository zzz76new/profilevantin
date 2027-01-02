'use client';

import Link from 'next/link';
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
      <div className="flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-x-4 text-sm text-ink-secondary">
          <span className="w-full sm:w-auto">© 2027 {OWNER_PROFILE.fullName}</span>
          <span className="hidden text-white/20 sm:inline" aria-hidden="true">·</span>
          <Link href="/tai-khoan" className="inline-flex min-h-11 min-w-11 items-center text-[13px] text-ink-secondary transition-colors hover:text-ink-primary">
            Tài khoản
          </Link>
          <Link href="/tai-nguyen" className="inline-flex min-h-11 min-w-11 items-center text-[13px] text-ink-secondary transition-colors hover:text-ink-primary">
            Tài nguyên
          </Link>
          <Link href="/admin" className="inline-flex min-h-11 min-w-11 items-center text-[13px] text-ink-muted transition-colors hover:text-skyaccent-soft">
            Admin
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <a
            href={OWNER_PROFILE.links.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 min-w-11 items-center text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            Telegram
          </a>
          <a
            href={OWNER_PROFILE.links.zzzstream}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 min-w-11 items-center text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            ZzzStream
          </a>
          <a
            href={OWNER_PROFILE.links.tiktok}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 min-w-11 items-center text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            TikTok
          </a>
          <a
            href={OWNER_PROFILE.links.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 min-w-11 items-center text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            GitHub
          </a>
          <button
            type="button"
            onClick={() => {
              play('click');
              onBackToTop();
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/35 hover:text-ink-primary"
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
