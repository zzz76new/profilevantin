'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Sparkles, Search, X, ArrowUpRight, Copy, Check } from 'lucide-react';
import type { FreeResource } from '@/data/catalog';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { useSound } from '@/components/providers/SoundProvider';
import { cn } from '@/lib/utils';

type KindTab = 'all' | 'skill' | 'academic';

const KIND_TABS: { id: KindTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'skill', label: 'Skill AI' },
  { id: 'academic', label: 'Tài liệu' },
];

function normalizeSearch(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface ResourcesSectionProps {
  resources: FreeResource[];
  onSelectResource: (resource: FreeResource) => void;
}

export function ResourcesSection({ resources, onSelectResource }: ResourcesSectionProps) {
  const [kind, setKind] = useState<KindTab>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { play } = useSound();

  const filtered = useMemo(() => {
    const byKind = kind === 'all' ? resources : resources.filter((r) => r.kind === kind);
    const q = normalizeSearch(query);
    if (!q) return byKind;
    return byKind.filter((r) => {
      const text = normalizeSearch([r.title, r.summary, r.tag, r.format].join(' '));
      return text.includes(q);
    });
  }, [resources, kind, query]);

  const handleQuickCopy = async (e: React.MouseEvent, item: FreeResource) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(item.snippet);
      setCopiedId(item.id);
      play('success');
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
    } catch {
      play('error');
    }
  };

  return (
    <section
      id="resources"
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8 md:py-24"
    >
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="space-y-2.5">
          <h2
            className="font-semibold tracking-[-0.025em] text-ink-primary"
            style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', lineHeight: 1.15 }}
          >
            Skill AI &amp; Tài liệu miễn phí
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            Tổng hợp vài skill AI mình hay dùng và ghi chú môn học, chia sẻ miễn phí cho mọi người.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Lọc tài nguyên miễn phí"
            className="liquid-glass-subtle inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
          >
            {KIND_TABS.map((tab) => {
              const active = kind === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setKind(tab.id);
                    play('switch');
                  }}
                  className={cn(
                    'relative min-h-[40px] shrink-0 rounded-full px-4 text-xs font-medium transition-colors sm:text-[13px]',
                    active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="resources-filter-pill"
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

          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm skill, CMOS, Verilog..."
              aria-label="Tìm skill AI hoặc tài liệu"
              className="min-h-[44px] w-full rounded-full border border-white/10 bg-white/[0.03] pl-10 pr-9 text-base text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/55 focus:bg-white/[0.05] focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-white/10 hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="liquid-glass-subtle rounded-[22px] p-10 text-center">
          <p className="text-sm text-ink-secondary">
            Chưa thấy tài nguyên khớp với &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setKind('all');
              setQuery('');
              play('click');
            }}
            className="mt-4 inline-flex min-h-[42px] items-center rounded-full border border-white/15 px-4 text-xs font-medium text-ink-primary hover:border-skyaccent-soft/35"
          >
            Xem toàn bộ
          </button>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filtered.map((item) => {
              const Icon = item.kind === 'skill' ? Sparkles : BookOpen;
              const isCopied = copiedId === item.id;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <LiquidCard
                    onClick={() => {
                      play('open');
                      onSelectResource(item);
                    }}
                    ariaLabel={`Xem chi tiết ${item.title}`}
                    className="h-full p-5 sm:p-6"
                  >
                    <div className="flex h-full flex-col gap-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/25 bg-skyaccent/10 px-2.5 py-0.5 text-[11px] font-medium text-skyaccent-soft">
                            <Icon className="h-3 w-3" aria-hidden="true" />
                            Miễn phí
                          </span>
                          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-ink-secondary">
                            {item.tag}
                          </span>
                          <span className="font-mono text-[10px] text-ink-muted">
                            {item.format}
                          </span>
                        </div>

                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-ink-muted transition-colors group-hover:border-skyaccent-soft/30 group-hover:text-skyaccent">
                          <ArrowUpRight
                            className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-lg font-semibold tracking-tight text-ink-primary">
                          {item.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-ink-secondary">
                          {item.summary}
                        </p>
                      </div>

                      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
                        <span className="text-xs font-medium text-skyaccent-soft">
                          Xem nội dung chi tiết
                        </span>

                        <button
                          type="button"
                          onClick={(e) => void handleQuickCopy(e, item)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 text-xs text-ink-secondary transition-colors hover:border-skyaccent-soft/30 hover:text-ink-primary"
                          aria-label={`Sao chép nhanh ${item.title}`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Chép nhanh</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </LiquidCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}
