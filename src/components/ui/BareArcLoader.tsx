import { cn } from '@/lib/utils';

interface BareArcLoaderProps {
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Bare Arc Loader (lấy cảm hứng từ Fragma UI — Bare Arc):
 * Một cung tròn 1/4 siêu mảnh quay mượt trên vòng nền tối, đồng bộ màu #7DD3FC, 0 JS.
 */
export function BareArcLoader({
  size = 40,
  label = 'Đang tải...',
  className,
}: BareArcLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex flex-col items-center justify-center gap-3', className)}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        className="bare-arc-spin"
        aria-hidden="true"
      >
        {/* Subtle neutral track */}
        <circle
          cx="22"
          cy="22"
          r="18"
          stroke="rgba(255, 255, 255, 0.12)"
          strokeWidth="2"
        />
        {/* Clean quarter arc in muted light sky blue */}
        <path
          d="M22 4 A18 18 0 0 1 40 22"
          stroke="#7DD3FC"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {label && <span className="font-mono text-xs tracking-wide text-ink-secondary">{label}</span>}
    </div>
  );
}
