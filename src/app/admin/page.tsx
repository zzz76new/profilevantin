import type { Metadata } from 'next';
import { isAdminAuthConfigured, isServerAdminAuthenticated } from '@/lib/admin-auth';
import {
  getCatalogHealth,
  listAdminAccounts,
  listAdminResources,
} from '@/lib/catalog-repo';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản trị nội dung',
  description: 'Quản lý tài nguyên miễn phí và danh sách tài khoản trực tiếp qua Supabase.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const authConfigured = isAdminAuthConfigured();
  const authenticated = authConfigured ? await isServerAdminAuthenticated() : false;
  const health = await getCatalogHealth();

  let initialAccounts: Awaited<ReturnType<typeof listAdminAccounts>>['rows'] = [];
  let initialResources: Awaited<ReturnType<typeof listAdminResources>>['rows'] = [];

  if (authenticated) {
    const [accRes, resRes] = await Promise.all([
      listAdminAccounts().catch(() => ({ rows: [], fromDb: true, tableMissing: true })),
      listAdminResources().catch(() => ({ rows: [], fromDb: true, tableMissing: true })),
    ]);
    initialAccounts = accRes.rows;
    initialResources = resRes.rows;
  }

  return (
    <AdminDashboardClient
      initialAuthConfigured={authConfigured}
      initialAuthenticated={authenticated}
      initialHealth={health}
      initialAccounts={initialAccounts}
      initialResources={initialResources}
    />
  );
}
