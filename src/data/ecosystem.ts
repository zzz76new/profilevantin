export type ProjectStatus = 'live' | 'active' | 'coming_soon';

export type EcosystemCategory =
  | 'Streaming Platform'
  | 'Creator Channel'
  | 'Semiconductor Docs'
  | 'Electronics Toolkit'
  | 'Engineering Notes'
  | 'System Telemetry';

export type RoadmapPhaseStatus = 'done' | 'in_progress' | 'planned';

export interface RoadmapStep {
  phase: string;
  title: string;
  detail: string;
  status: RoadmapPhaseStatus;
}

export interface EcosystemProject {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: EcosystemCategory;
  status: ProjectStatus;
  badgeLabel: string;
  href: string | null;
  external: boolean;
  featured: boolean;
  previewType: 'showcase' | 'tiktok-stack' | 'blueprint';
  blueprintVariant?: 'wafer' | 'circuit' | 'notes' | 'telemetry';
  previewImages: string[];
  techStack: string[];
  highlights: string[];
  roadmap: RoadmapStep[];
  eta?: string;
}

export const OWNER_PROFILE = {
  fullName: 'Đinh Văn Tín',
  displayName: 'Văn Tín',
  shortName: 'Tín',
  roleHeadline: 'Vi mạch Bán dẫn, Điện tử & Kỹ thuật Phần mềm',
  summary:
    'Sinh viên chuyên ngành Công nghệ Vi mạch Bán dẫn & Điện tử, đồng thời xây dựng các sản phẩm web tối giản, tốc độ cao và chuẩn bảo mật.',
  location: 'Việt Nam',
  links: {
    zzzstream: 'https://zzzstream.vercel.app',
    tiktok: 'https://www.tiktok.com/@777666zzzst?is_from_webapp=1&sender_device=pc',
    tiktokHandle: '@777666zzzst',
    github: 'https://github.com/zzz76new',
    repo: 'https://github.com/zzz76new/profilevantin',
  },
} as const;

