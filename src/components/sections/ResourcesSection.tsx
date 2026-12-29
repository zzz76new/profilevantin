'use client';

import { safeLink } from '@/lib/urls';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Sparkles,
  Link2,
  FileText,
  Presentation,
  FileCode2,
  Smartphone,
  Monitor,
  FolderArchive,
  Search,
  X,
  ArrowUpRight,
  Copy,
  Check,
  Download,
  ExternalLink,
} from 'lucide-react';
import {
  RESOURCE_FORMATS,
  RESOURCE_FORMAT_META,
  TELEGRAM_STORE_CONTACT,
  type FreeResource,
  type ResourceFormat,
  type ResourceKind,
} from '@/data/catalog';
import { LiquidCard } from '@/components/ui/LiquidCard';
import { useSound } from '@/components/providers/SoundProvider';
import { cn, normalizeSearch } from '@/lib/utils';

type KindTab = 'all' | ResourceKind;
type FormatTab = 'all' | ResourceFormat;

const KIND_TABS: { id: KindTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'skill', label: 'Skill AI' },
  { id: 'academic', label: 'Tài liệu' },
  { id: 'link', label: 'Link & Công cụ' },
];

function getFormatIcon(format: ResourceFormat) {
  switch (format) {
    case 'LINK':
      return Link2;
    case 'SKILL':
      return Sparkles;
    case 'PDF':
    case 'DOCX':
      return FileText;
    case 'PPTX':
      return Presentation;
    case 'TXT':
      return FileCode2;
    case 'APK':
      return Smartphone;
    case 'EXE':
      return Monitor;
    case 'ZIP':
      return FolderArchive;
    default:
      return BookOpen;
  }
}

interface ResourcesSectionProps {
  resources: FreeResource[];
  onSelectResource: (resource: FreeResource) => void;
  isStandalonePage?: boolean;
}

