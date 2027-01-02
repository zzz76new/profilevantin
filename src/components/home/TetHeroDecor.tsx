'use client';

import Image from 'next/image';

const SPRING_PETALS = [
  { left: '8%', delay: '0s', duration: '11.5s', size: 7, kind: 'mai', mobile: true },
  { left: '24%', delay: '-4.2s', duration: '13.2s', size: 6, kind: 'dao', mobile: false },
  { left: '43%', delay: '-2.1s', duration: '12.4s', size: 8, kind: 'mai', mobile: false },
  { left: '62%', delay: '-6.8s', duration: '14s', size: 6, kind: 'dao', mobile: false },
  { left: '78%', delay: '-1.4s', duration: '11.8s', size: 7, kind: 'mai', mobile: true },
  { left: '91%', delay: '-5.5s', duration: '13.6s', size: 6, kind: 'dao', mobile: false },
  { left: '53%', delay: '-8.3s', duration: '12.8s', size: 7, kind: 'mai', mobile: false },
] as const;

/**
 * Trang trí Tết 2027 siêu nhẹ — CHỈ gắn ở Hero trang chủ (`/`):
 * - Gió xuân thổi 2–7 cánh hoa mai/đào cực nhẹ (thuần CSS transform + opacity, 0 JS, 0 Canvas).
 * - Mini sticker die-cut ở góc mép nhiều khoảng trống, tuyệt đối không che chữ hay chip 3D.
 */
export function TetHeroDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Làn gió xuân — vài cánh hoa mai & hoa đào bay nghiêng thật nhẹ */}
      {SPRING_PETALS.map((p, i) => (
        <span
          key={i}
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 0.68,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
          className={`tet-petal absolute -top-4 rounded-[65%_35%_70%_30%/60%_40%_60%_40%] ${
            p.kind === 'mai' ? 'bg-[#F4C752]/65' : 'bg-[#F29CA8]/55'
          } ${p.mobile ? 'block' : 'hidden sm:block'}`}
        />
      ))}

      {/* Mini lồng đèn đung đưa dịu ở góc trên phải Hero */}
      <div className="tet-sway absolute right-5 top-[5.25rem] opacity-90 sm:right-8 md:top-24">
        <Image
          src="/tet/lantern.svg"
          alt=""
          width={40}
          height={54}
          className="h-8 w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)] sm:h-11"
        />
      </div>
    </div>
  );
}

/**
 * Bộ sticker Tết siêu gọn quanh góc khung chip 3D (hoa mai/đào + mini chibi quà Tết die-cut).
 */
export function TetChipCornerStickers() {
  return (
    <>
      {/* Hoa mai & hoa đào nhí ở góc trên trái vùng chip */}
      <div
        aria-hidden="true"
        className="tet-float-slow pointer-events-none absolute left-3 top-1 z-10 hidden lg:flex items-end gap-1 opacity-95 sm:left-5 sm:top-2"
      >
        <Image
          src="/tet/hoamai.svg"
          alt=""
          width={32}
          height={32}
          className="h-7 w-7 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] sm:h-8 sm:w-8"
        />
        <Image
          src="/tet/hoadao.svg"
          alt=""
          width={20}
          height={20}
          className="mb-0.5 h-5 w-5 opacity-90 drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
        />
      </div>

      {/* Mini bao lì xì đối xứng góc dưới trái vùng chip 3D (không bao giờ chạm nút CTA) */}
      <div
        aria-hidden="true"
        className="tet-float-slow pointer-events-none absolute hidden lg:block bottom-2 left-3 z-10 -rotate-6 opacity-95 sm:left-5"
      >
        <Image
          src="/tet/lixi.svg"
          alt=""
          width={34}
          height={40}
          className="h-9 w-auto drop-shadow-[0_5px_12px_rgba(0,0,0,0.5)] sm:h-10"
        />
      </div>

      {/* Mini chibi sticker mở hộp quà (cùng nét đen-trắng viền die-cut với avatar admin) */}
      <div
        aria-hidden="true"
        className="tet-float-slow pointer-events-none absolute hidden lg:block bottom-1 right-2 z-10 rotate-3 opacity-95 sm:bottom-2 sm:right-3"
        style={{ animationDelay: '-2.2s' }}
      >
        <Image
          src="/tet/chibi-gift.png"
          alt=""
          width={56}
          height={56}
          className="h-12 w-12 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)] sm:h-14 sm:w-14"
        />
      </div>
    </>
  );
}
