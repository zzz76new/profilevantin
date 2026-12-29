import type { Metadata } from 'next';
import { getAccountOffers } from '@/lib/catalog-repo';
import { getZzzStreamStatus } from '@/lib/status-service';
import { SiteShell } from '@/components/layout/SiteShell';
import { AccountStoreSection } from '@/components/sections/AccountStoreSection';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Các loại tài khoản',
  description:
    'Danh sách các loại tài khoản AI, thiết kế, học tập và giải trí phổ biến — liên hệ báo giá trực tiếp qua Telegram @zzzbyu.',
};

export default async function AccountsPage() {
  const [offers, status] = await Promise.all([
    getAccountOffers('all'),
    getZzzStreamStatus().catch(() => null),
  ]);

  return (
    <SiteShell zzzOnline={status ? status.status === 'online' : null}>
      <AccountStoreSection offers={offers} isStandalonePage />
    </SiteShell>
  );
}
