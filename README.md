# Đinh Văn Tín — Profile & Ecosystem Hub (`profilevantin`)

Trang profile cá nhân kiêm **Ecosystem Hub** của **Đinh Văn Tín** (Công nghệ Vi mạch Bán dẫn, Điện tử & Kỹ thuật Phần mềm), thiết kế theo phong cách **Liquid Glass tối giản (Đen – Trắng – Xanh da trời nhẹ, zero neon)**, tích hợp mô hình **3D Silicon Monolith (Three.js)**, màn mở đầu **Cinematic GSAP Intro**, **hiệu ứng âm thanh CC0 + Web Audio API**, và tầng **Backend + Bảo mật chuẩn OWASP** sẵn sàng deploy lên **Vercel**.

## Liên kết chính
- **ZzzStream:** https://zzzstream.vercel.app
- **TikTok:** https://www.tiktok.com/@777666zzzst
- **Telegram (Mua tài khoản & hỗ trợ):** https://t.me/zzzbyu (`@zzzbyu`)
- **GitHub Repository:** https://github.com/zzz76new/profilevantin

---

## 1. Cấu trúc thư mục

```text
profilevantin/
├── public/
│   ├── sounds/                         # Âm thanh UI CC0 (Kenney Interface Sounds)
│   │   ├── LICENSE.txt
│   │   ├── hover.wav
│   │   ├── click.wav
│   │   ├── glass.wav
│   │   ├── crystal.wav
│   │   ├── open.wav
│   │   ├── close.wav
│   │   ├── switch.wav
│   │   ├── success.wav
│   │   └── error.wav
│   ├── avatar.jpg                      # (Tùy chọn) Ảnh đại diện chính
│   ├── avatar-alt.jpg                  # (Tùy chọn) Ảnh đại diện phụ khi hover/chạm
│   └── previews/                       # Ảnh thật tối ưu cho Ecosystem Hub & Về mình
│       ├── zzz-1.jpg .. zzz-3.jpg      # Ảnh chụp thật ZzzStream (16:9)
│       ├── tiktok-1.jpg .. tiktok-3.jpg # Ảnh dọc 9:16 (đồng bộ tông Đen–Bạc–Xanh nhẹ)
│       ├── about-hardware.jpg          # Macro silicon wafer monochrome
│       ├── siliconlab.jpg
│       ├── circuitkit.jpg
│       ├── zzznotes.jpg
│       └── telemetry.jpg
├── scripts/
│   └── verify-api.mjs                  # Bộ kiểm thử tự động 27 test case API & OWASP
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts         # GET /api/health
│   │   │   ├── ecosystem/route.ts      # GET /api/ecosystem?status=&q= (+ summary, ETag/304)
│   │   │   ├── ecosystem/[slug]/route.ts # GET /api/ecosystem/[slug] (ETag/304, 400/404)
│   │   │   ├── status/route.ts         # GET /api/status (?refresh=1 rate-limit, lịch sử 10 mẫu, ETag/304)
│   │   │   ├── store/route.ts          # GET /api/store?category= (Cửa hàng tài khoản @zzzbyu, ETag/304)
│   │   │   ├── resources/route.ts      # GET /api/resources?kind=&q= (Skill AI & Tài liệu miễn phí, ETag/304)
│   │   │   └── contact/route.ts        # POST /api/contact (CSRF, 8KB cap, rate-limit, dedupe 409, URL spam, Zod)
│   │   ├── globals.css                 # Liquid Glass CSS tokens, film grain, marquee
│   │   ├── layout.tsx                  # Fonts, SEO Metadata, OpenGraph, Providers
│   │   ├── page.tsx                    # RSC nạp dữ liệu ecosystem + status + resolved media
│   │   ├── not-found.tsx               # Trang 404 đồng bộ phong cách
│   │   ├── robots.ts                   # SEO robots.txt gắn NEXT_PUBLIC_SITE_URL
│   │   └── sitemap.ts                  # SEO sitemap.xml gắn NEXT_PUBLIC_SITE_URL
│   ├── components/
│   │   ├── intro/
│   │   │   └── CinematicIntro.tsx      # Màn mở đầu GSAP DrawSVG + ScrambleText + Split Shutter
│   │   ├── navigation/
│   │   │   ├── AdaptiveNavbar.tsx      # Floating Liquid Navbar (Desktop) + Bottom Dock (Mobile)
│   │   │   └── CommandPalette.tsx      # Ctrl+K / Cmd+K lazy-loaded
│   │   ├── providers/
│   │   │   ├── SoundProvider.tsx       # Hybrid SFX context + gesture unlock
│   │   │   └── SmoothScrollProvider.tsx # Lenis smooth scroll (chỉ bật trên desktop)
│   │   ├── sections/
│   │   │   ├── HeroSection.tsx         # Avatar Morph, SplitText Reveal, CTA & 3D Monolith
│   │   │   ├── EcosystemSection.tsx    # Interactive Bento Grid + Filter + ZzzStream/TikTok/Coming Soon
│   │   │   ├── AboutCraftSection.tsx   # DrawSVG circuit + 3 trụ cột + Infinite Marquee
│   │   │   ├── ContactSection.tsx      # Form kính lỏng nối /api/contact + kênh trực tiếp
│   │   │   └── Footer.tsx
│   │   ├── three/
│   │   │   └── SiliconMonolith3D.tsx   # Three.js Photonic Silicon Die + Liquid Glass Lens
│   │   ├── ui/
│   │   │   ├── SmartImage.tsx          # next/image blur-up + fallback mockup kính lỏng (0 lỗi 404)
│   │   │   ├── LiquidCard.tsx          # Micro-tilt 3D <= 2.5deg + specular glare bám chuột
│   │   │   ├── ReadingProgress.tsx     # Thanh tiến trình đọc 1.5px
│   │   │   ├── BlueprintGraphic.tsx    # Vector schematic cho 4 thẻ Coming Soon
│   │   │   └── ProjectRoadmapModal.tsx # Dialog (Desktop) / Bottom Sheet (Mobile)
│   │   └── ProfileHubClient.tsx        # Client shell điều phối trạng thái
│   ├── data/
│   │   └── ecosystem.ts                # Dữ liệu profile & 6 dự án (tách riêng dễ mở rộng)
│   ├── hooks/
│   │   ├── useFinePointer.ts           # Phát hiện chuột desktop thật
│   │   └── useReducedMotion.ts         # Tôn trọng prefers-reduced-motion
│   ├── lib/
│   │   ├── api-response.ts             # Unified response & centralized safe error handler
│   │   ├── assets.ts                   # Kiểm tra tồn tại ảnh public/ phía server (chặn traversal)
│   │   ├── ecosystem-repo.ts           # Repository Pattern (sẵn sàng cắm Supabase/Prisma)
│   │   ├── env.ts                      # Zod validation tách public vs server-only env
│   │   ├── gsap.ts                     # Đăng ký GSAP Plugins 1 lần
│   │   ├── notifier.ts                 # Telegram Bot / Discord Webhook / Resend Email
│   │   ├── rate-limit.ts               # Sliding-Window Rate Limit (Upstash Redis + fallback bộ nhớ)
│   │   ├── security.ts                 # CSRF Origin, bounded JSON 8KB, IP extraction
│   │   ├── sound-engine.ts             # Hybrid CC0 WAV + Web Audio optical chime
│   │   ├── status-service.ts           # Allowlist health probe + cache 60s + deduplication
│   │   ├── utils.ts
│   │   └── validators.ts               # Zod schemas & sanitizer
│   └── middleware.ts                   # CSP & HTTP Security Headers + X-Robots-Tag cho /api
├── .env.example
├── .eslintrc.json
├── .gitignore
├── next.config.ts                      # poweredByHeader: false + security headers
├── postcss.config.mjs
├── tailwind.config.ts
└── tsconfig.json                       # strict: true
```

