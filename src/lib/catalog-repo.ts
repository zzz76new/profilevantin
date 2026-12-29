import { isSafeExternalUrl } from '@/lib/urls';
import {
  ACCOUNT_OFFERS,
  catalogLogo,
  FREE_RESOURCES,
  type AccountCategory,
  type AccountOffer,
  type AccountStatus,
  type FreeResource,
  type ResourceFormat,
  type ResourceKind,
} from '@/data/catalog';
import {
  getSupabaseAdminClient,
  getSupabaseReadClient,
  isMissingTableError,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from '@/lib/supabase-admin';

export type AccountFilter = 'all' | AccountCategory;
export type ResourceFilter = 'all' | ResourceKind;
export type ResourceFormatFilter = 'all' | ResourceFormat;

export interface AccountOfferRow {
  id: string;
  title: string;
  logo: string;
  category: AccountCategory;
  category_label: string;
  status: AccountStatus;
  status_label: string;
  summary: string;
  telegram_prefill: string;
  sort_order: number | null;
}

export interface FreeResourceRow {
  id: string;
  slug: string;
  kind: ResourceKind;
  title: string;
  format: ResourceFormat;
  tag: string;
  summary: string;
  updated_at: string;
  file_size: string | null;
  highlights: string[] | null;
  snippet_title: string | null;
  snippet: string | null;
  external_url: string | null;
  download_url: string | null;
}

export interface CatalogHealth {
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  accountTableReady: boolean;
  resourceTableReady: boolean;
  accountDbCount: number;
  resourceDbCount: number;
}

const CATEGORY_LABELS: Record<AccountCategory, string> = {
  ai: 'AI',
  design: 'Thiết kế',
  study: 'Học tập',
  media: 'Giải trí',
  custom: 'Theo yêu cầu',
};

const STATUS_LABELS: Record<AccountStatus, string> = {
  available: 'Sẵn hàng',
  limited: 'Số lượng ít',
  contact: 'Liên hệ',
};

function normalizeText(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function slugifyCatalogId(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function mapRowToAccount(row: AccountOfferRow): AccountOffer {
  return {
    id: row.id,
    title: row.title,
    logo: catalogLogo(row.logo),
    category: row.category,
    categoryLabel: row.category_label || CATEGORY_LABELS[row.category],
    status: row.status,
    statusLabel: row.status_label || STATUS_LABELS[row.status],
    summary: row.summary,
    telegramPrefill: row.telegram_prefill,
  };
}

function mapRowToResource(row: FreeResourceRow): FreeResource {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: row.title,
    format: row.format,
    tag: row.tag,
    summary: row.summary,
    updatedAt: row.updated_at,
    fileSize: row.file_size,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    snippetTitle: row.snippet_title,
    snippet: row.snippet,
    externalUrl: isSafeExternalUrl(row.external_url) ? row.external_url : null,
    downloadUrl: isSafeExternalUrl(row.download_url) ? row.download_url : null,
  };
}

export function getAccountLabels(category: AccountCategory, status: AccountStatus) {
  return {
    categoryLabel: CATEGORY_LABELS[category],
    statusLabel: STATUS_LABELS[status],
  };
}

export async function getCatalogHealth(includeDetails = true): Promise<CatalogHealth> {
  const configured = isSupabaseConfigured();
  const adminConfigured = isSupabaseAdminConfigured();

  if (!configured || !includeDetails) {
    return {
      supabaseConfigured: configured,
      supabaseAdminConfigured: false,
      accountTableReady: false,
      resourceTableReady: false,
      accountDbCount: 0,
      resourceDbCount: 0,
    };
  }

  const client = getSupabaseReadClient();
  if (!client) {
    return {
      supabaseConfigured: false,
      supabaseAdminConfigured: false,
      accountTableReady: false,
      resourceTableReady: false,
      accountDbCount: 0,
      resourceDbCount: 0,
    };
  }

  const [accProbe, resProbe, accCountRes, resCountRes] = await Promise.all([
    client.from('account_offers').select('id').limit(1),
    client.from('free_resources').select('id').limit(1),
    client.from('account_offers').select('id', { count: 'exact', head: true }),
    client.from('free_resources').select('id', { count: 'exact', head: true }),
  ]);

  const accountTableReady = !accProbe.error;
  const resourceTableReady = !resProbe.error;

  return {
    supabaseConfigured: true,
    supabaseAdminConfigured: adminConfigured,
    accountTableReady,
    resourceTableReady,
    accountDbCount: accountTableReady ? (accCountRes.count ?? 0) : 0,
    resourceDbCount: resourceTableReady ? (resCountRes.count ?? 0) : 0,
  };
}

/**
 * Đọc danh sách tài khoản từ Supabase (nếu đã cấu hình & đã có bảng có dữ liệu).
 * Tự fallback về dữ liệu mặc định trong src/data/catalog.ts nếu local chưa nối DB hoặc chưa tạo bảng.
 */
export async function getAccountOffers(category: AccountFilter = 'all'): Promise<AccountOffer[]> {
  const client = getSupabaseReadClient();
  if (client) {
    try {
      let query = client
        .from('account_offers')
        .select('id,title,logo,category,category_label,status,status_label,summary,telegram_prefill,sort_order')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (category !== 'all') {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        if (data.length > 0 || category !== 'all') {
          return (data as AccountOfferRow[]).map(mapRowToAccount);
        }
        // Bảng đã tạo nhưng còn rỗng -> kiểm tra tổng thể nếu rỗng thì fallback để web không bị trống
        return [...ACCOUNT_OFFERS];
      }
      if (error && !isMissingTableError(error)) {
        console.error('[catalog-repo] Supabase account_offers read error:', error.code);
      }
    } catch {
      // Fallback an toàn về dữ liệu tĩnh
    }
  }

  if (category === 'all') return [...ACCOUNT_OFFERS];
  return ACCOUNT_OFFERS.filter((item) => item.category === category);
}

/**
 * Đọc danh sách tài nguyên miễn phí từ Supabase (kèm fallback tĩnh an toàn).
 */
export async function getFreeResources(
  kind: ResourceFilter = 'all',
  query = '',
  format: ResourceFormatFilter = 'all'
): Promise<FreeResource[]> {
  let items: FreeResource[] | null = null;
  const client = getSupabaseReadClient();

  if (client) {
    try {
      let dbQuery = client
        .from('free_resources')
        .select(
          'id,slug,kind,title,format,tag,summary,updated_at,file_size,highlights,snippet_title,snippet,external_url,download_url'
        )
        .order('created_at', { ascending: false });

      if (kind !== 'all') {
        dbQuery = dbQuery.eq('kind', kind);
      }
      if (format !== 'all') {
        dbQuery = dbQuery.eq('format', format);
      }

      const { data, error } = await dbQuery;
      if (!error && Array.isArray(data)) {
        const mapped = (data as FreeResourceRow[]).map(mapRowToResource);
        if (mapped.length > 0 || kind !== 'all' || format !== 'all') {
          items = mapped;
        } else {
          items = [...FREE_RESOURCES];
        }
      } else if (error && !isMissingTableError(error)) {
        console.error('[catalog-repo] Supabase free_resources read error:', error.code);
      }
    } catch {
      // Fallback an toàn về dữ liệu tĩnh
    }
  }

  if (!items) {
    items = kind === 'all' ? [...FREE_RESOURCES] : FREE_RESOURCES.filter((r) => r.kind === kind);
    if (format !== 'all') {
      items = items.filter((r) => r.format === format);
    }
  }

  const q = normalizeText(query);
  if (!q) return items;

  return items.filter((r) => {
    const haystack = normalizeText(
      [r.title, r.summary, r.tag, r.format, ...r.highlights].join(' ')
    );
    return haystack.includes(q);
  });
}

// ------------------------------------------------------------------
// Admin DB Operations (service_role only)
// ------------------------------------------------------------------

export async function listAdminAccounts(): Promise<{ rows: AccountOffer[]; fromDb: boolean; tableMissing: boolean }> {
  const admin = getSupabaseAdminClient();
  if (!admin) return { rows: [...ACCOUNT_OFFERS], fromDb: false, tableMissing: false };

  const { data, error } = await admin
    .from('account_offers')
    .select('id,title,logo,category,category_label,status,status_label,summary,telegram_prefill,sort_order')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { rows: [], fromDb: true, tableMissing: true };
    throw error;
  }
  return { rows: ((data ?? []) as AccountOfferRow[]).map(mapRowToAccount), fromDb: true, tableMissing: false };
}

export async function listAdminResources(): Promise<{ rows: FreeResource[]; fromDb: boolean; tableMissing: boolean }> {
  const admin = getSupabaseAdminClient();
  if (!admin) return { rows: [...FREE_RESOURCES], fromDb: false, tableMissing: false };

  const { data, error } = await admin
    .from('free_resources')
    .select(
      'id,slug,kind,title,format,tag,summary,updated_at,file_size,highlights,snippet_title,snippet,external_url,download_url'
    )
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return { rows: [], fromDb: true, tableMissing: true };
    throw error;
  }
  return { rows: ((data ?? []) as FreeResourceRow[]).map(mapRowToResource), fromDb: true, tableMissing: false };
}

