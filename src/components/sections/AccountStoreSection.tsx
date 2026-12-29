'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, Copy, Check, ArrowUpRight, CheckCircle2 } from 'lucide-react';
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
  { id: 'study', label: 'Học tập' },
  { id: 'media', label: 'Giải trí' },
];

interface AccountStoreSectionProps {
  offers: AccountOffer[];
}

export function AccountStoreSection({ offers }: AccountStoreSectionProps) {
  const [category, setCategory] = useState<StoreTab>('all');
  const [copiedHandle, setCopiedHandle] = useState(false);
  const { play } = useSound();

  const filtered = useMemo(() => {
    if (category === 'all') return offers;
    return offers.filter((item) => item.category === category || item.category === 'custom');
  }, [offers, category]);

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

  return (
    <section
      id="store"
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 md:py-24"
    >
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="space-y-2.5">
          <h2
            className="font-semibold tracking-[-0.025em] text-ink-primary"
            style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', lineHeight: 1.15 }}
          >
            Tài khoản &amp; Gói dịch vụ
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            Cung cấp vài gói tài khoản AI, học tập và giải trí ổn định. Giao dịch và bảo hành trực
            tiếp qua Telegram.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Lọc danh mục tài khoản"
          className="liquid-glass-subtle inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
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
                  'relative min-h-[40px] shrink-0 rounded-full px-4 text-xs font-medium transition-colors sm:text-[13px]',
                  active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="store-filter-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full border border-skyaccent-soft/20 bg-white/[0.08]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Telegram contact strip */}
      <div className="liquid-glass specular-rim mb-6 flex flex-col items-start justify-between gap-4 rounded-[20px] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-ink-primary">
            Liên hệ mua &amp; hỗ trợ trực tiếp trên Telegram{' '}
            <span className="font-mono text-skyaccent-soft">{TELEGRAM_STORE_CONTACT.handle}</span>
          </p>
          <p className="text-xs text-ink-secondary">{TELEGRAM_STORE_CONTACT.note}</p>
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
            <span>Mở Telegram</span>
          </a>

          <button
            type="button"
            onClick={handleCopyTelegram}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/30 sm:flex-initial"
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

      {/* Responsive offers grid */}
      <motion.div layout className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((offer) => (
            <motion.div
              key={offer.id}
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <LiquidCard className="h-full p-5 sm:p-6">
                <div className="flex h-full flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          offer.status === 'available' ? 'bg-skyaccent' : 'bg-white/45'
                        )}
                        aria-hidden="true"
                      />
                      {offer.statusLabel}
                    </span>
                    <span className="text-[11px] text-ink-muted">{offer.categoryLabel}</span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-semibold tracking-tight text-ink-primary">
                      {offer.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-secondary">{offer.summary}</p>
                  </div>

                  <ul className="space-y-1.5 text-xs text-ink-secondary">
                    {offer.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-skyaccent/80"
                          aria-hidden="true"
                        />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto space-y-3 border-t border-white/[0.06] pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">Mức giá</span>
                      <span className="font-medium text-ink-primary">{offer.priceNote}</span>
                    </div>

                    <a
                      href={buildTelegramOrderUrl(offer.telegramPrefill)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => play('click')}
                      className="group/btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-skyaccent-soft/25 bg-skyaccent/10 px-4 text-xs font-semibold text-skyaccent-soft transition-colors hover:bg-skyaccent hover:text-[#09090b]"
                    >
                      <span>Nhắn {TELEGRAM_STORE_CONTACT.handle}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-300 ease-optical group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              </LiquidCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
