import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

/**
 * Bắt mọi đường dẫn không tồn tại ở chế độ dynamic để Next.js 15 luôn tiêm đúng CSP nonce
 * từ middleware.ts vào HTML trang 404 Void Wake (tránh trang static /_not-found thiếu nonce).
 */
export default function CatchAllNotFoundPage() {
  notFound();
}