export async function upsertAccountOffer(offer: AccountOffer, sortOrder = 0): Promise<AccountOffer> {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const payload: AccountOfferRow = {
    id: offer.id,
    title: offer.title,
    logo: offer.logo,
    category: offer.category,
    category_label: offer.categoryLabel,
    status: offer.status,
    status_label: offer.statusLabel,
    summary: offer.summary,
    telegram_prefill: offer.telegramPrefill,
    sort_order: sortOrder,
  };

  const { data, error } = await admin
    .from('account_offers')
    .upsert(payload, { onConflict: 'id' })
    .select('id,title,logo,category,category_label,status,status_label,summary,telegram_prefill,sort_order')
    .single();

  if (error) throw error;
  return mapRowToAccount(data as AccountOfferRow);
}

export async function deleteAccountOffer(id: string): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const { error } = await admin.from('account_offers').delete().eq('id', id);
  if (error) throw error;
}

export async function upsertFreeResource(resource: FreeResource): Promise<FreeResource> {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const payload: FreeResourceRow = {
    id: resource.id,
    slug: resource.slug,
    kind: resource.kind,
    title: resource.title,
    format: resource.format,
    tag: resource.tag,
    summary: resource.summary,
    updated_at: resource.updatedAt,
    file_size: resource.fileSize ?? null,
    highlights: resource.highlights ?? [],
    snippet_title: resource.snippetTitle ?? null,
    snippet: resource.snippet ?? null,
    external_url: resource.externalUrl ?? null,
    download_url: resource.downloadUrl ?? null,
  };

  const { data, error } = await admin
    .from('free_resources')
    .upsert(payload, { onConflict: 'id' })
    .select(
      'id,slug,kind,title,format,tag,summary,updated_at,file_size,highlights,snippet_title,snippet,external_url,download_url'
    )
    .single();

  if (error) throw error;
  return mapRowToResource(data as FreeResourceRow);
}

