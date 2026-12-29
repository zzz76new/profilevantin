export type AccountCategory = 'ai' | 'design' | 'study' | 'media' | 'custom';
export type AccountStatus = 'available' | 'limited' | 'contact';

export interface AccountOffer {
  id: string;
  title: string;
  logo: string;
  category: AccountCategory;
  categoryLabel: string;
  status: AccountStatus;
  statusLabel: string;
  summary: string;
  telegramPrefill: string;
}

export type ResourceKind = 'skill' | 'academic' | 'link';

export const RESOURCE_FORMATS = [
  'LINK',
  'SKILL',
  'PDF',
  'DOCX',
  'PPTX',
  'TXT',
  'APK',
  'EXE',
  'ZIP',
] as const;

export type ResourceFormat = (typeof RESOURCE_FORMATS)[number];

export const RESOURCE_FORMAT_META: Record<
  ResourceFormat,
  { label: string; shortLabel: string; ext: string }
> = {
  LINK: { label: 'Liên kết web', shortLabel: 'LINK', ext: 'URL' },
  SKILL: { label: 'Skill AI (.md)', shortLabel: 'SKILL', ext: '.md' },
  PDF: { label: 'Tài liệu PDF', shortLabel: 'PDF', ext: '.pdf' },
  DOCX: { label: 'Word (.docx)', shortLabel: 'WORD', ext: '.docx' },
  PPTX: { label: 'Slide (.pptx)', shortLabel: 'PPT', ext: '.pptx' },
  TXT: { label: 'Ghi chú (.txt)', shortLabel: 'TXT', ext: '.txt' },
  APK: { label: 'Ứng dụng Android', shortLabel: 'APK', ext: '.apk' },
  EXE: { label: 'Phần mềm Windows', shortLabel: 'EXE', ext: '.exe' },
  ZIP: { label: 'Gói nén (.zip)', shortLabel: 'ZIP', ext: '.zip' },
};

export interface FreeResource {
  id: string;
  slug: string;
  kind: ResourceKind;
  title: string;
  format: ResourceFormat;
  tag: string;
  summary: string;
  updatedAt: string;
  fileSize?: string | null;
  highlights: string[];
  snippetTitle?: string | null;
  snippet?: string | null;
  externalUrl?: string | null;
  downloadUrl?: string | null;
}

export const AVAILABLE_APP_LOGOS = [
  { id: 'openai', label: 'ChatGPT / OpenAI', src: '/logos/openai.svg' },
  { id: 'claude', label: 'Claude', src: '/logos/claude.svg' },
  { id: 'gemini', label: 'Google Gemini', src: '/logos/gemini.svg' },
  { id: 'perplexity', label: 'Perplexity', src: '/logos/perplexity.svg' },
  { id: 'cursor', label: 'Cursor', src: '/logos/cursor.svg' },
  { id: 'copilot', label: 'GitHub Copilot', src: '/logos/copilot.svg' },
  { id: 'canva', label: 'Canva', src: '/logos/canva.svg' },
  { id: 'capcut', label: 'CapCut', src: '/logos/capcut.svg' },
  { id: 'figma', label: 'Figma', src: '/logos/figma.svg' },
  { id: 'notion', label: 'Notion', src: '/logos/notion.svg' },
  { id: 'duolingo', label: 'Duolingo', src: '/logos/duolingo.svg' },
  { id: 'youtube', label: 'YouTube', src: '/logos/youtube.svg' },
  { id: 'spotify', label: 'Spotify', src: '/logos/spotify.svg' },
  { id: 'netflix', label: 'Netflix', src: '/logos/netflix.svg' },
  { id: 'tiktok', label: 'TikTok', src: '/logos/tiktok.svg' },
  { id: 'telegram', label: 'Telegram / Khác', src: '/logos/telegram.svg' },
] as const;

export function isCatalogLogo(value: string): boolean {
  return AVAILABLE_APP_LOGOS.some((logo) => logo.src === value);
}

