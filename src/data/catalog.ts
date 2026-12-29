export type AccountCategory = 'ai' | 'study' | 'media' | 'custom';
export type AccountStatus = 'available' | 'limited' | 'contact';

export interface AccountOffer {
  id: string;
  title: string;
  category: AccountCategory;
  categoryLabel: string;
  status: AccountStatus;
  statusLabel: string;
  priceNote: string;
  summary: string;
  perks: string[];
  telegramPrefill: string;
}

export type ResourceKind = 'skill' | 'academic';

export interface FreeResource {
  id: string;
  slug: string;
  kind: ResourceKind;
  title: string;
  format: string;
  tag: string;
  summary: string;
  updatedAt: string;
  highlights: string[];
  snippetTitle: string;
  snippet: string;
  externalUrl?: string | null;
}

export const TELEGRAM_STORE_CONTACT = {
  handle: '@zzzbyu',
  url: 'https://t.me/zzzbyu',
  note: 'Giao dịch, báo giá và hỗ trợ bảo hành trực tiếp qua Telegram.',
} as const;

export function buildTelegramOrderUrl(prefillText: string): string {
  const encoded = encodeURIComponent(prefillText);
  return `${TELEGRAM_STORE_CONTACT.url}?text=${encoded}`;
}

/**
 * Danh sách gói tài khoản — chỉ cần sửa hoặc thêm object tại đây
 * là giao diện và API `/api/store` tự động cập nhật.
 */
export const ACCOUNT_OFFERS: readonly AccountOffer[] = [
  {
    id: 'chatgpt-plus',
    title: 'ChatGPT Plus / Pro',
    category: 'ai',
    categoryLabel: 'AI & Công cụ',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    priceNote: 'Nhắn để xem giá tốt',
    summary: 'Hỗ trợ học tập, lập trình, phân tích tài liệu và dùng đầy đủ model mới.',
    perks: [
      'Nâng cấp chính chủ hoặc tài khoản cấp sẵn',
      'Hỗ trợ xử lý nhanh nếu có sự cố',
      'Bảo hành rõ ràng đúng thời hạn gói',
    ],
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói ChatGPT Plus / Pro.',
  },
  {
    id: 'gemini-google-ai',
    title: 'Google AI / Gemini & Drive',
    category: 'ai',
    categoryLabel: 'AI & Công cụ',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    priceNote: 'Nhắn để xem giá tốt',
    summary: 'Dùng Gemini bản cao cấp kèm dung lượng Google One ổn định cho lưu trữ.',
    perks: [
      'Phù hợp học tập, làm báo cáo và lưu tài liệu',
      'Hướng dẫn kích hoạt gọn gàng trong vài phút',
      'Hỗ trợ trọn thời gian sử dụng',
    ],
    telegramPrefill: 'Chào Tín, mình muốn hỏi mua gói Google AI / Gemini.',
  },
  {
    id: 'cursor-dev-tools',
    title: 'Cursor / GitHub Copilot',
    category: 'ai',
    categoryLabel: 'AI & Công cụ',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    priceNote: 'Nhắn để xem giá tốt',
    summary: 'Trợ lý viết code và gỡ lỗi cho sinh viên IT, kỹ thuật và làm dự án cá nhân.',
    perks: [
      'Dùng trực tiếp trong IDE quen thuộc',
      'Tư vấn chọn gói hợp nhu cầu code thực tế',
      'Hỗ trợ nhanh qua Telegram @zzzbyu',
    ],
    telegramPrefill: 'Chào Tín, mình cần tư vấn gói Cursor / Copilot.',
  },
  {
    id: 'canva-study-pack',
    title: 'Canva Pro & Bộ học tập',
    category: 'study',
    categoryLabel: 'Học tập',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    priceNote: 'Giá sinh viên',
    summary: 'Làm slide thuyết trình, poster, đồ họa nhanh và các công cụ hỗ trợ học nhóm.',
    perks: [
      'Kích hoạt trực tiếp vào mail cá nhân',
      'Ổn định, giữ nguyên toàn bộ thiết kế cũ',
      'Hỗ trợ cài đặt & đổi nhóm nếu lỗi',
    ],
    telegramPrefill: 'Chào Tín, mình muốn hỏi gói Canva Pro / công cụ học tập.',
  },
  {
    id: 'media-premium',
    title: 'YouTube / Spotify / Netflix',
    category: 'media',
    categoryLabel: 'Giải trí',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    priceNote: 'Theo tháng / năm',
    summary: 'Xem video không quảng cáo, nghe nhạc chất lượng cao, dùng mượt nhiều thiết bị.',
    perks: [
      'Dùng trên điện thoại, laptop và TV',
      'Không bị gián đoạn giữa chừng',
      'Bảo hành xuyên suốt chu kỳ gói',
    ],
    telegramPrefill: 'Chào Tín, mình muốn hỏi gói YouTube / Spotify / Netflix.',
  },
  {
    id: 'custom-request',
    title: 'Đặt gói theo yêu cầu',
    category: 'custom',
    categoryLabel: 'Theo yêu cầu',
    status: 'contact',
    statusLabel: 'Liên hệ',
    priceNote: 'Báo giá trực tiếp',
    summary: 'Cần tài khoản phần mềm, dịch vụ học tập hay công cụ khác? Nhắn tên gói mình kiểm tra giúp.',
    perks: [
      'Báo rõ tình trạng gói trước khi giao dịch',
      'Không phát sinh phí ẩn',
      'Phản hồi nhanh trên Telegram @zzzbyu',
    ],
    telegramPrefill: 'Chào Tín, mình muốn hỏi mua gói tài khoản theo yêu cầu: ',
  },
];