export async function deleteFreeResource(id: string): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const { error } = await admin.from('free_resources').delete().eq('id', id);
  if (error) throw error;
}

export async function seedDefaultCatalogToSupabase(): Promise<{
  accountsSeeded: number;
  resourcesSeeded: number;
}> {
  const admin = getSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_NOT_CONFIGURED');

  const accountRows: AccountOfferRow[] = ACCOUNT_OFFERS.map((offer, idx) => ({
    id: offer.id,
    title: offer.title,
    logo: offer.logo,
    category: offer.category,
    category_label: offer.categoryLabel,
    status: offer.status,
    status_label: offer.statusLabel,
    summary: offer.summary,
    telegram_prefill: offer.telegramPrefill,
    sort_order: idx,
  }));

  const resourceRows: FreeResourceRow[] = FREE_RESOURCES.map((res) => ({
    id: res.id,
    slug: res.slug,
    kind: res.kind,
    title: res.title,
    format: res.format,
    tag: res.tag,
    summary: res.summary,
    updated_at: res.updatedAt,
    file_size: res.fileSize ?? null,
    highlights: res.highlights ?? [],
    snippet_title: res.snippetTitle ?? null,
    snippet: res.snippet ?? null,
    external_url: res.externalUrl ?? null,
    download_url: res.downloadUrl ?? null,
  }));

  const { error: accErr } = await admin
    .from('account_offers')
    .upsert(accountRows, { onConflict: 'id' });
  if (accErr) throw accErr;

  const { error: resErr } = await admin
    .from('free_resources')
    .upsert(resourceRows, { onConflict: 'id' });
  if (resErr) throw resErr;

  return {
    accountsSeeded: accountRows.length,
    resourcesSeeded: resourceRows.length,
  };
}