export function catalogLogo(value: string): string {
  return isCatalogLogo(value) ? value : '/logos/telegram.svg';
}

export const TELEGRAM_STORE_CONTACT = {
  handle: '@zzzbyu',
  url: 'https://t.me/zzzbyu',
  note: 'Báo giá, kích hoạt và bảo hành trực tiếp qua Telegram.',
} as const;

export function buildTelegramOrderUrl(prefillText: string): string {
  const message = prefillText.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ').trim();
  const encoded = new URLSearchParams({ text: Array.from(message).slice(0, 220).join('') });
  return `${TELEGRAM_STORE_CONTACT.url}?${encoded}`;
}

/**
 * Danh sách tài khoản — chỉ hiển thị logo, tên, trạng thái và công dụng.
 * Không công khai giá; mọi báo giá trao đổi trực tiếp qua Telegram @zzzbyu.
 */
export const ACCOUNT_OFFERS: readonly AccountOffer[] = [
  {
    id: 'chatgpt-plus',
    title: 'ChatGPT Plus / Pro',
    logo: '/logos/openai.svg',
    category: 'ai',
    categoryLabel: 'AI',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Hỗ trợ học tập, lập trình, phân tích tài liệu và dùng đầy đủ các mô hình mới nhất.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói ChatGPT Plus / Pro.',
  },
  {
    id: 'claude-pro',
    title: 'Claude Pro',
    logo: '/logos/claude.svg',
    category: 'ai',
    categoryLabel: 'AI',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Đọc hiểu tài liệu dài, viết code sạch và xử lý bài toán kỹ thuật chuyên sâu.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Claude Pro.',
  },
  {
    id: 'gemini-google-ai',
    title: 'Google AI / Gemini Pro',
    logo: '/logos/gemini.svg',
    category: 'ai',
    categoryLabel: 'AI',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Dùng Gemini cao cấp kèm dung lượng Google One ổn định để lưu tài liệu và Drive.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Google AI / Gemini Pro.',
  },
  {
    id: 'perplexity-pro',
    title: 'Perplexity Pro',
    logo: '/logos/perplexity.svg',
    category: 'ai',
    categoryLabel: 'AI',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Tìm kiếm nghiên cứu có trích dẫn nguồn, tổng hợp tài liệu học thuật nhanh.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Perplexity Pro.',
  },
  {
    id: 'cursor-pro',
    title: 'Cursor Pro',
    logo: '/logos/cursor.svg',
    category: 'ai',
    categoryLabel: 'AI',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'IDE tích hợp AI đọc hiểu toàn dự án, sinh code và gỡ lỗi nhanh cho lập trình viên.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Cursor Pro.',
  },
  {
    id: 'github-copilot',
    title: 'GitHub Copilot',
    logo: '/logos/copilot.svg',
    category: 'ai',
    categoryLabel: 'AI',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Gợi ý code và chat kỹ thuật trực tiếp trong VS Code, JetBrains.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói GitHub Copilot.',
  },
  {
    id: 'canva-pro',
    title: 'Canva Pro',
    logo: '/logos/canva.svg',
    category: 'design',
    categoryLabel: 'Thiết kế',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Làm slide thuyết trình, poster, CV, tách nền ảnh và dùng toàn bộ kho mẫu Pro.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Canva Pro.',
  },
  {
    id: 'capcut-pro',
    title: 'CapCut Pro',
    logo: '/logos/capcut.svg',
    category: 'design',
    categoryLabel: 'Thiết kế',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Dựng video ngắn, tạo phụ đề tự động, hiệu ứng Pro và xuất video không watermark.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói CapCut Pro.',
  },
  {
    id: 'figma-pro',
    title: 'Figma Professional',
    logo: '/logos/figma.svg',
    category: 'design',
    categoryLabel: 'Thiết kế',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Thiết kế UI/UX, tạo prototype tương tác và làm việc nhóm không giới hạn dự án.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Figma Professional.',
  },
  {
    id: 'notion-plus',
    title: 'Notion Plus',
    logo: '/logos/notion.svg',
    category: 'study',
    categoryLabel: 'Học tập',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Quản lý ghi chú môn học, lịch trình đồ án và lưu trữ file không giới hạn.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Notion Plus.',
  },
  {
    id: 'duolingo-super',
    title: 'Duolingo Super',
    logo: '/logos/duolingo.svg',
    category: 'study',
    categoryLabel: 'Học tập',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Học ngoại ngữ không quảng cáo, không giới hạn lượt sai và luyện ôn tập trung.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Duolingo Super.',
  },
  {
    id: 'youtube-premium',
    title: 'YouTube Premium',
    logo: '/logos/youtube.svg',
    category: 'media',
    categoryLabel: 'Giải trí',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Xem video không quảng cáo, phát nhạc nền khi tắt màn hình kèm YouTube Music.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói YouTube Premium.',
  },
  {
    id: 'spotify-premium',
    title: 'Spotify Premium',
    logo: '/logos/spotify.svg',
    category: 'media',
    categoryLabel: 'Giải trí',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Nghe nhạc chất lượng cao không quảng cáo và tải playlist nghe ngoại tuyến.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Spotify Premium.',
  },
  {
    id: 'netflix-4k',
    title: 'Netflix 4K Ultra HD',
    logo: '/logos/netflix.svg',
    category: 'media',
    categoryLabel: 'Giải trí',
    status: 'available',
    statusLabel: 'Sẵn hàng',
    summary: 'Xem phim và series bản quyền chuẩn 4K HDR trên TV, máy tính và điện thoại.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi giá gói Netflix 4K.',
  },
  {
    id: 'custom-request',
    title: 'Đặt theo yêu cầu',
    logo: '/logos/telegram.svg',
    category: 'custom',
    categoryLabel: 'Theo yêu cầu',
    status: 'contact',
    statusLabel: 'Liên hệ',
    summary: 'Cần tài khoản phần mềm, dịch vụ học tập hoặc ứng dụng khác? Nhắn tên app để kiểm tra.',
    telegramPrefill: 'Chào Tín, mình muốn hỏi mua gói tài khoản theo yêu cầu: ',
  },
];