---

## 2. Chạy cục bộ

```bash
npm install
cp .env.example .env.local
npm run dev
```

Mở `http://localhost:3000`. Khi chưa bỏ ảnh vào `public/`, `SmartImage` tự động render mockup kính lỏng sắc nét và **không phát sinh lỗi 404**.

---

## 3. Kiểm thử API & Bảo mật

Form cần một kênh nhận tin hợp lệ (Telegram, Discord hoặc Resend). Nếu thiếu cấu hình hoặc dịch vụ báo lỗi, API trả `503 CONTACT_UNAVAILABLE` và cho phép thử lại trong giới hạn số lần gửi. Chống gửi trùng được lưu trong bộ nhớ của từng tiến trình.

Chạy bộ test trên máy chủ thử nghiệm riêng vì các yêu cầu hợp lệ có thể gửi thông báo thật. Mặc định bộ test kiểm tra trường hợp chưa có kênh nhận. Đặt `EXPECT_CONTACT_UNAVAILABLE=0` khi dùng dịch vụ giả lập gửi thành công để kiểm tra phản hồi 200 và 409.

```bash
# Chạy 29 kiểm tra trên máy chủ local chưa cấu hình kênh nhận tin
npm run test:api

# Hoặc test nhanh bằng curl:
curl.exe -s http://localhost:3000/api/health
curl.exe -s "http://localhost:3000/api/ecosystem?status=live&q=zzz"
curl.exe -s http://localhost:3000/api/ecosystem/zzzstream
curl.exe -i "http://localhost:3000/api/ecosystem?status=invalid"
curl.exe -s http://localhost:3000/api/status
curl.exe -sI http://localhost:3000/

# 5. Contact API (dữ liệu hợp lệ, trả 503 nếu chưa cấu hình kênh nhận tin)
curl.exe -i -X POST http://localhost:3000/api/contact ^
  -H "Content-Type: application/json" ^
  -H "Origin: http://localhost:3000" ^
  -d "{\"name\":\"Van Tin\",\"email\":\"test@example.com\",\"message\":\"Chao ban, minh test API lien he.\",\"website\":\"\",\"startedAt\":1700000000000}"

# 6. Test CSRF (sai Origin -> 403)
curl.exe -i -X POST http://localhost:3000/api/contact ^
  -H "Content-Type: application/json" ^
  -H "Origin: https://evil.example" ^
  -d "{}"
```