/**
 * Kho Skill AI & Tài liệu học thuật miễn phí — dễ mở rộng chỉ bằng thêm object.
 */
export const FREE_RESOURCES: readonly FreeResource[] = [
  {
    id: 'skill-liquid-glass-ui',
    slug: 'skill-liquid-glass-ui',
    kind: 'skill',
    title: 'Skill thiết kế UI tối giản & Liquid Glass',
    format: 'SKILL.md',
    tag: 'Frontend AI',
    summary: 'Bộ nguyên tắc chống "web mùi AI": bảng màu trầm tiết chế, kính lỏng vật lý và tối ưu Mobile/PC.',
    updatedAt: '12/2026',
    highlights: [
      'Cấm neon chói, gradient tím-xanh và bố cục sáo rỗng',
      'Quy chuẩn vùng chạm >= 44px và tắt hiệu ứng chuột trên mobile',
      'Dán trực tiếp vào System Prompt hoặc file SKILL.md cho Agent',
    ],
    snippetTitle: 'Mẫu chỉ dẫn cốt lõi (copy dùng cho AI Agent)',
    snippet: `# UI Minimalist & Liquid Glass Rule
- Palette: #09090B background, #FAFAFA text, #7DD3FC muted accent (<= 10%).
- Ban: neon glow, purple/magenta gradients, rainbow borders, AI filler copy.
- Glass: neutral translucent fill + 1px top specular rim + blur(20px) desktop / blur(12px) mobile.
- Mobile: touch target >= 44x44px, overflow-x: clip, disable mouse tilt & Lenis on touch.`,
    externalUrl: 'https://github.com/zzz76new/profilevantin',
  },
  {
    id: 'skill-gsap-performance',
    slug: 'skill-gsap-performance',
    kind: 'skill',
    title: 'Skill GSAP Motion chuẩn 60fps',
    format: 'SKILL.md',
    tag: 'Animation',
    summary: 'Cách dùng GSAP Timeline, SplitText, DrawSVG và gsap.matchMedia() gọn mượt không tụt FPS.',
    updatedAt: '12/2026',
    highlights: [
      'Chỉ animate transform (x, y, scale) và opacity/autoAlpha',
      'Dùng gsap.quickTo() cho hiệu ứng bám chuột thay vì tạo tween mới',
      'Tự revert sạch trong useEffect và tôn trọng prefers-reduced-motion',
    ],
    snippetTitle: 'Mẫu gsap.matchMedia() cho React / Next.js',
    snippet: `const mm = gsap.matchMedia();
mm.add(
  {
    desktop: "(hover: hover) and (pointer: fine)",
    reduced: "(prefers-reduced-motion: reduce)",
  },
  (ctx) => {
    const { desktop, reduced } = ctx.conditions ?? {};
    if (reduced) return;
    gsap.from(".item", { y: 16, autoAlpha: 0, stagger: 0.06, duration: desktop ? 0.65 : 0.4 });
  }
);
return () => mm.revert();`,
    externalUrl: null,
  },
  {
    id: 'skill-nextjs-owasp',
    slug: 'skill-nextjs-owasp',
    kind: 'skill',
    title: 'Checklist bảo mật Backend Next.js (OWASP)',
    format: 'Checklist',
    tag: 'Backend Security',
    summary: 'Khung kiểm tra nhanh CSP, CSRF Origin, chống SSRF allowlist, giới hạn body 8KB và Rate-Limit.',
    updatedAt: '12/2026',
    highlights: [
      'Tắt poweredByHeader và gắn đủ Security Headers trong middleware',
      'Đọc stream body có giới hạn byte để tránh giả mạo Content-Length',
      'Chặn spam bằng Honeypot + Min Fill-Time + SHA-256 Dedupe + Sliding Window',
    ],
    snippetTitle: 'Các lớp bảo vệ chuẩn cho POST API',
    snippet: `1. Verify Content-Type === application/json (else 415)
2. Verify Origin / Referer matches host (else 403)
3. Stream-read body with hard byte cap <= 8KB (else 413)
4. Apply sliding-window IP rate limit + Retry-After (else 429)
5. Validate & sanitize payload via Zod + Unicode NFC (else 400)
6. Check honeypot + min fill time >= 2s + SHA-256 duplicate window (409)`,
    externalUrl: 'https://github.com/zzz76new/profilevantin',
  },
  {
    id: 'skill-video-workflow',
    slug: 'skill-video-workflow',
    kind: 'skill',
    title: 'Workflow AI viết kịch bản & phân cảnh ngắn',
    format: 'Workflow',
    tag: 'Content AI',
    summary: 'Quy trình 4 bước từ ý tưởng → hook 3 giây đầu → kịch bản đọc tự nhiên → phân cảnh dọc 9:16.',
    updatedAt: '12/2026',
    highlights: [
      'Mở đầu thẳng vào vấn đề trong 2–3 giây đầu, bỏ lời chào dài',
      'Mỗi câu ngắn 10–16 từ để đọc lên nghe tự nhiên không hụt hơi',
      'Tách rõ cột Lời đọc – Hình ảnh – Âm thanh để dựng nhanh',
    ],
    snippetTitle: 'Khung prompt tạo kịch bản ngắn 60s',
    snippet: `Vai trò: Biên tập video ngắn 9:16.
Chủ đề: [Điền chủ đề]
Yêu cầu:
- 3 giây đầu: Hook gây tò mò hoặc nêu kết quả thật, không chào hỏi.
- Thân bài: 3 ý rõ ràng, mỗi câu tối đa 15 từ, văn nói tự nhiên.
- Kết: 1 câu chốt gọn hoặc câu hỏi mở để người xem bình luận.
Xuất bảng 3 cột: [Giây] | [Lời đọc] | [Gợi ý hình ảnh/SFX].`,
    externalUrl: null,
  },
  {
    id: 'doc-digital-logic',
    slug: 'doc-digital-logic',
    kind: 'academic',
    title: 'Tổng hợp Logic Số & Mạch tổ hợp',
    format: 'Tài liệu',
    tag: 'Điện tử số',
    summary: 'Ghi chú ôn nhanh đại số Boolean, bìa Karnaugh, bộ mã hóa/giải mã, Flip-Flop và máy trạng thái FSM.',
    updatedAt: '12/2026',
    highlights: [
      'Tóm tắt quy tắc rút gọn De Morgan và nhóm ô bìa Karnaugh 4 biến',
      'Bảng chân trị so sánh SR, D, JK, T Flip-Flop dễ nhớ khi đi thi',
      'Phân biệt nhanh máy trạng thái Moore và Mealy kèm ví dụ',
    ],
    snippetTitle: 'Tóm tắt nhanh Flip-Flop & Biến đổi De Morgan',
    snippet: `# De Morgan
!(A · B) = !A + !B
!(A + B) = !A · !B

# Phương trình đặc trưng Flip-Flop
- D-FF : Q(t+1) = D
- T-FF : Q(t+1) = T ⊕ Q(t)
- JK-FF: Q(t+1) = J·!Q(t) + !K·Q(t)
- Moore: Output phụ thuộc chỉ trạng thái hiện tại.
- Mealy: Output phụ thuộc trạng thái hiện tại + Input.`,
    externalUrl: null,
  },
  {
    id: 'doc-cmos-basics',
    slug: 'doc-cmos-basics',
    kind: 'academic',
    title: 'Nhập môn Thiết kế Vi mạch CMOS',
    format: 'Tài liệu',
    tag: 'Vi mạch bán dẫn',
    summary: 'Cơ bản về NMOS/PMOS, cổng đảo CMOS Inverter, lưới kéo lên/kéo xuống (PUN/PDN) và công suất động.',
    updatedAt: '12/2026',
    highlights: [
      'Quy tắc ghép mạch PUN (PMOS) đối ngẫu với PDN (NMOS)',
      'Công thức công suất động P = α · C_L · V_DD² · f và cách giảm tiêu thụ',
      'Lưu ý cơ bản về setup time, hold time và độ trễ lan truyền',
    ],
    snippetTitle: 'Công thức trọng tâm CMOS Inverter & Timing',
    snippet: `# Công suất động CMOS
P_dynamic = alpha * C_L * (V_DD ^ 2) * f_clk

# Điều kiện Timing (không vi phạm)
- Setup: T_clk >= t_cq + t_comb_max + t_setup
- Hold : t_cq_min + t_comb_min >= t_hold

# Đối ngẫu CMOS Static Gate
- Series NMOS (AND)  <-> Parallel PMOS
- Parallel NMOS (OR) <-> Series PMOS`,
    externalUrl: null,
  },
  {
    id: 'doc-verilog-handbook',
    slug: 'doc-verilog-handbook',
    kind: 'academic',
    title: 'Sổ tay Verilog / RTL cơ bản',
    format: 'Code mẫu',
    tag: 'Vi mạch số',
    summary: 'Mẫu chuẩn viết mạch tổ hợp vs mạch tuần tự, tránh tạo latch ngoài ý muốn và khung testbench cơ bản.',
    updatedAt: '12/2026',
    highlights: [
      'Dùng blocking (=) trong always @(*) và non-blocking (<=) trong always @(posedge clk)',
      'Luôn có nhánh default trong case / else trong if để tránh latch ẩn',
      'Khung testbench tạo xung clock & kiểm tra waveform nhanh',
    ],
    snippetTitle: 'Mẫu bộ đếm đồng bộ 4-bit (Verilog chuẩn tổng hợp)',
    snippet: `module counter4 (
  input  wire       clk,
  input  wire       rst_n,
  input  wire       en,
  output reg  [3:0] count
);
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n)
      count <= 4'd0;
    else if (en)
      count <= count + 4'd1;
  end
endmodule`,
    externalUrl: null,
  },
  {
    id: 'doc-rc-rlc-electronics',
    slug: 'doc-rc-rlc-electronics',
    kind: 'academic',
    title: 'Mạch Điện tử & Bộ lọc RC / RLC',
    format: 'Tóm tắt',
    tag: 'Điện tử cơ bản',
    summary: 'Công thức nhanh cầu phân áp, tần số cắt bộ lọc thông thấp/cao, cộng hưởng RLC và điện trở LED.',
    updatedAt: '12/2026',
    highlights: [
      'Tính nhanh tần số cắt -3dB cho mạch lọc RC bậc 1',
      'Công thức cộng hưởng nối tiếp/song song và hệ số phẩm chất Q',
      'Chọn nhanh điện trở hạn dòng LED khi lắp mạch thực hành',
    ],
    snippetTitle: 'Bảng công thức tra nhanh phòng Lab',
    snippet: `# Cầu phân áp
V_out = V_in * R2 / (R1 + R2)

# Tần số cắt bộ lọc RC (-3dB)
f_c = 1 / (2 * pi * R * C)

# Tần số cộng hưởng mạch RLC
f_0 = 1 / (2 * pi * sqrt(L * C))

# Điện trở hạn dòng LED
R_led = (V_source - V_f) / I_f`,
    externalUrl: null,
  },
];
