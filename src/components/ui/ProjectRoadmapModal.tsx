'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { X, CheckCircle2, Clock, CircleDashed, Calendar } from 'lucide-react';
import type { EcosystemProject } from '@/data/ecosystem';
import { BlueprintGraphic } from '@/components/ui/BlueprintGraphic';
import { useSound } from '@/components/providers/SoundProvider';
import { useSmoothScroll } from '@/components/providers/SmoothScrollProvider';
import { useFinePointer } from '@/hooks/useFinePointer';
import { cn } from '@/lib/utils';

interface ProjectRoadmapModalProps {
  project: EcosystemProject | null;
  onClose: () => void;
}

export function ProjectRoadmapModal({ project, onClose }: ProjectRoadmapModalProps) {
  const { play } = useSound();
  const { lockScroll, unlockScroll } = useSmoothScroll();
  const isFine = useFinePointer();
  const dragControls = useDragControls();

  useEffect(() => {
    if (!project) return;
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
  }, [project, onClose, play, lockScroll, unlockScroll]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      play('close');
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-[85] flex items-end justify-center md:items-center md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roadmap-modal-title"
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
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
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
            className="liquid-glass-dock specular-rim relative z-10 max-h-[88svh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-[26px] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:rounded-[24px] md:pb-6"
          >
            {/* Mobile bottom-sheet drag handle (only handle initiates drag so inner scrolling stays 100% native) */}
            <div
              onPointerDown={(e) => {
                if (!isFine) dragControls.start(e);
              }}
              className="flex cursor-grab touch-none justify-center py-3 active:cursor-grabbing md:hidden"
              aria-hidden="true"
            >
              <span className="h-1 w-10 rounded-full bg-white/25" />
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 pb-4 pt-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-skyaccent-soft/25 bg-skyaccent/10 px-2.5 py-0.5 text-[11px] font-medium text-skyaccent-soft">
                    {project.badgeLabel}
                  </span>
                  {project.eta && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {project.eta}
                    </span>
                  )}
                </div>
                <h3
                  id="roadmap-modal-title"
                  className="text-xl font-semibold tracking-tight text-ink-primary"
                >
                  {project.title}
                </h3>
                <p className="text-sm text-ink-secondary">{project.tagline}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  play('close');
                  onClose();
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-ink-secondary transition-colors hover:border-white/20 hover:text-ink-primary"
                aria-label="Đóng hộp thoại lộ trình"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-6 px-6 pt-5">
              <div className="h-36 overflow-hidden rounded-2xl border border-white/[0.07] bg-surface-1">
                <BlueprintGraphic variant={project.blueprintVariant} />
              </div>

              <p className="text-sm leading-relaxed text-ink-secondary">
                {project.description}
              </p>

              <div>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  Lộ trình triển khai
                </h4>
                <ol className="space-y-3">
                  {project.roadmap.map((step) => {
                    const Icon =
                      step.status === 'done'
                        ? CheckCircle2
                        : step.status === 'in_progress'
                          ? Clock
                          : CircleDashed;
                    return (
                      <li
                        key={step.phase}
                        className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5"
                      >
                        <Icon
                          className={cn(
                            'mt-0.5 h-4 w-4 shrink-0',
                            step.status === 'done'
                              ? 'text-emerald-400'
                              : step.status === 'in_progress'
                                ? 'text-skyaccent'
                                : 'text-ink-muted'
                          )}
                          aria-hidden="true"
                        />
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-ink-muted">
                              {step.phase}
                            </span>
                            <span className="text-sm font-medium text-ink-primary">
                              {step.title}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-ink-secondary">
                            {step.detail}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  Công nghệ dự kiến
                </h4>
                <div className="flex flex-wrap gap-2">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-ink-secondary"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