Gửi lặp `POST /api/contact` vượt quá **5 lần / 10 phút** từ cùng IP sẽ nhận `429 Too Many Requests` kèm header `Retry-After`.

---

## 4. Deploy lên Vercel & Gắn tên miền riêng

1. Import repo `zzz76new/profilevantin` trên [Vercel](https://vercel.com/new).
2. Khai báo **Environment Variables** trong Project Settings (không gắn `NEXT_PUBLIC_` cho secret):
   - `NEXT_PUBLIC_SITE_URL` = URL Vercel (ví dụ `https://profilevantin.vercel.app`) hoặc tên miền riêng sau khi gắn.
   - Tùy chọn: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `DISCORD_WEBHOOK_URL`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
3. Nhấn **Deploy**.
4. Khi gắn **Custom Domain** trong **Settings → Domains**: cập nhật lại `NEXT_PUBLIC_SITE_URL=https://ten-mien-cua-ban.com` và Redeploy để cập nhật canonical URL, OpenGraph, `sitemap.xml` và `robots.txt`.

---

## Bản quyền âm thanh
Hiệu ứng âm thanh giao diện trong `public/sounds/` sử dụng bộ **Kenney Interface Sounds** (giấy phép **CC0 1.0 Public Domain**, xem `public/sounds/LICENSE.txt`).
