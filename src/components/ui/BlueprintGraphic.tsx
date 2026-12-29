'use client';

interface BlueprintGraphicProps {
  variant?: 'wafer' | 'circuit' | 'notes' | 'telemetry';
}

/**
 * Phác thảo kỹ thuật vector sắc nét cho các thẻ Coming Soon (Frosted Blueprint Reveal).
 * Chỉ dùng hình học vector sạch (zero clip-art / doodle).
 */
export function BlueprintGraphic({ variant = 'wafer' }: BlueprintGraphicProps) {
  if (variant === 'circuit') {
    return (
      <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="grid-circuit" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="360" height="150" fill="url(#grid-circuit)" />
        <path
          d="M36 75 H98 L108 58 L120 92 L132 58 L144 92 L154 75 H220 M220 45 V105 M234 45 V105 M234 75 H324"
          fill="none"
          stroke="rgba(186,230,253,0.48)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="185" cy="75" r="3" fill="#7DD3FC" opacity="0.75" />
        <path d="M185 75 V122 H324" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <text x="36" y="34" fill="rgba(161,161,170,0.65)" fontSize="10" fontFamily="monospace">
          RC LOW-PASS · fc = 1 / 2πRC
        </text>
        <text x="248" y="136" fill="rgba(186,230,253,0.55)" fontSize="9.5" fontFamily="monospace">
          GND REF
        </text>
      </svg>
    );
  }

  if (variant === 'notes') {
    return (
      <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
        <rect x="28" y="22" width="304" height="106" rx="10" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.09)" />
        <rect x="48" y="42" width="120" height="8" rx="4" fill="rgba(186,230,253,0.42)" />
        <rect x="48" y="64" width="240" height="5" rx="2.5" fill="rgba(255,255,255,0.16)" />
        <rect x="48" y="78" width="212" height="5" rx="2.5" fill="rgba(255,255,255,0.12)" />
        <rect x="48" y="92" width="256" height="5" rx="2.5" fill="rgba(255,255,255,0.09)" />
        <rect x="48" y="106" width="160" height="5" rx="2.5" fill="rgba(125,211,252,0.28)" />
      </svg>
    );
  }

  if (variant === 'telemetry') {
    return (
      <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="grid-tel" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M28 0H0V28" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="360" height="150" fill="url(#grid-tel)" />
        <polyline
          points="24,104 68,94 102,98 136,70 176,78 214,48 256,62 292,40 336,46"
          fill="none"
          stroke="rgba(125,211,252,0.58)"
          strokeWidth="1.6"
        />
        <polyline
          points="24,118 82,112 140,108 198,104 260,96 336,92"
          fill="none"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <circle cx="292" cy="40" r="3.5" fill="#7DD3FC" />
        <text x="24" y="28" fill="rgba(161,161,170,0.65)" fontSize="10" fontFamily="monospace">
          EDGE LATENCY · 99.9% UPTIME
        </text>
      </svg>
    );
  }

  // Default: wafer map
  return (
    <svg viewBox="0 0 360 150" className="h-full w-full" aria-hidden="true">
      <circle cx="180" cy="75" r="56" fill="rgba(255,255,255,0.02)" stroke="rgba(186,230,253,0.34)" strokeWidth="1" />
      <g stroke="rgba(255,255,255,0.11)" strokeWidth="0.8">
        <line x1="128" y1="53" x2="232" y2="53" />
        <line x1="124" y1="75" x2="236" y2="75" />
        <line x1="128" y1="97" x2="232" y2="97" />
        <line x1="158" y1="23" x2="158" y2="127" />
        <line x1="180" y1="19" x2="180" y2="131" />
        <line x1="202" y1="23" x2="202" y2="127" />
      </g>
      <rect x="158" y="53" width="22" height="22" fill="rgba(125,211,252,0.2)" stroke="rgba(186,230,253,0.55)" />
      <text x="26" y="30" fill="rgba(161,161,170,0.65)" fontSize="10" fontFamily="monospace">
        CMOS · DIE GRID
      </text>
      <text x="256" y="132" fill="rgba(186,230,253,0.55)" fontSize="9.5" fontFamily="monospace">
        RTL / GDSII
      </text>
    </svg>
  );
}