export function ResourcesSection({
  resources,
  onSelectResource,
  isStandalonePage = false,
}: ResourcesSectionProps) {
  const [kind, setKind] = useState<KindTab>('all');
  const [format, setFormat] = useState<FormatTab>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { play } = useSound();

  const matches = useMemo(() => {
    const q = normalizeSearch(query);
    return resources.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      return !q || normalizeSearch([item.title, item.summary, item.tag, item.format].join(' ')).includes(q);
    });
  }, [resources, kind, query]);

  const formatCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of matches) {
      counts[item.format] = (counts[item.format] ?? 0) + 1;
    }
    return counts;
  }, [matches]);

  const filtered = format === 'all' ? matches : matches.filter((item) => item.format === format);

  const handleQuickCopy = async (e: React.MouseEvent, item: FreeResource) => {
    e.stopPropagation();
    const content = item.snippet || safeLink(item.externalUrl) || safeLink(item.downloadUrl) || item.title;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(item.id);
      play('success');
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
    } catch {
      play('error');
    }
  };

  const HeadingTag = isStandalonePage ? 'h1' : 'h2';

  return (
    <section
      id="resources"
      className={cn(
        'mx-auto w-full max-w-6xl px-5 sm:px-8',
        isStandalonePage ? 'pb-16 pt-28 md:pb-20 md:pt-32' : 'cv-section scroll-mt-24 py-16 md:py-20'
      )}
    >
      {/* Header + Kind tabs + Search */}
      <div className="mb-6 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div className="space-y-2">
          <HeadingTag
            className="font-semibold tracking-[-0.025em] text-ink-primary"
            style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.75rem)', lineHeight: 1.12 }}
          >
            Skill AI &amp; <span className="whitespace-nowrap">Tài liệu miễn phí</span>
          </HeadingTag>
          <p className="text-sm text-ink-secondary sm:text-base">
            Tìm theo tên hoặc lọc theo định dạng để xem và tải file.
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center xl:shrink-0">
          <div
            role="group"
            aria-label="Lọc theo nhóm tài nguyên"
            className="liquid-glass-subtle no-scrollbar inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
          >
            {KIND_TABS.map((tab) => {
              const active = kind === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setKind(tab.id);
                    play('switch');
                  }}
                  className={cn(
                    'relative min-h-[44px] md:min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors sm:px-4 sm:text-[13px]',
                    active ? 'text-ink-primary' : 'text-ink-secondary hover:text-ink-primary'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="resources-kind-pill"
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

          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tài liệu…"
              aria-label="Tìm skill AI hoặc tài liệu"
              className="min-h-[44px] w-full rounded-full border border-white/15 bg-white/[0.04] pl-10 pr-12 text-base text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/65 focus:bg-white/[0.06] focus:outline-none sm:text-sm"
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

      {/* Format Filter Ribbon (all popular formats) */}
      <div
        role="group"
        aria-label="Lọc theo định dạng tệp"
        className="no-scrollbar mb-7 flex items-center gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          aria-pressed={format === 'all'}
          onClick={() => {
            setFormat('all');
            play('filter');
          }}
          className={cn(
            'inline-flex min-h-[44px] md:min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
            format === 'all'
              ? 'border-skyaccent-soft/45 bg-skyaccent/15 text-skyaccent-soft'
              : 'border-white/15 bg-white/[0.04] text-ink-secondary hover:border-white/25 hover:text-ink-primary'
          )}
        >
          <span>Mọi định dạng</span>
          <span className="font-mono text-[11px] opacity-80">{matches.length}</span>
        </button>

        {RESOURCE_FORMATS.map((fmt) => {
          const active = format === fmt;
          const count = formatCounts[fmt] ?? 0;
          const meta = RESOURCE_FORMAT_META[fmt];
          return (
            <button
              key={fmt}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFormat(fmt);
                play('filter');
              }}
              className={cn(
                'inline-flex min-h-[44px] md:min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono text-xs font-medium transition-colors',
                active
                  ? 'border-skyaccent-soft/45 bg-skyaccent/15 text-skyaccent-soft'
                  : 'border-white/15 bg-white/[0.04] text-ink-secondary hover:border-white/25 hover:text-ink-primary'
              )}
            >
              <span>{meta.shortLabel}</span>
              <span className="text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Resource cards */}
      <p className="sr-only" role="status">{filtered.length} kết quả</p>
      {filtered.length === 0 ? (
        <div className="liquid-glass-subtle rounded-[22px] p-10 text-center">
          <p className="text-sm text-ink-secondary">
            Chưa có tài liệu nào ở bộ lọc hiện tại
            {format !== 'all' ? ` (định dạng ${RESOURCE_FORMAT_META[format].label})` : ''}.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setKind('all');
                setFormat('all');
                setQuery('');
                play('click');
              }}
              className="inline-flex min-h-[44px] md:min-h-[42px] items-center rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary hover:border-skyaccent-soft/40"
            >
              Xem tất cả
            </button>
            <a
              href={TELEGRAM_STORE_CONTACT.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] md:min-h-[42px] items-center rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-4 text-xs font-semibold text-skyaccent-soft hover:bg-skyaccent hover:text-[#09090b]"
            >
              Gửi yêu cầu tài liệu qua {TELEGRAM_STORE_CONTACT.handle}
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((item) => {
            const FormatIcon = getFormatIcon(item.format);
            const meta = RESOURCE_FORMAT_META[item.format];
            const download = safeLink(item.downloadUrl);
            const external = safeLink(item.externalUrl);
            const isCopied = copiedId === item.id;

            return (
              <div key={item.id}>
                <LiquidCard
                  className="h-full p-5 sm:p-6"
                >
                  <div className="flex h-full flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 font-mono text-xs font-semibold text-skyaccent-soft">
                          <FormatIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          {meta.shortLabel}
                        </span>
                        <span className="text-xs font-medium text-ink-secondary">
                          {item.tag}
                        </span>
                        {item.fileSize && (
                          <span className="font-mono text-xs text-ink-muted">{item.fileSize}</span>
                        )}
                      </div>

                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-ink-secondary transition-colors group-hover:border-skyaccent-soft/40 group-hover:text-skyaccent">
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-300 ease-optical group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="text-xl font-semibold tracking-[-0.025em] text-ink-primary">
                        {item.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-ink-secondary">{item.summary}</p>
                    </div>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                      <button
                        type="button"
                        className="resource-open text-sm font-semibold text-skyaccent-soft"
                        onClick={() => {
                          play('open');
                          onSelectResource(item);
                        }}
                        aria-label={`Xem chi tiết ${item.title}`}
                      >
                        Xem chi tiết
                      </button>

                      <div className="relative z-10 flex items-center gap-2">
                        {download ? (
                          <a
                            href={download}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.stopPropagation();
                              play('click');
                            }}
                            className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3.5 text-xs font-semibold text-skyaccent-soft transition-colors hover:bg-skyaccent hover:text-[#09090b]"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tải về</span>
                          </a>
                        ) : external && !item.snippet ? (
                          <a
                            href={external}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.stopPropagation();
                              play('click');
                            }}
                            className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3.5 text-xs font-semibold text-skyaccent-soft transition-colors hover:bg-skyaccent hover:text-[#09090b]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mở link</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => void handleQuickCopy(e, item)}
                            className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40"
                            aria-label={`Sao chép nhanh ${item.title}`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                                <span>Đã chép</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
                                <span>Chép nhanh</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </LiquidCard>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
