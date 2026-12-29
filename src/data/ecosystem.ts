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
    'Sinh viên Công nghệ Vi mạch Bán dẫn & Điện tử. Làm web cá nhân, nội dung ngắn và chia sẻ công cụ học tập.',
  location: 'Việt Nam',
  major: 'Công nghệ Vi mạch Bán dẫn & Điện tử',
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
  {
    id: 'siliconlab-docs',
    slug: 'siliconlab-docs',
    title: 'SiliconLab Docs',
    tagline: 'Ghi chú môn Vi mạch CMOS, thiết kế số và vài sơ đồ tự vẽ lại cho dễ nhớ.',
    description:
      'Nơi gom lại tài liệu logic số, layout CMOS cơ bản, timing và bài tập thực hành môn bán dẫn để tra cứu nhanh.',
    category: 'Semiconductor Docs',
    status: 'coming_soon',
    badgeLabel: 'Đang làm',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'wafer',
    previewImages: ['/previews/siliconlab.jpg'],
    techStack: ['MDX', 'Verilog', 'Next.js'],
    highlights: [
      'Sơ đồ logic sạch, dễ xem trên điện thoại',
      'Tìm nhanh công thức và khái niệm khi ôn tập',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Gom ghi chú môn học',
        detail: 'Sắp xếp lại ghi chú Logic Số, CMOS và quy trình thiết kế IC.',
        status: 'in_progress',
      },
      {
        phase: 'Mốc 2',
        title: 'Vẽ lại sơ đồ & thêm tìm kiếm',
        detail: 'Chuyển các hình minh họa quan trọng sang vector sắc nét.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Mở công khai',
        detail: 'Gắn thẳng vào trang này để bạn bè cùng xem.',
        status: 'planned',
      },
    ],
    eta: 'Q1 2027',
  },
  {
    id: 'circuitkit-web',
    slug: 'circuitkit-web',
    title: 'CircuitKit Web',
    tagline: 'Máy tính nhỏ cho mạch RC/RLC, mã vạch điện trở và cầu phân áp dùng nhanh trong lab.',
    description:
      'Tập hợp mấy công cụ tính nhanh chạy ngay trên trình duyệt, không quảng cáo, mở điện thoại lên bấm là ra kết quả.',
    category: 'Electronics Toolkit',
    status: 'coming_soon',
    badgeLabel: 'Đang làm',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'circuit',
    previewImages: ['/previews/circuitkit.jpg'],
    techStack: ['TypeScript', 'PWA'],
    highlights: [
      'Dùng nhanh ngay cả khi phòng lab sóng yếu',
      'Tra chuẩn E12/E24 và ước lượng tần số cắt',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Hoàn thiện các công thức lõi',
        detail: 'RC, RLC, cầu phân áp và điện trở hạn dòng cho LED.',
        status: 'in_progress',
      },
      {
        phase: 'Mốc 2',
        title: 'Đồ thị đáp ứng tần số',
        detail: 'Vẽ đường cong Bode đơn giản dễ đọc.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Hỗ trợ mở offline',
        detail: 'Lưu trên màn hình chính điện thoại như app nhỏ.',
        status: 'planned',
      },
    ],
    eta: 'Q2 2027',
  },
  {
    id: 'zzznotes',
    slug: 'zzznotes',
    title: 'ZzzNotes',
    tagline: 'Nơi lưu lại các ghi chú kỹ thuật, lỗi hay gặp khi code và chuyện làm phần cứng.',
    description:
      'Một góc viết ngắn, dễ đọc để lưu lại những gì đã học được thay vì để trôi mất trong tin nhắn hay bookmark.',
    category: 'Engineering Notes',
    status: 'coming_soon',
    badgeLabel: 'Sắp ra mắt',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'notes',
    previewImages: ['/previews/zzznotes.jpg'],
    techStack: ['Markdown', 'Next.js'],
    highlights: [
      'Bố cục sạch, dễ đọc trên màn hình nhỏ',
      'Ghi nhanh các lỗi thực tế và cách xử lý',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Khung đọc bài viết',
        detail: 'Chỉnh cỡ chữ, khoảng dòng và khối code gọn gàng.',
        status: 'planned',
      },
      {
        phase: 'Mốc 2',
        title: 'Lưu bài bằng Markdown',
        detail: 'Viết trực tiếp từ Git cho tiện cập nhật.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Đăng loạt bài đầu tiên',
        detail: 'Tổng hợp kinh nghiệm làm ZzzStream và học vi mạch.',
        status: 'planned',
      },
    ],
    eta: 'Q2 2027',
  },
  {
    id: 'edge-telemetry',
    slug: 'edge-telemetry',
    title: 'Edge Telemetry',
    tagline: 'Trang theo dõi trạng thái các web cá nhân và thử nghiệm đọc dữ liệu cảm biến ESP32.',
    description:
      'Bảng theo dõi đơn giản để biết web có bị chậm hay sập không, đồng thời thử kết nối dữ liệu từ vài mạch phần cứng nhỏ.',
    category: 'System Telemetry',
    status: 'coming_soon',
    badgeLabel: 'Sắp ra mắt',
    href: null,
    external: false,
    featured: false,
    previewType: 'blueprint',
    blueprintVariant: 'telemetry',
    previewImages: ['/previews/telemetry.jpg'],
    techStack: ['Edge API', 'ESP32'],
    highlights: [
      'Xem nhanh thời gian phản hồi của các dịch vụ đang chạy',
      'Thử gửi cảnh báo về Telegram khi mất kết nối',
    ],
    roadmap: [
      {
        phase: 'Mốc 1',
        title: 'Lưu lịch sử phản hồi',
        detail: 'Ghi nhận mẫu latency gần nhất của các trang cá nhân.',
        status: 'planned',
      },
      {
        phase: 'Mốc 2',
        title: 'Thông báo Telegram',
        detail: 'Gửi tin báo khi có dịch vụ ngừng phản hồi.',
        status: 'planned',
      },
      {
        phase: 'Mốc 3',
        title: 'Thử nghiệm kết nối ESP32',
        detail: 'Đọc vài thông số nhiệt độ / độ ẩm phòng học.',
        status: 'planned',
      },
    ],
    eta: 'Q3 2027',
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