/**
 * Kho Skill AI, Tài liệu học thuật & Link/File miễn phí (hỗ trợ LINK, SKILL, PDF, DOCX, PPTX, TXT, APK, EXE, ZIP).
 */
export const FREE_RESOURCES: readonly FreeResource[] = [
  {
    id: 'skill-liquid-glass-ui',
    slug: 'skill-liquid-glass-ui',
    kind: 'skill',
    title: 'Skill thiết kế UI tối giản & Liquid Glass',
    format: 'SKILL',
    tag: 'Frontend AI',
    summary: 'Bộ nguyên tắc thiết kế kính lỏng trầm sạch, tránh màu neon chói và tối ưu PC/Mobile.',
    updatedAt: '12/2026',
    fileSize: '4 KB',
    highlights: [
      'Bảng màu Đen – Trắng – Xanh da trời nhẹ tiết chế',
      'Quy chuẩn vùng chạm >= 44px và tắt hiệu ứng chuột trên mobile',
      'Dán trực tiếp vào System Prompt hoặc file SKILL.md',
    ],
    snippetTitle: 'SKILL.md — Liquid Glass & Minimal UI',
    snippet: `# UI Minimalist & Liquid Glass Rule
- Palette: #09090B background, #FAFAFA text, #7DD3FC muted accent (<= 10%).
- Ban: neon glow, purple/magenta gradients, rainbow borders, AI filler copy.
- Glass: neutral translucent fill + 1px top specular rim + blur(10-18px).
- Mobile: touch target >= 44x44px, overflow-x: clip, disable mouse tilt & Lenis on touch.`,
    externalUrl: 'https://github.com/zzz76new/profilevantin',
    downloadUrl: null,
  },
  {
    id: 'skill-gsap-performance',
    slug: 'skill-gsap-performance',
    kind: 'skill',
    title: 'Skill GSAP Motion chuẩn 60fps',
    format: 'SKILL',
    tag: 'Animation',
    summary: 'Cách dùng GSAP Timeline, SplitText, DrawSVG và gsap.matchMedia() gọn mượt không tụt FPS.',
    updatedAt: '12/2026',
    fileSize: '3 KB',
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
    downloadUrl: null,
  },
  {
    id: 'skill-nextjs-owasp',
    slug: 'skill-nextjs-owasp',
    kind: 'skill',
    title: 'Checklist bảo mật Backend Next.js (OWASP)',
    format: 'TXT',
    tag: 'Backend Security',
    summary: 'Khung kiểm tra nhanh CSP, CSRF Origin, chống SSRF allowlist, giới hạn body 8KB và Rate-Limit.',
    updatedAt: '12/2026',
    fileSize: '5 KB',
    highlights: [
      'Tắt poweredByHeader và gắn đủ Security Headers trong middleware',
      'Đọc stream body có giới hạn byte để tránh giả mạo Content-Length',
      'Chặn spam bằng Honeypot + Min Fill-Time + SHA-256 Dedupe + Sliding Window',
    ],
    snippetTitle: '6 lớp bảo vệ chuẩn cho POST API',
    snippet: `1. Verify Content-Type === application/json (else 415)
2. Verify Origin / Referer matches host (else 403)
3. Stream-read body with hard byte cap <= 8KB (else 413)
4. Apply sliding-window IP rate limit + Retry-After (else 429)
5. Validate & sanitize payload via Zod + Unicode NFC (else 400)
6. Check honeypot + min fill time >= 2s + SHA-256 duplicate window (409)`,
    externalUrl: 'https://github.com/zzz76new/profilevantin',
    downloadUrl: null,
  },
  {
    id: 'doc-cmos-basics',
    slug: 'doc-cmos-basics',
    kind: 'academic',
    title: 'Nhập môn Thiết kế Vi mạch CMOS',
    format: 'PDF',
    tag: 'Vi mạch bán dẫn',
    summary: 'Tóm tắt NMOS/PMOS, CMOS Inverter, lưới PUN/PDN, công suất động và điều kiện timing.',
    updatedAt: '12/2026',
    fileSize: 'Bản tóm tắt',
    highlights: [
      'Quy tắc ghép mạch PUN (PMOS) đối ngẫu với PDN (NMOS)',
      'Công thức công suất động P = α · C_L · V_DD² · f',
      'Điều kiện Setup Time và Hold Time khi tổng hợp mạch',
    ],
    snippetTitle: 'Công thức trọng tâm CMOS & Timing',
    snippet: `# Công suất động CMOS
P_dynamic = alpha * C_L * (V_DD ^ 2) * f_clk

# Điều kiện Timing
- Setup: T_clk >= t_cq + t_comb_max + t_setup
- Hold : t_cq_min + t_comb_min >= t_hold

# Đối ngẫu CMOS Static Gate
- Series NMOS (AND)  <-> Parallel PMOS
- Parallel NMOS (OR) <-> Series PMOS`,
    externalUrl: null,
    downloadUrl: null,
  },
  {
    id: 'doc-digital-logic',
    slug: 'doc-digital-logic',
    kind: 'academic',
    title: 'Tổng hợp Logic Số & Mạch tuần tự',
    format: 'DOCX',
    tag: 'Điện tử số',
    summary: 'Ghi chú ôn nhanh đại số Boolean, bìa Karnaugh, Flip-Flop và máy trạng thái Moore / Mealy.',
    updatedAt: '12/2026',
    fileSize: 'Bản tóm tắt',
    highlights: [
      'Quy tắc rút gọn De Morgan và nhóm ô bìa Karnaugh 4 biến',
      'Phương trình đặc trưng SR, D, JK, T Flip-Flop',
      'Phân biệt máy trạng thái Moore và Mealy',
    ],
    snippetTitle: 'Tóm tắt nhanh Flip-Flop & De Morgan',
    snippet: `# De Morgan
!(A · B) = !A + !B
!(A + B) = !A · !B

# Phương trình đặc trưng Flip-Flop
- D-FF : Q(t+1) = D
- T-FF : Q(t+1) = T ⊕ Q(t)
- JK-FF: Q(t+1) = J·!Q(t) + !K·Q(t)`,
    externalUrl: null,
    downloadUrl: null,
  },
  {
    id: 'doc-verilog-handbook',
    slug: 'doc-verilog-handbook',
    kind: 'academic',
    title: 'Sổ tay Verilog / RTL cơ bản',
    format: 'TXT',
    tag: 'Vi mạch số',
    summary: 'Mẫu chuẩn viết mạch tổ hợp vs tuần tự, tránh tạo latch ẩn và khung testbench.',
    updatedAt: '12/2026',
    fileSize: '2 KB',
    highlights: [
      'Blocking (=) trong always @(*) và non-blocking (<=) trong always @(posedge clk)',
      'Luôn có nhánh default trong case / else trong if để tránh latch ẩn',
      'Mẫu bộ đếm đồng bộ 4-bit chuẩn tổng hợp',
    ],
    snippetTitle: 'counter4.v — Bộ đếm đồng bộ 4-bit',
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
    downloadUrl: null,
  },
  {
    id: 'doc-rc-rlc-slides',
    slug: 'doc-rc-rlc-slides',
    kind: 'academic',
    title: 'Công thức mạch RC / RLC & Phòng Lab',
    format: 'PPTX',
    tag: 'Điện tử cơ bản',
    summary: 'Cầu phân áp, tần số cắt bộ lọc RC, cộng hưởng RLC và chọn điện trở hạn dòng LED.',
    updatedAt: '12/2026',
    fileSize: 'Bản tóm tắt',
    highlights: [
      'Tần số cắt -3dB cho mạch lọc thông thấp / cao RC',
      'Tần số cộng hưởng nối tiếp / song song RLC',
      'Chọn điện trở hạn dòng LED thực hành',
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
    downloadUrl: null,
  },
  {
    id: 'link-falstad-circuit',
    slug: 'link-falstad-circuit',
    kind: 'link',
    title: 'Falstad Circuit Simulator',
    format: 'LINK',
    tag: 'Công cụ điện tử',
    summary: 'Mô phỏng trực quan dòng điện, mạch RC/RLC, Op-Amp và cổng logic ngay trên trình duyệt.',
    updatedAt: '12/2026',
    fileSize: 'Web Tool',
    highlights: [
      'Chạy trực tiếp trên trình duyệt không cần cài đặt',
      'Quan sát dạng sóng dao động ký theo thời gian thực',
      'Rất tiện để kiểm chứng bài tập Điện tử cơ bản',
    ],
    snippetTitle: null,
    snippet: null,
    externalUrl: 'https://www.falstad.com/circuit/',
    downloadUrl: null,
  },
  {
    id: 'link-hdlbits',
    slug: 'link-hdlbits',
    kind: 'link',
    title: 'HDLBits — Luyện Verilog trực tuyến',
    format: 'LINK',
    tag: 'Vi mạch số',
    summary: 'Kho bài tập thực hành Verilog từ cơ bản đến FSM có chấm testbench tự động.',
    updatedAt: '12/2026',
    fileSize: 'Web Tool',
    highlights: [
      'Hơn 150 bài tập chia từ cổng logic tới máy trạng thái',
      'Chấm bài bằng trình mô phỏng và hiển thị waveform sai lệch',
      'Miễn phí hoàn toàn cho sinh viên ngành Vi mạch',
    ],
    snippetTitle: null,
    snippet: null,
    externalUrl: 'https://hdlbits.01xz.net/',
    downloadUrl: null,
  },
];
