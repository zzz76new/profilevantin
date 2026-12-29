'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ShoppingBag,
  Database,
  Plus,
  Copy,
  Check,
  Download,
  Trash2,
  ArrowUpRight,
  ExternalLink,
  Lock,
  LogOut,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UploadCloud,
} from 'lucide-react';
import {
  AVAILABLE_APP_LOGOS,
  RESOURCE_FORMATS,
  RESOURCE_FORMAT_META,
  TELEGRAM_STORE_CONTACT,
  type AccountCategory,
  type AccountOffer,
  type AccountStatus,
  type FreeResource,
  type ResourceFormat,
  type ResourceKind,
} from '@/data/catalog';
import type { CatalogHealth } from '@/lib/catalog-repo';
import { useSound } from '@/components/providers/SoundProvider';
import { cn } from '@/lib/utils';

type AdminTab = 'resources' | 'accounts' | 'schema';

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

function slugify(value: string): string {
  return value
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const SUPABASE_SCHEMA_SQL = `-- Schema cho Supabase / PostgreSQL (My Web Portfolio-ZZZ)
-- Chạy một lần trong Supabase Dashboard -> SQL Editor

create table if not exists public.account_offers (
  id text primary key,
  title text not null,
  logo text not null,
  category text not null check (category in ('ai','design','study','media','custom')),
  category_label text not null,
  status text not null default 'available' check (status in ('available','limited','contact')),
  status_label text not null,
  summary text not null,
  telegram_prefill text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.free_resources (
  id text primary key,
  slug text unique not null,
  kind text not null check (kind in ('skill','academic','link')),
  title text not null,
  format text not null check (format in ('LINK','SKILL','PDF','DOCX','PPTX','TXT','APK','EXE','ZIP')),
  tag text not null,
  summary text not null,
  updated_at text not null,
  file_size text,
  highlights jsonb not null default '[]'::jsonb,
  snippet_title text,
  snippet text,
  external_url text,
  download_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_account_offers_category_sort
  on public.account_offers (category, sort_order, created_at desc);

create index if not exists idx_free_resources_kind_format
  on public.free_resources (kind, format, created_at desc);

alter table public.account_offers enable row level security;
alter table public.free_resources enable row level security;

drop policy if exists "Public read account_offers" on public.account_offers;
create policy "Public read account_offers"
  on public.account_offers for select to anon, authenticated using (true);

drop policy if exists "Public read free_resources" on public.free_resources;
create policy "Public read free_resources"
  on public.free_resources for select to anon, authenticated using (true);`;

interface AdminDashboardClientProps {
  initialAuthConfigured: boolean;
  initialAuthenticated: boolean;
  initialHealth: CatalogHealth;
  initialAccounts: AccountOffer[];
  initialResources: FreeResource[];
}

interface Notice {
  type: 'success' | 'error';
  text: string;
}

export function AdminDashboardClient({
  initialAuthConfigured,
  initialAuthenticated,
  initialHealth,
  initialAccounts,
  initialResources,
}: AdminDashboardClientProps) {
  const [authConfigured, setAuthConfigured] = useState(initialAuthConfigured);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [health, setHealth] = useState<CatalogHealth>(initialHealth);
  const [accounts, setAccounts] = useState<AccountOffer[]>(initialAccounts);
  const [resources, setResources] = useState<FreeResource[]>(initialResources);
  const [tab, setTab] = useState<AdminTab>(
    initialHealth.supabaseConfigured && (!initialHealth.accountTableReady || !initialHealth.resourceTableReady)
      ? 'schema'
      : 'resources'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  // Login form state
  const [passcode, setPasscode] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Resource form state
  const [resKind, setResKind] = useState<ResourceKind>('academic');
  const [resFormat, setResFormat] = useState<ResourceFormat>('PDF');
  const [resTitle, setResTitle] = useState('');
  const [resTag, setResTag] = useState('');
  const [resSummary, setResSummary] = useState('');
  const [resFileSize, setResFileSize] = useState('');
  const [resExternalUrl, setResExternalUrl] = useState('');
  const [resDownloadUrl, setResDownloadUrl] = useState('');
  const [resHighlightsText, setResHighlightsText] = useState('');
  const [resSnippetTitle, setResSnippetTitle] = useState('');
  const [resSnippet, setResSnippet] = useState('');

  // Account form state
  const [accTitle, setAccTitle] = useState('');
  const [accLogo, setAccLogo] = useState<string>(AVAILABLE_APP_LOGOS[0].src);
  const [accCategory, setAccCategory] = useState<AccountCategory>('ai');
  const [accStatus, setAccStatus] = useState<AccountStatus>('available');
  const [accSummary, setAccSummary] = useState('');
  const [accPrefill, setAccPrefill] = useState('');

  const { play } = useSound();

  const tablesReady = health.accountTableReady && health.resourceTableReady;

  const resourcePreview = useMemo<FreeResource>(() => {
    const cleanTitle = resTitle.trim() || 'Tên tài liệu / liên kết';
    const slug = slugify(cleanTitle) || 'tai-nguyen-moi';
    const now = new Date();
    const updatedAt = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    return {
      id: `${resKind}-${slug}`,
      slug,
      kind: resKind,
      title: cleanTitle,
      format: resFormat,
      tag: resTag.trim() || 'Chung',
      summary: resSummary.trim() || 'Mô tả ngắn gọn công dụng hoặc nội dung chính của tài nguyên.',
      updatedAt,
      fileSize: resFileSize.trim() || null,
      highlights: resHighlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      snippetTitle: resSnippetTitle.trim() || null,
      snippet: resSnippet.trim() || null,
      externalUrl: resExternalUrl.trim() || null,
      downloadUrl: resDownloadUrl.trim() || null,
    };
  }, [
    resKind,
    resFormat,
    resTitle,
    resTag,
    resSummary,
    resFileSize,
    resExternalUrl,
    resDownloadUrl,
    resHighlightsText,
    resSnippetTitle,
    resSnippet,
  ]);

  const accountPreview = useMemo<AccountOffer>(() => {
    const cleanTitle = accTitle.trim() || 'Tên gói tài khoản';
    const id = slugify(cleanTitle) || 'goi-moi';
    return {
      id,
      title: cleanTitle,
      logo: accLogo || '/logos/telegram.svg',
      category: accCategory,
      categoryLabel: CATEGORY_LABELS[accCategory],
      status: accStatus,
      statusLabel: STATUS_LABELS[accStatus],
      summary: accSummary.trim() || 'Công dụng chính của ứng dụng này trong 1 câu ngắn.',
      telegramPrefill:
        accPrefill.trim() || `Chào Tín, mình muốn hỏi giá gói ${cleanTitle}.`,
    };
  }, [accTitle, accLogo, accCategory, accStatus, accSummary, accPrefill]);

  const refreshAdminData = async () => {
    setBusy(true);
    try {
      const [sessionRes, accRes, resRes] = await Promise.all([
        fetch('/api/admin/session', { cache: 'no-store' }),
        fetch('/api/admin/accounts', { cache: 'no-store' }),
        fetch('/api/admin/resources', { cache: 'no-store' }),
      ]);
      const sessionJson = (await sessionRes.json()) as {
        ok: boolean;
        data?: { authConfigured: boolean; authenticated: boolean; supabase: CatalogHealth };
      };
      if (sessionJson.ok && sessionJson.data) {
        setAuthConfigured(sessionJson.data.authConfigured);
        setAuthenticated(sessionJson.data.authenticated);
        setHealth(sessionJson.data.supabase);
      }
      if (accRes.ok) {
        const accJson = (await accRes.json()) as { ok: boolean; data?: { rows: AccountOffer[] } };
        if (accJson.ok && accJson.data) setAccounts(accJson.data.rows);
      }
      if (resRes.ok) {
        const resJson = (await resRes.json()) as { ok: boolean; data?: { rows: FreeResource[] } };
        if (resJson.ok && resJson.data) setResources(resJson.data.rows);
      }
      play('glass');
    } catch {
      setNotice({ type: 'error', text: 'Không thể tải lại dữ liệu từ Supabase.' });
      play('error');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || loginBusy) return;
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const json = (await res.json()) as { ok: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setLoginError(json.error?.message ?? 'Đăng nhập không thành công.');
        play('error');
        return;
      }
      setPasscode('');
      setAuthenticated(true);
      play('success');
      await refreshAdminData();
    } catch {
      setLoginError('Lỗi kết nối mạng.');
      play('error');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
    setAccounts([]);
    setResources([]);
    setNotice(null);
    play('click');
  };

  const handleSeedDatabase = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/seed', { method: 'POST' });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { accountsSeeded: number; resourcesSeeded: number };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        setNotice({ type: 'error', text: json.error?.message ?? 'Không thể đồng bộ dữ liệu mẫu.' });
        play('error');
        return;
      }
      setNotice({
        type: 'success',
        text: `Đã nạp ${json.data?.accountsSeeded ?? 0} tài khoản và ${json.data?.resourcesSeeded ?? 0} tài nguyên vào Supabase.`,
      });
      play('success');
      await refreshAdminData();
    } catch {
      setNotice({ type: 'error', text: 'Lỗi kết nối khi nạp dữ liệu mẫu.' });
      play('error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resSummary.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: resKind,
          format: resFormat,
          title: resTitle.trim(),
          tag: resTag.trim() || 'Chung',
          summary: resSummary.trim(),
          fileSize: resFileSize.trim() || null,
          externalUrl: resExternalUrl.trim() || null,
          downloadUrl: resDownloadUrl.trim() || null,
          highlights: resHighlightsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          snippetTitle: resSnippetTitle.trim() || null,
          snippet: resSnippet.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: FreeResource;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setNotice({ type: 'error', text: json.error?.message ?? 'Không thể lưu tài nguyên.' });
        play('error');
        return;
      }
      setResources((prev) => [json.data!, ...prev.filter((r) => r.id !== json.data!.id)]);
      setResTitle('');
      setResTag('');
      setResSummary('');
      setResFileSize('');
      setResExternalUrl('');
      setResDownloadUrl('');
      setResHighlightsText('');
      setResSnippetTitle('');
      setResSnippet('');
      setNotice({ type: 'success', text: `Đã lưu "${json.data.title}" lên Supabase.` });
      play('success');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi lưu tài nguyên.' });
      play('error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteResource = async (item: FreeResource) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/resources?id=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setNotice({ type: 'error', text: json.error?.message ?? 'Không thể xóa tài nguyên.' });
        play('error');
        return;
      }
      setResources((prev) => prev.filter((r) => r.id !== item.id));
      setNotice({ type: 'success', text: `Đã xóa "${item.title}".` });
      play('click');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi xóa tài nguyên.' });
      play('error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accTitle.trim() || !accSummary.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: accTitle.trim(),
          logo: accLogo,
          category: accCategory,
          status: accStatus,
          summary: accSummary.trim(),
          telegramPrefill:
            accPrefill.trim() || `Chào Tín, mình muốn hỏi giá gói ${accTitle.trim()}.`,
          sortOrder: 0,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: AccountOffer;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setNotice({ type: 'error', text: json.error?.message ?? 'Không thể lưu tài khoản.' });
        play('error');
        return;
      }
      setAccounts((prev) => [json.data!, ...prev.filter((a) => a.id !== json.data!.id)]);
      setAccTitle('');
      setAccSummary('');
      setAccPrefill('');
      setNotice({ type: 'success', text: `Đã lưu "${json.data.title}" lên Supabase.` });
      play('success');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi lưu tài khoản.' });
      play('error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (item: AccountOffer) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/accounts?id=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setNotice({ type: 'error', text: json.error?.message ?? 'Không thể xóa tài khoản.' });
        play('error');
        return;
      }
      setAccounts((prev) => prev.filter((a) => a.id !== item.id));
      setNotice({ type: 'success', text: `Đã xóa "${item.title}".` });
      play('click');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi xóa tài khoản.' });
      play('error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      play('success');
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      play('error');
    }
  };

  const handleDownloadJson = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    play('success');
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-5 pb-20 pt-8 sm:px-8">
      {/* Top admin bar */}
      <header className="mb-7 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-center">
        <div className="flex items-center gap-3.5">
          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-skyaccent-soft/45 bg-white">
            <Image src="/avatar.jpg" alt="Admin Văn Tín" fill sizes="48px" className="object-cover" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
                Trang Quản Trị
              </h1>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium',
                  health.supabaseConfigured && tablesReady
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : health.supabaseConfigured
                      ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                      : 'border-white/20 bg-white/[0.06] text-ink-secondary'
                )}
              >
                {health.supabaseConfigured && tablesReady
                  ? 'Supabase: Đã nối'
                  : health.supabaseConfigured
                    ? 'Supabase: Chưa tạo bảng'
                    : 'Supabase: Chưa cấu hình'}
              </span>
            </div>
            <p className="text-xs text-ink-secondary sm:text-sm">
              {tablesReady
                ? `DB hiện có: ${health.resourceDbCount} tài nguyên · ${health.accountDbCount} loại tài khoản`
                : 'Cần chạy SQL ở tab "SQL Database" để khởi tạo 2 bảng Supabase'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trang chủ</span>
          </Link>
          <Link
            href="/tai-khoan"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <span>/tai-khoan</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            href="/tai-nguyen"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <span>/tai-nguyen</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          {authenticated && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-3.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          )}
        </div>
      </header>

      <main>
        {/* Notice */}
        {notice && (
          <div
            role={notice.type === 'error' ? 'alert' : 'status'}
            className={cn(
              'mb-6 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm',
              notice.type === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-100'
            )}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Auth Gate */}
        {!authenticated ? (
          <div className="space-y-6">
            <div className="liquid-glass mx-auto max-w-md rounded-[22px] p-6 sm:p-8">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-skyaccent-soft/35 bg-skyaccent/15 text-skyaccent-soft">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-ink-primary">Đăng nhập Admin</h2>
                  <p className="text-xs text-ink-secondary">
                    Bảo vệ quyền ghi dữ liệu lên Supabase
                  </p>
                </div>
              </div>

              {!authConfigured ? (
                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
                  Chưa đặt biến môi trường <code className="font-mono font-semibold">ADMIN_PASSCODE</code>{' '}
                  (tối thiểu 6 ký tự) trên Vercel. Hãy vào{' '}
                  <strong>Vercel → Settings → Environment Variables</strong>, thêm{' '}
                  <code className="font-mono">ADMIN_PASSCODE</code> rồi Redeploy để mở khóa đăng nhập.
                </div>
              ) : (
                <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="admin-passcode"
                      className="block text-xs font-medium text-ink-primary/90"
                    >
                      Mật khẩu quản trị
                    </label>
                    <input
                      id="admin-passcode"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={passcode}
                      onChange={(e) => {
                        setPasscode(e.target.value);
                        setLoginError('');
                      }}
                      placeholder="Nhập ADMIN_PASSCODE..."
                      className="min-h-[46px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                    />
                  </div>

                  {loginError && (
                    <p role="alert" className="text-xs text-rose-300">
                      {loginError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loginBusy}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-skyaccent px-5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft disabled:opacity-60"
                  >
                    {loginBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Đang kiểm tra...</span>
                      </>
                    ) : (
                      <span>Mở khóa quản trị</span>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Still let owner copy SQL schema cleanly even before setting ADMIN_PASSCODE */}
            <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-ink-primary">
                  SQL khởi tạo bảng Supabase (chạy 1 lần)
                </h2>
                <button
                  type="button"
                  onClick={() => void handleCopyText('sql-schema-guest', SUPABASE_SCHEMA_SQL)}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-skyaccent px-4 text-xs font-semibold text-[#09090b]"
                >
                  {copiedKey === 'sql-schema-guest' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Đã sao chép SQL</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sao chép SQL</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-2xl border border-white/12 bg-[#0c0d10] p-4 font-mono text-xs leading-relaxed text-ink-primary/90">
                <code>{SUPABASE_SCHEMA_SQL}</code>
              </pre>
            </div>
          </div>
        ) : (
          <>
            {/* Connected action strip */}
            <div className="liquid-glass-subtle mb-7 flex flex-col justify-between gap-3 rounded-2xl border border-white/12 px-5 py-4 sm:flex-row sm:items-center">
              <div className="text-sm text-ink-secondary">
                {tablesReady
                  ? 'Thay đổi tại đây sẽ cập nhật trực tiếp lên Supabase và hiển thị ngay ngoài web.'
                  : 'Bảng Supabase chưa được tạo — hãy sang tab "SQL Database", sao chép SQL và chạy trong Supabase SQL Editor.'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void refreshAdminData()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-ink-primary hover:border-skyaccent-soft/40 disabled:opacity-50"
                >
                  <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} aria-hidden="true" />
                  <span>Làm mới</span>
                </button>
                {tablesReady && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSeedDatabase()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-skyaccent-soft/40 bg-skyaccent/15 px-3.5 text-xs font-semibold text-skyaccent-soft hover:bg-skyaccent hover:text-[#09090b] disabled:opacity-50"
                  >
                    <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Nạp dữ liệu mẫu lên DB</span>
                  </button>
                )}
              </div>
            </div>

            {/* Admin Tabs */}
            <div
              role="tablist"
              aria-label="Chọn khu vực quản trị"
              className="liquid-glass-subtle no-scrollbar mb-8 inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'resources'}
                onClick={() => {
                  setTab('resources');
                  play('switch');
                }}
                className={cn(
                  'inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm',
                  tab === 'resources'
                    ? 'border border-skyaccent-soft/35 bg-white/[0.1] text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <BookOpen className="h-4 w-4 text-skyaccent" aria-hidden="true" />
                <span>Tài nguyên ({resources.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'accounts'}
                onClick={() => {
                  setTab('accounts');
                  play('switch');
                }}
                className={cn(
                  'inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm',
                  tab === 'accounts'
                    ? 'border border-skyaccent-soft/35 bg-white/[0.1] text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <ShoppingBag className="h-4 w-4 text-skyaccent" aria-hidden="true" />
                <span>Tài khoản ({accounts.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'schema'}
                onClick={() => {
                  setTab('schema');
                  play('switch');
                }}
                className={cn(
                  'inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm',
                  tab === 'schema'
                    ? 'border border-skyaccent-soft/35 bg-white/[0.1] text-ink-primary'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <Database className="h-4 w-4 text-skyaccent" aria-hidden="true" />
                <span>SQL Database</span>
              </button>
            </div>

            {/* TAB 1: RESOURCES */}
            {tab === 'resources' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => void handleAddResource(e)}
                  className="liquid-glass space-y-5 rounded-[22px] p-5 sm:p-6 lg:col-span-7"
                >
                  <h2 className="text-lg font-semibold text-ink-primary">
                    Thêm Skill AI / Tài liệu / Link / Phần mềm miễn phí
                  </h2>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-ink-primary/90">Phân loại</span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'skill', label: 'Skill AI' },
                          { id: 'academic', label: 'Tài liệu' },
                          { id: 'link', label: 'Link & App' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setResKind(item.id)}
                          className={cn(
                            'min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors',
                            resKind === item.id
                              ? 'border-skyaccent-soft/50 bg-skyaccent/15 text-skyaccent-soft'
                              : 'border-white/15 bg-white/[0.04] text-ink-secondary hover:text-ink-primary'
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-ink-primary/90">
                      Định dạng tệp / liên kết
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {RESOURCE_FORMATS.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setResFormat(fmt)}
                          className={cn(
                            'min-h-[38px] rounded-lg border px-3 font-mono text-xs font-semibold transition-colors',
                            resFormat === fmt
                              ? 'border-skyaccent-soft/50 bg-skyaccent/15 text-skyaccent-soft'
                              : 'border-white/15 bg-white/[0.04] text-ink-secondary hover:text-ink-primary'
                          )}
                        >
                          {RESOURCE_FORMAT_META[fmt].shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="res-title" className="block text-xs font-medium text-ink-primary/90">
                        Tiêu đề *
                      </label>
                      <input
                        id="res-title"
                        type="text"
                        required
                        value={resTitle}
                        onChange={(e) => setResTitle(e.target.value)}
                        placeholder="VD: Giáo trình Vi mạch CMOS (PDF)"
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="res-tag" className="block text-xs font-medium text-ink-primary/90">
                        Chủ đề / Môn học
                      </label>
                      <input
                        id="res-tag"
                        type="text"
                        value={resTag}
                        onChange={(e) => setResTag(e.target.value)}
                        placeholder="VD: Vi mạch, Frontend AI, Công cụ"
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="res-summary" className="block text-xs font-medium text-ink-primary/90">
                      Công dụng / Mô tả ngắn *
                    </label>
                    <textarea
                      id="res-summary"
                      rows={2}
                      required
                      value={resSummary}
                      onChange={(e) => setResSummary(e.target.value)}
                      placeholder="Tài liệu hoặc link này dùng để làm gì..."
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="res-external" className="block text-xs font-medium text-ink-primary/90">
                        Link web (https://...)
                      </label>
                      <input
                        id="res-external"
                        type="url"
                        value={resExternalUrl}
                        onChange={(e) => setResExternalUrl(e.target.value)}
                        placeholder="https://..."
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="res-download" className="block text-xs font-medium text-ink-primary/90">
                        Link tải file (https://...)
                      </label>
                      <input
                        id="res-download"
                        type="url"
                        value={resDownloadUrl}
                        onChange={(e) => setResDownloadUrl(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="res-size" className="block text-xs font-medium text-ink-primary/90">
                        Dung lượng / Nhãn tệp
                      </label>
                      <input
                        id="res-size"
                        type="text"
                        value={resFileSize}
                        onChange={(e) => setResFileSize(e.target.value)}
                        placeholder="VD: 12.5 MB, Web Tool..."
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="res-snippet-title" className="block text-xs font-medium text-ink-primary/90">
                        Tiêu đề nội dung (tùy chọn)
                      </label>
                      <input
                        id="res-snippet-title"
                        type="text"
                        value={resSnippetTitle}
                        onChange={(e) => setResSnippetTitle(e.target.value)}
                        placeholder="VD: SKILL.md hoặc Tóm tắt"
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="res-highlights" className="block text-xs font-medium text-ink-primary/90">
                      Điểm nổi bật (mỗi dòng 1 ý)
                    </label>
                    <textarea
                      id="res-highlights"
                      rows={2}
                      value={resHighlightsText}
                      onChange={(e) => setResHighlightsText(e.target.value)}
                      placeholder={'Ý chính 1\nÝ chính 2'}
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="res-snippet" className="block text-xs font-medium text-ink-primary/90">
                      Nội dung Skill / Prompt / Ghi chú (tùy chọn)
                    </label>
                    <textarea
                      id="res-snippet"
                      rows={3}
                      value={resSnippet}
                      onChange={(e) => setResSnippet(e.target.value)}
                      placeholder="Dán nội dung SKILL.md hoặc văn bản chia sẻ..."
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 font-mono text-xs text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={busy || !tablesReady}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Lưu lên Supabase</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyText('res-single', JSON.stringify(resourcePreview, null, 2))}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary hover:border-skyaccent-soft/40"
                    >
                      {copiedKey === 'res-single' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                          <span>Đã chép JSON</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Chép JSON</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Preview + Saved DB List */}
                <div className="space-y-5 lg:col-span-5">
                  <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                    <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-skyaccent-soft">
                      Xem trước hiển thị ngoài web
                    </p>
                    <div className="rounded-2xl border border-white/15 bg-surface-2/80 p-5">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 py-0.5 font-mono text-xs font-semibold text-skyaccent-soft">
                          {RESOURCE_FORMAT_META[resourcePreview.format].shortLabel}
                        </span>
                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs text-ink-secondary">
                          {resourcePreview.tag}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-ink-primary">{resourcePreview.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                        {resourcePreview.summary}
                      </p>
                    </div>
                  </div>

                  <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink-primary">
                        Đang lưu trong DB ({resources.length})
                      </h3>
                      {resources.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadJson('free-resources-backup.json', resources)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 text-xs font-semibold text-skyaccent-soft"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sao lưu JSON</span>
                        </button>
                      )}
                    </div>

                    {resources.length === 0 ? (
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        Bảng <code className="font-mono">free_resources</code> đang trống. Bạn có thể bấm{' '}
                        <strong>&ldquo;Nạp dữ liệu mẫu lên DB&rdquo;</strong> hoặc thêm mục mới bên trái.
                      </p>
                    ) : (
                      <ul className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
                        {resources.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-semibold text-skyaccent-soft">
                                  {item.format}
                                </span>
                                <p className="truncate text-sm font-medium text-ink-primary">
                                  {item.title}
                                </p>
                              </div>
                              <p className="truncate text-xs text-ink-secondary">{item.tag}</p>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteResource(item)}
                              aria-label={`Xóa ${item.title}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ACCOUNTS */}
            {tab === 'accounts' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={(e) => void handleAddAccount(e)}
                  className="liquid-glass space-y-5 rounded-[22px] p-5 sm:p-6 lg:col-span-7"
                >
                  <h2 className="text-lg font-semibold text-ink-primary">
                    Thêm sản phẩm tài khoản (không công khai giá)
                  </h2>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-ink-primary/90">
                      Chọn Logo ứng dụng
                    </span>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                      {AVAILABLE_APP_LOGOS.map((item) => {
                        const selected = accLogo === item.src;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setAccLogo(item.src)}
                            title={item.label}
                            aria-label={item.label}
                            className={cn(
                              'flex h-12 items-center justify-center rounded-xl border p-2 transition-colors',
                              selected
                                ? 'border-skyaccent-soft bg-skyaccent/20'
                                : 'border-white/15 bg-white/[0.04] hover:border-white/30'
                            )}
                          >
                            <Image
                              src={item.src}
                              alt={item.label}
                              width={22}
                              height={22}
                              className="h-5 w-5 object-contain"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="acc-title" className="block text-xs font-medium text-ink-primary/90">
                        Tên tài khoản / ứng dụng *
                      </label>
                      <input
                        id="acc-title"
                        type="text"
                        required
                        value={accTitle}
                        onChange={(e) => setAccTitle(e.target.value)}
                        placeholder="VD: Adobe Creative Cloud"
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="acc-category" className="block text-xs font-medium text-ink-primary/90">
                        Danh mục
                      </label>
                      <select
                        id="acc-category"
                        value={accCategory}
                        onChange={(e) => setAccCategory(e.target.value as AccountCategory)}
                        className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#121216] px-3.5 text-sm text-ink-primary focus:border-skyaccent/70 focus:outline-none"
                      >
                        <option value="ai">AI</option>
                        <option value="design">Thiết kế</option>
                        <option value="study">Học tập</option>
                        <option value="media">Giải trí</option>
                        <option value="custom">Theo yêu cầu</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-ink-primary/90">Trạng thái</span>
                    <div className="grid grid-cols-3 gap-2">
                      {(['available', 'limited', 'contact'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAccStatus(st)}
                          className={cn(
                            'min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors',
                            accStatus === st
                              ? 'border-skyaccent-soft/50 bg-skyaccent/15 text-skyaccent-soft'
                              : 'border-white/15 bg-white/[0.04] text-ink-secondary hover:text-ink-primary'
                          )}
                        >
                          {STATUS_LABELS[st]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="acc-summary" className="block text-xs font-medium text-ink-primary/90">
                      Công dụng chính *
                    </label>
                    <textarea
                      id="acc-summary"
                      rows={2}
                      required
                      value={accSummary}
                      onChange={(e) => setAccSummary(e.target.value)}
                      placeholder="Mô tả ngắn gọn ứng dụng dùng làm gì (không ghi giá)..."
                      className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="acc-prefill" className="block text-xs font-medium text-ink-primary/90">
                      Câu nhắn sẵn Telegram {TELEGRAM_STORE_CONTACT.handle}
                    </label>
                    <input
                      id="acc-prefill"
                      type="text"
                      value={accPrefill}
                      onChange={(e) => setAccPrefill(e.target.value)}
                      placeholder={`Chào Tín, mình muốn hỏi giá gói ${accTitle || '...'}.`}
                      className="min-h-[44px] w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/70 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy || !tablesReady}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>Lưu lên Supabase</span>
                  </button>
                </form>

                <div className="space-y-5 lg:col-span-5">
                  <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                    <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-skyaccent-soft">
                      Xem trước thẻ sản phẩm
                    </p>
                    <div className="rounded-2xl border border-white/15 bg-surface-2/80 p-5">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] p-2.5">
                          <Image
                            src={accountPreview.logo}
                            alt={accountPreview.title}
                            width={26}
                            height={26}
                            className="h-6 w-6 object-contain"
                          />
                        </span>
                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-ink-primary">
                          {accountPreview.statusLabel}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-ink-primary">{accountPreview.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                        {accountPreview.summary}
                      </p>
                      <div className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-skyaccent-soft/35 bg-skyaccent/15 text-xs font-semibold text-skyaccent-soft">
                        <span>Liên hệ giá · {TELEGRAM_STORE_CONTACT.handle}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink-primary">
                        Đang lưu trong DB ({accounts.length})
                      </h3>
                      {accounts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadJson('account-offers-backup.json', accounts)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 text-xs font-semibold text-skyaccent-soft"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sao lưu JSON</span>
                        </button>
                      )}
                    </div>

                    {accounts.length === 0 ? (
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        Bảng <code className="font-mono">account_offers</code> đang trống. Hãy bấm{' '}
                        <strong>&ldquo;Nạp dữ liệu mẫu lên DB&rdquo;</strong> hoặc thêm sản phẩm mới bên trái.
                      </p>
                    ) : (
                      <ul className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
                        {accounts.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <Image
                                src={item.logo}
                                alt={item.title}
                                width={20}
                                height={20}
                                className="h-5 w-5 shrink-0 object-contain"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-ink-primary">
                                  {item.title}
                                </p>
                                <p className="truncate text-xs text-ink-secondary">
                                  {item.categoryLabel} · {item.statusLabel}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteAccount(item)}
                              aria-label={`Xóa ${item.title}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SQL SCHEMA */}
            {tab === 'schema' && (
              <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-ink-primary">
                      SQL Schema Supabase (đã bật bảo mật RLS)
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Mở Supabase Dashboard → SQL Editor → dán đoạn lệnh này rồi bấm Run.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyText('sql-schema', SUPABASE_SCHEMA_SQL)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-skyaccent px-4 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft"
                  >
                    {copiedKey === 'sql-schema' ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Đã sao chép SQL</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sao chép SQL</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-2xl border border-white/12 bg-[#0c0d10] p-4 font-mono text-xs leading-relaxed text-ink-primary/95">
                  <code>{SUPABASE_SCHEMA_SQL}</code>
                </pre>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
