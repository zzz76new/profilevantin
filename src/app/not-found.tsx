import type { Metadata } from 'next';
import { VoidWakeNotFound } from '@/components/pages/VoidWakeNotFound';

export const metadata: Metadata = {
  title: '404 — Không tìm thấy trang',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <VoidWakeNotFound />;
}
