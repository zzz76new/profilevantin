'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Copy, Check, ArrowUpRight, Search, X } from 'lucide-react';
import {
  TELEGRAM_STORE_CONTACT,
  buildTelegramOrderUrl,
  type AccountCategory,
  type AccountOffer,
} from '@/data/catalog';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { useSound } from '@/components/providers/SoundProvider';
import { cn } from '@/lib/utils';

type StoreTab = 'all' | Exclude<AccountCategory, 'custom'>;

const STORE_TABS: { id: StoreTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'ai', label: 'AI' },
  { id: 'design', label: 'Thiết kế' },
  { id: 'study', label: 'Học tập' },
  { id: 'media', label: 'Giải trí' },
];

function normalizeSearch(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface AccountStoreSectionProps {
  offers: AccountOffer[];
  isStandalonePage?: boolean;
}

export function AccountStoreSection({
  offers,
  isStandalonePage = false,
}: AccountStoreSectionProps) {
  const [category, setCategory] = useState<StoreTab>('all');
  const [query, setQuery] = useState('');
  const [copiedHandle, setCopiedHandle] = useState(false);
  const { play } = useSound();

  const filtered = useMemo(() => {
    const byCat =
      category === 'all'
        ? offers
        : offers.filter((item) => item.category === category || item.category === 'custom');
    const q = normalizeSearch(query);
    if (!q) return byCat;
    return byCat.filter((item) => {
      const hay = normalizeSearch(`${item.title} ${item.summary} ${item.categoryLabel}`);
      return hay.includes(q);
    });
  }, [offers, category, query]);

  const handleCopyTelegram = async () => {
    try {
      await navigator.clipboard.writeText(TELEGRAM_STORE_CONTACT.handle);
      setCopiedHandle(true);
      play('success');
      window.setTimeout(() => setCopiedHandle(false), 1800);
    } catch {
      play('error');
    }
  };

  const HeadingTag = isStandalonePage ? 'h1' : 'h2';

  return (
    <section
      id="store"
      className={cn(
        'mx-auto w-full max-w-6xl px-5 sm:px-8',
        isStandalonePage ? 'pb-16 pt-28 md:pb-20 md:pt-32' : 'cv-section scroll-mt-24 py-16 md:py-20'
      )}
    >
      {/* Header + Filter & Search */}
      <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <HeadingTag
            className="font-semibold tracking-[-0.025em] text-ink-primary"
            style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.75rem)', lineHeight: 1.12 }}
          >
            Các loại tài khoản
          </HeadingTag>
          <p className="text-sm text-ink-secondary sm:text-base">
            Báo giá &amp; hỗ trợ trực tiếp qua Telegram{' '}
            <a
              href={TELEGRAM_STORE_CONTACT.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono font-semibold text-skyaccent-soft underline-offset-4 hover:underline"
            >
              {TELEGRAM_STORE_CONTACT.handle}
            </a>
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Lọc danh mục tài khoản"
            className="liquid-glass-subtle no-scrollbar inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
          >
            {STORE_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setCategory(tab.id);
                    play('switch');
                  }}
                  className={cn(
                    'relative min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors sm:px-4 sm:text-[13px]',
                    active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="store-filter-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full border border-skyaccent-soft/30 bg-white/[0.1]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-52">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm ChatGPT, Canva..."
              aria-label="Tìm loại tài khoản"
              className="min-h-[44px] w-full rounded-full border border-white/15 bg-white/[0.04] pl-10 pr-9 text-base text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/65 focus:bg-white/[0.06] focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-secondary hover:bg-white/10 hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compact Telegram action bar */}
      <div className="liquid-glass specular-rim mb-7 flex flex-col items-start justify-between gap-4 rounded-[20px] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-skyaccent-soft/35 bg-skyaccent/15">
            <Image
              src="/logos/telegram.svg"
              alt="Telegram"
              width={22}
              height={22}
              className="h-5 w-5 object-contain"
            />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-primary">
              Telegram{' '}
              <span className="font-mono text-skyaccent-soft">{TELEGRAM_STORE_CONTACT.handle}</span>
            </p>
            <p className="text-xs text-ink-secondary">{TELEGRAM_STORE_CONTACT.note}</p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <a
            href={TELEGRAM_STORE_CONTACT.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => play('click')}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft sm:flex-initial"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nhắn Telegram</span>
          </a>

          <button
            type="button"
            onClick={handleCopyTelegram}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40 sm:flex-initial"
          >
            {copiedHandle ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Đã chép {TELEGRAM_STORE_CONTACT.handle}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-ink-secondary" aria-hidden="true" />
                <span>Chép {TELEGRAM_STORE_CONTACT.handle}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Responsive offers grid — Logo + Name + Purpose + Telegram inquiry (no public prices) */}
      {filtered.length === 0 ? (
        <div className="liquid-glass-subtle rounded-[22px] p-10 text-center">
          <p className="text-sm text-ink-secondary">
            Chưa thấy dịch vụ khớp với &ldquo;{query}&rdquo;. Bạn có thể nhắn trực tiếp{' '}
            <span className="font-mono text-skyaccent-soft">{TELEGRAM_STORE_CONTACT.handle}</span> để đặt theo yêu cầu.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setQuery('');
              play('click');
            }}
            className="mt-4 inline-flex min-h-[42px] items-center rounded-full border border-white/15 px-4 text-xs font-medium text-ink-primary hover:border-skyaccent-soft/40"
          >
            Xem toàn bộ
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((offer) => (
            <div key={offer.id}>
              <LiquidCard className="h-full p-5 sm:p-6">
                <div className="flex h-full flex-col gap-4">
                  {/* Top row: real app logo + status + category */}
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] p-2.5">
                      <Image
                        src={offer.logo}
                        alt={`Logo ${offer.title}`}
                        width={26}
                        height={26}
                        className="h-6 w-6 object-contain"
                      />
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-ink-primary">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            offer.status === 'available' ? 'bg-skyaccent' : 'bg-white/55'
                          )}
                          aria-hidden="true"
                        />
                        {offer.statusLabel}
                      </span>
                      <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 text-xs text-ink-secondary">
                        {offer.categoryLabel}
                      </span>
                    </div>
                  </div>

                  {/* Name & single clear purpose */}
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                      {offer.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink-secondary">{offer.summary}</p>
                  </div>

                  {/* CTA: Telegram only, no price exposed */}
                  <div className="mt-auto pt-2">
                    <a
                      href={buildTelegramOrderUrl(offer.telegramPrefill)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => play('click')}
                      className="group/btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-skyaccent-soft/35 bg-skyaccent/15 px-4 text-xs font-semibold text-skyaccent-soft transition-colors hover:bg-skyaccent hover:text-[#09090b]"
                    >
                      <span>Liên hệ giá · {TELEGRAM_STORE_CONTACT.handle}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-300 ease-optical group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              </LiquidCard>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
