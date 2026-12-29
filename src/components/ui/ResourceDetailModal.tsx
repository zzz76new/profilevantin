'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import {
  X,
  Copy,
  Check,
  ExternalLink,
  Download,
  Send,
  Sparkles,
  BookOpen,
  Link2,
} from 'lucide-react';
import {
  RESOURCE_FORMAT_META,
  buildTelegramOrderUrl,
  type FreeResource,
} from '@/data/catalog';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { useFinePointer } from '@/hooks/useFinePointer';

interface ResourceDetailModalProps {
  resource: FreeResource | null;
  onClose: () => void;
}

export function ResourceDetailModal({ resource, onClose }: ResourceDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const { play } = useSound();
  const { lockScroll, unlockScroll } = useSmoothScroll();
  const isFine = useFinePointer();
  const dragControls = useDragControls();

  useEffect(() => {
    setCopied(false);
    if (!resource) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        play('close');
        onClose();
      }
    };
    lockScroll();
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [resource, onClose, play, lockScroll, unlockScroll]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      play('close');
      onClose();
    }
  };

  const handleCopySnippet = async () => {
    if (!resource?.snippet) return;
    try {
      await navigator.clipboard.writeText(resource.snippet);
      setCopied(true);
      play('success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      play('error');
    }
  };

  const handleDownloadSnippetFile = () => {
    if (!resource?.snippet) return;
    const ext = resource.format === 'SKILL' ? 'md' : 'txt';
    const blob = new Blob([resource.snippet], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${resource.slug}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    play('success');
  };

  const formatMeta = resource ? RESOURCE_FORMAT_META[resource.format] : null;

  return (
    <AnimatePresence>
      {resource && (
        <div
          className="fixed inset-0 z-[85] flex items-end justify-center md:items-center md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resource-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              play('close');
              onClose();
            }}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            drag={isFine ? false : 'y'}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.35 }}
            onDragEnd={handleDragEnd}
            data-lenis-prevent
            className="liquid-glass-dock specular-rim relative z-10 max-h-[88svh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-[26px] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:rounded-[24px] md:pb-6"
          >
            <div
              onPointerDown={(e) => {
                if (!isFine) dragControls.start(e);
              }}
              className="flex cursor-grab touch-none justify-center py-3 active:cursor-grabbing md:hidden"
              aria-hidden="true"
            >
              <span className="h-1 w-10 rounded-full bg-white/30" />
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 pb-4 pt-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 text-xs font-semibold text-skyaccent-soft">
                    {resource.kind === 'skill' ? (
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : resource.kind === 'link' ? (
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {formatMeta?.shortLabel ?? resource.format} · Miễn phí
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-ink-secondary">
                    {resource.tag}
                  </span>
                  {resource.fileSize && (
                    <span className="font-mono text-xs text-ink-muted">{resource.fileSize}</span>
                  )}
                </div>
                <h3
                  id="resource-modal-title"
                  className="text-xl font-semibold tracking-tight text-ink-primary"
                >
                  {resource.title}
                </h3>
                <p className="text-sm leading-relaxed text-ink-secondary">{resource.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  play('close');
                  onClose();
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-ink-secondary transition-colors hover:border-white/25 hover:text-ink-primary"
                aria-label="Đóng cửa sổ tài nguyên"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 px-6 pt-5">
              {resource.highlights.length > 0 && (
                <ul className="space-y-2">
                  {resource.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-secondary"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-skyaccent"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {resource.snippet && (
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0c0d10]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                    <span className="truncate text-xs font-medium text-ink-secondary">
                      {resource.snippetTitle || 'Nội dung nhanh'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadSnippetFile}
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-skyaccent-soft/35 hover:text-ink-primary"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tải .{resource.format === 'SKILL' ? 'md' : 'txt'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopySnippet}
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40 hover:bg-white/[0.1]"
                      >
                        {copied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            <span>Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink-primary/95">
                    <code>{resource.snippet}</code>
                  </pre>
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  {resource.downloadUrl && (
                    <a
                      href={resource.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => play('click')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tải tệp ({formatMeta?.ext ?? resource.format})</span>
                    </a>
                  )}

                  {resource.externalUrl && (
                    <a
                      href={resource.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => play('click')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft"
                    >
                      <span>Mở liên kết</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}

                  {!resource.downloadUrl && !resource.externalUrl && (
                    <span className="text-xs text-ink-secondary">
                      Cập nhật {resource.updatedAt} · Miễn phí
                    </span>
                  )}
                </div>

                <a
                  href={buildTelegramOrderUrl(
                    `Chào Tín, mình muốn xin thêm file đầy đủ về "${resource.title}".`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => play('click')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40 hover:bg-white/[0.09]"
                >
                  <Send className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
                  <span>Xin file qua @zzzbyu</span>
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
