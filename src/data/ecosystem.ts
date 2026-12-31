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
  fullName: 'Tín Aka Dev',
  displayName: 'Tín Aka Dev',
  shortName: 'Tín',
  roleHeadline: 'Vi mạch · Điện tử · Web',
  summary:
    'Mình là Tín - 1 sinh viên của UD UTE, ngoài giờ học mình còn vibecode các sản phẩm mình đã mong ước từ lâu, biến mọi ý tưởng thành hiện thực, trang này mình dùng để đăng các sản phẩm mình làm, tài liệu học tập và các công cụ đã giúp mình phát triển.',
  location: 'Việt Nam',
  major: 'Vi mạch & Điện tử',
  links: {
    zzzstream: 'https://zzzstream.vercel.app',
    tiktok: 'https://www.tiktok.com/@777666zzzst?is_from_webapp=1&sender_device=pc',
    tiktokHandle: '@777666zzzst',
    telegram: 'https://t.me/zzzbyu',
    telegramHandle: '@zzzbyu',
    github: 'https://github.com/zzz76new',
    repo: 'https://github.com/zzz76new/profilevantin',
  },
} as const;

export const ECOSYSTEM_PROJECTS: readonly EcosystemProject[] = [
  {
    id: 'zzzstream',
    slug: 'zzzstream',
    title: 'ZzzStream',
    tagline: 'Web xem phim cá nhân',
    description:
      'Web xem phim cá nhân tự dựng, chạy mượt trên cả điện thoại lẫn máy tính.',
    category: 'Streaming Platform',
    status: 'live',
    badgeLabel: 'Live',
    href: 'https://zzzstream.vercel.app',
    external: true,
    featured: true,
    previewType: 'showcase',
    previewImages: ['/previews/zzz-1.jpg', '/previews/zzz-2.jpg', '/previews/zzz-3.jpg'],
    techStack: ['Next.js', 'TypeScript', 'HLS'],
    highlights: [
      'Gọn nhẹ, ít thao tác thừa khi xem phim',
      'Hiển thị rõ trên màn hình điện thoại và laptop',
      'Tự kiểm tra trạng thái hoạt động định kỳ',
    ],
    roadmap: [
      {
        phase: 'Giai đoạn 1',
        title: 'Giao diện & trình phát chính',
        detail: 'Hoàn thiện trang chủ, tìm kiếm và trải nghiệm xem trên đa thiết bị.',
        status: 'done',
      },
      {
        phase: 'Giai đoạn 2',
        title: 'Theo dõi trạng thái online',
        detail: 'Hiển thị tình trạng máy chủ và tốc độ phản hồi ngay trên trang hub.',
        status: 'done',
      },
      {
        phase: 'Giai đoạn 3',
        title: 'Đồng bộ tủ phim cá nhân',
        detail: 'Lưu danh sách đang xem tiếp giữa các thiết bị.',
        status: 'in_progress',
      },
    ],
  },
  {
    id: 'tiktok-hub',
    slug: 'tiktok-channel',
    title: 'TikTok · Nolovenolife',
    tagline: '@777666zzzst · Short Stories by ZZZ',
    description:
      'Kênh video ngắn kể chuyện dân gian, hồ sơ bí ẩn và cập nhật dự án.',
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
    techStack: ['Video 9:16', 'Short Stories'],
    highlights: [
      'Cập nhật tiến độ các web app nhỏ đang thử nghiệm',
      'Ghi lại quá trình học vi mạch và điện tử',
    ],
    roadmap: [
      {
        phase: 'Hiện tại',
        title: 'Video demo & hậu trường',
        detail: 'Đăng ngắn gọn các sản phẩm mới và thử nghiệm giao diện.',
        status: 'done',
      },
      {
        phase: 'Sắp tới',
        title: 'Chuỗi ghi chú Vi mạch',
        detail: 'Giải thích dễ hiểu vài kiến thức CMOS và mạch số cơ bản.',
        status: 'in_progress',
      },
    ],
  },
];

export const SKILL_MARQUEE_ITEMS: readonly string[] = [
  'CMOS',
  'Verilog',
  'Điện tử số',
  'Next.js',
  'TypeScript',
  'React',
  'Node.js',
  'Three.js',
  'GSAP',
  'Vercel',
];
