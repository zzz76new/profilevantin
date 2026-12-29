import type { Metadata } from 'next';
import { getAccountOffers, getFreeResources } from '@/lib/catalog-repo';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản trị nội dung',
  description: 'Khung nhập liệu chuẩn định dạng cho tài nguyên miễn phí và danh sách tài khoản.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const [offers, resources] = await Promise.all([
    getAccountOffers('all'),
    getFreeResources('all'),
  ]);

  return (
    <AdminDashboardClient
      existingAccountCount={offers.length}
      existingResourceCount={resources.length}
    />
  );
}