export const ECOSYSTEM_PROJECTS: readonly EcosystemProject[] = [
  {
    id: 'zzzstream',
    slug: 'zzzstream',
    title: 'ZzzStream',
    tagline: 'Nền tảng xem phim trực tuyến cá nhân',
    description:
      'Ứng dụng xem phim tối ưu trải nghiệm đa thiết bị từ Laptop đến Điện thoại: giao diện rạp chiếu tối giản, tốc độ phản hồi nhanh và kiểm tra trạng thái hoạt động trực tiếp từ Backend.',
    category: 'Streaming Platform',
    status: 'live',
    badgeLabel: 'Live',
    href: 'https://zzzstream.vercel.app',
    external: true,
    featured: true,
    previewType: 'showcase',
    previewImages: ['/previews/zzz-1.jpg', '/previews/zzz-2.jpg', '/previews/zzz-3.jpg'],
    techStack: ['Next.js', 'TypeScript', 'Vercel Edge', 'HLS Streaming'],
    highlights: [
      'Ping trạng thái & độ trễ thực từ endpoint /api/status',
      'Tối ưu bố cục rạp phim trên cả màn hình rộng và di động',
      'Hỗ trợ xem nhanh, lọc nội dung và lưu tiến độ mượt mà',
    ],
    roadmap: [
      {
        phase: 'Giai đoạn 01',
        title: 'Trình phát & Giao diện lõi',
        detail: 'Hoàn thiện trải nghiệm xem phim tối giản, phản hồi nhanh trên điện thoại và laptop.',
        status: 'done',
      },
      {
        phase: 'Giai đoạn 02',
        title: 'Giám sát Edge Uptime',
        detail: 'Tích hợp health probe chống SSRF và cache 60s trên trang hub.',
        status: 'done',
      },
      {
        phase: 'Giai đoạn 03',
        title: 'Đồng bộ tủ phim cá nhân',
        detail: 'Mở rộng đồng bộ danh sách xem tiếp và gợi ý cá nhân hóa.',
        status: 'in_progress',
      },
    ],
  },
  {
    id: 'tiktok-hub',
    slug: 'tiktok-channel',
    title: 'TikTok',
    tagline: '@777666zzzst — Video & nhật ký dự án',
    description:
      'Kênh chia sẻ nội dung ngắn, thử nghiệm sản phẩm mới, hậu trường xây dựng web và góc nhìn học tập kỹ thuật mỗi tuần.',
    category: 'Creator Channel',
    status: 'active',
    badgeLabel: 'Active',
    href: 'https://www.tiktok.com/@777666zzzst?is_from_webapp=1&sender_device=pc',
    external: true,
    featured: true,
    previewType: 'tiktok-stack',
    previewImages: [
      '/previews/tiktok-1.jpg',
      '/previews/tiktok-2.jpg',
      '/previews/tiktok-3.jpg',
    ],
    techStack: ['Short-form 9:16', 'Product Demos', 'Tech Notes'],
    highlights: [
      'Cập nhật tiến độ các công cụ và web app đang xây dựng',
      'Chia sẻ góc nhìn ngắn gọn, dễ tiếp cận cho sinh viên kỹ thuật',
      'Kết nối trực tiếp với cộng đồng theo dõi dự án',
    ],
    roadmap: [
      {
        phase: 'Hiện tại',
        title: 'Chuỗi video dự án & thử nghiệm',
        detail: 'Đăng tải đều đặn video demo tính năng, mẹo công nghệ và hậu trường dựng app.',
        status: 'done',
      },
      {
        phase: 'Sắp tới',
        title: 'Series Vi mạch & Phần mềm',
        detail: 'Giải thích ngắn gọn nguyên lý mạch điện tử, CMOS và cách kết hợp với phần mềm.',
        status: 'in_progress',
      },
    ],
  },
  {
    id: 'siliconlab-docs',
    slug: 'siliconlab-docs',
    title: 'SiliconLab Docs',
    tagline: 'Kho tài liệu Vi mạch CMOS & Thiết kế số',
    description:
      'Không gian tra cứu có hệ thống về logic số, layout CMOS cơ bản, timing analysis và ghi chú thực hành môn học bán dẫn.',
    category: 'Semiconductor Docs',
    status: 'coming_soon',
    badgeLabel: 'Đang phát triển',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'wafer',
    previewImages: ['/previews/siliconlab.jpg'],
    techStack: ['MDX', 'Verilog Notes', 'SVG Diagrams', 'Next.js'],
    highlights: [
      'Sơ đồ logic & layout vector sắc nét ở mọi mức zoom',
      'Tìm kiếm tức thì theo từ khóa mạch và công thức',
      'Ghi chú thực hành mô phỏng được biên soạn ngắn gọn',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Chuẩn hóa cấu trúc tài liệu MDX',
        detail: 'Thiết kế khung bài học theo chủ đề Logic Số, CMOS, và IC Design Flow.',
        status: 'in_progress',
      },
      {
        phase: 'Mốc 2',
        title: 'Sơ đồ tương tác & tìm kiếm',
        detail: 'Thêm diagram cổng logic và bộ chỉ mục tìm kiếm nhanh client-side.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Xuất bản công khai',
        detail: 'Gắn trực tiếp vào Ecosystem Hub để sinh viên cùng tra cứu.',
        status: 'planned',
      },
    ],
    eta: 'Dự kiến Q1 2027',
  },
  {
    id: 'circuitkit-web',
    slug: 'circuitkit-web',
    title: 'CircuitKit Web',
    tagline: 'Bộ công cụ tính toán Điện tử trực tuyến',
    description:
      'Tập hợp các máy tính nhỏ chạy ngay trên trình duyệt: bộ lọc RC/RLC, mã vạch điện trở, cầu phân áp, ước lượng công suất và chuyển đổi cơ số.',
    category: 'Electronics Toolkit',
    status: 'coming_soon',
    badgeLabel: 'Đang phát triển',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'circuit',
    previewImages: ['/previews/circuitkit.jpg'],
    techStack: ['TypeScript', 'Web Workers', 'SVG Plots', 'PWA'],
    highlights: [
      'Chạy 100% offline-ready ngay trên điện thoại trong phòng lab',
      'Đồ thị đáp ứng tần số Bode chính xác và tối giản',
      'Không quảng cáo, thao tác một tay cực nhanh',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Bộ lõi tính toán chính xác',
        detail: 'Hoàn thiện module tính RLC, RC, LED resistor, voltage divider và unit tests.',
        status: 'in_progress',
      },
      {
        phase: 'Mốc 2',
        title: 'Giao diện đồ thị trực quan',
        detail: 'Vẽ đường cong đáp ứng tần số và bảng tra chuẩn E12/E24.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Cài đặt như PWA',
        detail: 'Hỗ trợ mở offline trên điện thoại khi thực hành điện tử.',
        status: 'planned',
      },
    ],
    eta: 'Dự kiến Q2 2027',
  },
  {
    id: 'zzznotes',
    slug: 'zzznotes',
    title: 'ZzzNotes',
    tagline: 'Nhật ký kỹ thuật & bài viết chuyên sâu',
    description:
      'Blog cá nhân ghi lại quá trình học từ bán dẫn đến kiến trúc web hiện đại, bảo mật ứng dụng OWASP và những bài học tối ưu thực tế.',
    category: 'Engineering Notes',
    status: 'coming_soon',
    badgeLabel: 'Sắp ra mắt',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'notes',
    previewImages: ['/previews/zzznotes.jpg'],
    techStack: ['RSC', 'Markdown', 'Syntax Prism', 'RSS'],
    highlights: [
      'Tập trung hoàn toàn vào khả năng đọc rõ ràng, độ tương phản chuẩn',
      'Mục lục tự động và ước lượng thời gian đọc',
      'Hỗ trợ chia sẻ nhanh từng đoạn kỹ thuật',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Hệ thống Typography đọc dài',
        detail: 'Tối ưu khoảng dòng, khối code JetBrains Mono và callout kỹ thuật.',
        status: 'planned',
      },
      {
        phase: 'Mốc 2',
        title: 'Tích hợp CMS / Repository',
        detail: 'Quản lý bài viết qua Git hoặc Supabase mà không thay đổi frontend.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Ra mắt loạt bài đầu tiên',
        detail: 'Kỹ thuật Liquid Glass hiệu năng cao, OWASP cho Next.js và ghi chú bán dẫn.',
        status: 'planned',
      },
    ],
    eta: 'Dự kiến Q2 2027',
  },
  {
    id: 'edge-telemetry',
    slug: 'edge-telemetry',
    title: 'Edge Telemetry',
    tagline: 'Bảng giám sát dịch vụ & thiết bị cá nhân',
    description:
      'Trung tâm theo dõi uptime, độ trễ API, tình trạng các dự án web và kết nối dữ liệu cảm biến phần cứng nhỏ theo thời gian thực.',
    category: 'System Telemetry',
    status: 'coming_soon',
    badgeLabel: 'Sắp ra mắt',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'telemetry',
    previewImages: ['/previews/telemetry.jpg'],
    techStack: ['Edge API', 'Upstash Redis', 'Webhooks', 'Recharts'],
    highlights: [
      'Theo dõi tập trung toàn bộ dịch vụ trong hệ sinh thái cá nhân',
      'Cảnh báo tức thì qua Telegram Bot khi dịch vụ gián đoạn',
      'Kiến trúc sẵn sàng mở rộng kết nối ESP32 / MQTT',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Collector & lịch sử ping',
        detail: 'Lưu mẫu latency theo khung thời gian từ allowlist an toàn.',
        status: 'planned',
      },
      {
        phase: 'Mốc 2',
        title: 'Cảnh báo tự động',
        detail: 'Kết nối bot thông báo khi downtime vượt ngưỡng cấu hình.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Dashboard công khai gọn nhẹ',
        detail: 'Hiển thị biểu đồ uptime 30 ngày cho người dùng xem nhanh.',
        status: 'planned',
      },
    ],
    eta: 'Dự kiến Q3 2027',
  },
];

export const SKILL_MARQUEE_ITEMS: readonly string[] = [
  'CMOS & Vi mạch số',
  'Thiết kế Điện tử',
  'Verilog / RTL',
  'Next.js 15 App Router',
  'React 19',
  'TypeScript Strict',
  'GSAP & Motion',
  'Three.js / WebGL',
  'Node.js & REST APIs',
  'OWASP AppSec',
  'Zod Validation',
  'Vercel Edge',
];
