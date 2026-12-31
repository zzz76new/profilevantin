'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  FolderUp,
  Search,
  Pencil,
  X,
  BarChart3,
} from 'lucide-react';
import {
  AVAILABLE_APP_LOGOS,
  catalogLogo,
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
import { isSafeExternalUrl } from '@/lib/urls';
import { resolveUploadContentType, uploadRequestSchema } from '@/lib/upload';
import {
  extractDroppedUpload,
  extractFolderFromFileList,
  zipFolderFiles,
  type FolderFileEntry,
} from '@/lib/folder-zip';
import { cn, normalizeSearch } from '@/lib/utils';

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

async function adminFetch(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    mode: 'same-origin',
    credentials: 'same-origin',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 401 && path !== '/api/admin/login') {
    // Discard forms, cached route data and outstanding work together.
    window.location.replace('/admin');
    throw new Error('Session ended');
  }
  return response;
}

interface AdminDashboardClientProps {
  initialAuthConfigured: boolean;
  initialAuthenticated: boolean;
  schemaSql?: string;
  uploadOrigin?: string;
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
  schemaSql,
  uploadOrigin,
  initialHealth,
  initialAccounts,
  initialResources,
}: AdminDashboardClientProps) {
  const [authConfigured, setAuthConfigured] = useState(initialAuthConfigured);
  const authenticated = initialAuthenticated;
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    if (!authenticated) return;
    const recheck = async () => {
      if (document.hidden) return;
      try {
        const response = await adminFetch('/api/admin/session');
        if (response.ok && !(await response.json()).data?.authenticated) {
          setSessionEnded(true);
          window.location.replace('/admin');
        }
      } catch {
        // An offline tab can retry on the next focus.
      }
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) void recheck();
    };
    window.addEventListener('pageshow', restored);
    document.addEventListener('visibilitychange', recheck);
    return () => {
      window.removeEventListener('pageshow', restored);
      document.removeEventListener('visibilitychange', recheck);
    };
  }, [authenticated]);
  const [health, setHealth] = useState<CatalogHealth>(initialHealth);
  const [accounts, setAccounts] = useState<AccountOffer[]>(initialAccounts);
  const [resources, setResources] = useState<FreeResource[]>(initialResources);
  const [tab, setTab] = useState<AdminTab>(
    initialHealth.supabaseConfigured &&
      (!initialHealth.accountTableReady || !initialHealth.resourceTableReady)
      ? 'schema'
      : 'resources'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  // Login form state
  const passwordInput = useRef<HTMLInputElement>(null);
  const loginLock = useRef(false);
  const writeLock = useRef(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Advanced DB filters (rc26 work-app style)
  const [resFilterFmt, setResFilterFmt] = useState<'all' | ResourceFormat>('all');
  const [resSearch, setResSearch] = useState('');
  const [accFilterCat, setAccFilterCat] = useState<'all' | AccountCategory>('all');
  const [accSearch, setAccSearch] = useState('');

  // Resource form state (supports create + in-place edit)
  const [editingResId, setEditingResId] = useState<string | null>(null);
  const [editingResSlug, setEditingResSlug] = useState<string | null>(null);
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
  const uploadLock = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [dragOverFile, setDragOverFile] = useState(false);

  useEffect(() => {
    const el = folderInputRef.current;
    if (!el) return;
    el.setAttribute('webkitdirectory', '');
    el.setAttribute('directory', '');
  }, [authenticated, tab]);

  // Account form state (supports create + in-place edit)
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accTitle, setAccTitle] = useState('');
  const [accLogo, setAccLogo] = useState<string>(AVAILABLE_APP_LOGOS[0].src);
  const [accCategory, setAccCategory] = useState<AccountCategory>('ai');
  const [accStatus, setAccStatus] = useState<AccountStatus>('available');
  const [accSummary, setAccSummary] = useState('');
  const [accPrefill, setAccPrefill] = useState('');

  const { play } = useSound();
  const tablesReady = health.accountTableReady && health.resourceTableReady;

  // Mini chart metrics (pure computed array, zero chart library bloat)
  const resourceFormatStats = useMemo(() => {
    const counts = new Map<ResourceFormat, number>();
    for (const r of resources) {
      counts.set(r.format, (counts.get(r.format) ?? 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    return RESOURCE_FORMATS.map((fmt) => ({
      format: fmt,
      label: RESOURCE_FORMAT_META[fmt].shortLabel,
      count: counts.get(fmt) ?? 0,
      pct: Math.round(((counts.get(fmt) ?? 0) / max) * 100),
    }));
  }, [resources]);

  const accountCategoryStats = useMemo(() => {
    const cats: AccountCategory[] = ['ai', 'design', 'study', 'media', 'custom'];
    const counts = new Map<AccountCategory, number>();
    for (const a of accounts) {
      counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    return cats.map((cat) => ({
      category: cat,
      label: CATEGORY_LABELS[cat],
      count: counts.get(cat) ?? 0,
      pct: Math.round(((counts.get(cat) ?? 0) / max) * 100),
    }));
  }, [accounts]);

  const filteredResources = useMemo(() => {
    let list = resFilterFmt === 'all' ? resources : resources.filter((r) => r.format === resFilterFmt);
    const q = normalizeSearch(resSearch);
    if (!q) return list;
    list = list.filter((r) => normalizeSearch(`${r.title} ${r.tag} ${r.format} ${r.summary}`).includes(q));
    return list;
  }, [resources, resFilterFmt, resSearch]);

  const filteredAccounts = useMemo(() => {
    let list = accFilterCat === 'all' ? accounts : accounts.filter((a) => a.category === accFilterCat);
    const q = normalizeSearch(accSearch);
    if (!q) return list;
    list = list.filter((a) => normalizeSearch(`${a.title} ${a.categoryLabel} ${a.summary}`).includes(q));
    return list;
  }, [accounts, accFilterCat, accSearch]);

  const resourcePreview = useMemo<FreeResource>(() => {
    const cleanTitle = resTitle.trim() || 'Tên tài liệu / liên kết';
    const slug = editingResSlug || slugify(cleanTitle) || 'tai-nguyen-moi';
    const now = new Date();
    const updatedAt = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    return {
      id: editingResId || `${resKind}-${slug}`,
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
    editingResId,
    editingResSlug,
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
    const id = editingAccId || slugify(cleanTitle) || 'goi-moi';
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
  }, [editingAccId, accTitle, accLogo, accCategory, accStatus, accSummary, accPrefill]);

  const resetResourceForm = () => {
    setEditingResId(null);
    setEditingResSlug(null);
    setResTitle('');
    setResTag('');
    setResSummary('');
    setResFileSize('');
    setResExternalUrl('');
    setResDownloadUrl('');
    setResHighlightsText('');
    setResSnippetTitle('');
    setResSnippet('');
    setUploadedFileName('');
  };

  const formatFileSizeLabel = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const inferResourceFormat = (ext: string): ResourceFormat => {
    switch (ext.toLowerCase()) {
      case 'pdf':
        return 'PDF';
      case 'doc':
      case 'docx':
        return 'DOCX';
      case 'ppt':
      case 'pptx':
        return 'PPTX';
      case 'txt':
        return 'TXT';
      case 'md':
        return 'SKILL';
      case 'apk':
        return 'APK';
      case 'exe':
        return 'EXE';
      case 'zip':
      case 'rar':
      case '7z':
      case 'tar':
      case 'gz':
      case 'tgz':
      case 'bz2':
      case 'xz':
        return 'ZIP';
      default:
        return 'TXT';
    }
  };

  const handleLocalFileUpload = async (
    file: File,
    folderMeta?: { folderName: string; fileCount: number; skillMarkdown: string | null },
    lockAlreadyHeld = false
  ) => {
    if (busy || writeLock.current || (!lockAlreadyHeld && uploadLock.current)) return;
    const metadata = {
      fileName: file.name,
      fileSize: file.size,
      contentType: file.type || 'application/octet-stream',
    };
    const parsed = uploadRequestSchema.safeParse(metadata);
    if (!parsed.success) {
      setNotice({
        type: 'error',
        text: parsed.error.issues[0]?.message ?? 'Thông tin file không hợp lệ.',
      });
      play('error');
      return;
    }

    uploadLock.current = true;
    setUploadingFile(true);
    setUploadStatusText('Đang tải file lên Supabase Storage...');
    if (!lockAlreadyHeld) setNotice(null);

    try {
      const signRes = await adminFetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metadata),
      });
      const signJson = (await signRes.json()) as {
        ok: boolean;
        data?: {
          signedUrl: string;
          publicUrl: string;
          path: string;
          ext: string;
          contentType?: string;
        };
        error?: { message?: string };
      };
      if (!signRes.ok || !signJson.ok || !signJson.data) {
        setNotice({
          type: 'error',
          text: signRes.status === 429 ? 'Bạn tải lên quá nhanh. Hãy thử lại sau.' : 'Không thể tạo liên kết tải lên.',
        });
        play('error');
        return;
      }

      const { signedUrl, publicUrl, path, ext } = signJson.data;
      const validPath = ext
        ? /^[a-z0-9-]+\.[a-z0-9]{1,16}$/.test(path) && path.endsWith('.' + ext)
        : /^[a-z0-9-]+$/.test(path);
      if (!uploadOrigin || !isSafeExternalUrl(signedUrl) || !isSafeExternalUrl(publicUrl)
        || ext !== parsed.data.ext || !validPath) {
        throw new Error('Invalid upload destination');
      }
      const destination = new URL(signedUrl);
      const publicFile = new URL(publicUrl);
      if (destination.origin !== uploadOrigin || publicFile.origin !== uploadOrigin
        || destination.pathname !== '/storage/v1/object/upload/sign/resources/' + path
        || publicFile.pathname !== '/storage/v1/object/public/resources/' + path
        || !destination.searchParams.get('token') || publicFile.search || publicFile.hash) {
        throw new Error('Invalid storage path');
      }
      const safeContentType = resolveUploadContentType(ext, signJson.data.contentType ?? file.type);
      const uploadRes = await fetch(destination, {
        redirect: 'error',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        method: 'PUT',
        headers: {
          'Content-Type': safeContentType,
        },
        body: file,
        signal: AbortSignal.timeout(120000),
      });
      if (!uploadRes.ok) {
        setNotice({
          type: 'error',
          text: `Tải file lên Supabase Storage thất bại (HTTP ${uploadRes.status}).`,
        });
        play('error');
        return;
      }

      if (folderMeta?.skillMarkdown) {
        setResKind('skill');
        setResFormat('SKILL');
        if (!resSnippet.trim()) {
          setResSnippetTitle('SKILL.md');
          setResSnippet(folderMeta.skillMarkdown.slice(0, 11500));
        }
      } else {
        const inferredFmt = inferResourceFormat(signJson.data.ext);
        setResFormat(inferredFmt);
        if (inferredFmt === 'SKILL') setResKind('skill');
      }
      setResDownloadUrl(signJson.data.publicUrl);
      setResFileSize(formatFileSizeLabel(file.size));
      setUploadedFileName(file.name);
      if (!resTitle.trim()) {
        const rawBase = folderMeta?.folderName || file.name.replace(/\.[^.]+$/, '');
        const cleanTitle = rawBase.replace(/[_-]+/g, ' ').trim();
        setResTitle(cleanTitle);
      }

      // Nếu là file .md / .txt nhỏ (< 200KB) thì đọc sẵn nội dung vào ô snippet để xem/chép trực tiếp
      if (!folderMeta && (signJson.data.ext === 'md' || signJson.data.ext === 'txt') && file.size < 200 * 1024) {
        const text = await file.text().catch(() => '');
        if (text && !resSnippet.trim()) {
          setResSnippetTitle(file.name);
          setResSnippet(text.slice(0, 11500));
        }
      }

      setNotice({
        type: 'success',
        text: folderMeta
          ? `Đã nén ${folderMeta.fileCount} file thành "${file.name}" (${formatFileSizeLabel(file.size)}) và tải lên!${folderMeta.skillMarkdown ? ' Đã tự nạp SKILL.md vào khung xem nhanh.' : ''} Bấm "Lưu lên Supabase" để đăng.`
          : `Đã tải "${file.name}" (${formatFileSizeLabel(file.size)}) lên Supabase Storage! Bấm "Lưu lên Supabase" để đăng.`,
      });
      play('success');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi tải file lên. Vui lòng thử lại.' });
      play('error');
    } finally {
      if (!lockAlreadyHeld) {
        uploadLock.current = false;
        setUploadingFile(false);
        setUploadStatusText('');
      }
    }
  };

  const handleFolderUpload = async (folderName: string, entries: FolderFileEntry[]) => {
    if (busy || writeLock.current || uploadLock.current) return;
    uploadLock.current = true;
    setUploadingFile(true);
    setNotice(null);
    setUploadStatusText(`Đang nén thư mục "${folderName}" (${entries.length} file)...`);
    try {
      const zipped = await zipFolderFiles(folderName, entries, (done, total) => {
        if (done === total || done % 5 === 0) {
          setUploadStatusText(`Đang nén thư mục "${folderName}" (${done}/${total} file)...`);
        }
      });
      await handleLocalFileUpload(
        zipped.zipFile,
        {
          folderName,
          fileCount: zipped.fileCount,
          skillMarkdown: zipped.skillMarkdown,
        },
        true
      );
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể nén thư mục đã chọn.',
      });
      play('error');
    } finally {
      uploadLock.current = false;
      setUploadingFile(false);
      setUploadStatusText('');
    }
  };

  const handleDropUpload = async (dataTransfer: DataTransfer) => {
    if (busy || writeLock.current || uploadLock.current) return;
    try {
      const payload = await extractDroppedUpload(dataTransfer);
      if (!payload) return;
      if (payload.kind === 'file' && payload.file) {
        await handleLocalFileUpload(payload.file);
      } else if (payload.kind === 'folder' && payload.entries.length > 0) {
        await handleFolderUpload(payload.folderName, payload.entries);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đọc tệp hoặc thư mục đã thả.',
      });
      play('error');
    }
  };

  const resetAccountForm = () => {
    setEditingAccId(null);
    setAccTitle('');
    setAccSummary('');
    setAccPrefill('');
  };

  const startEditResource = (item: FreeResource) => {
    setEditingResId(item.id);
    setEditingResSlug(item.slug);
    setResKind(item.kind);
    setResFormat(item.format);
    setResTitle(item.title);
    setResTag(item.tag);
    setResSummary(item.summary);
    setResFileSize(item.fileSize ?? '');
    setResExternalUrl(item.externalUrl ?? '');
    setResDownloadUrl(item.downloadUrl ?? '');
    setResHighlightsText((item.highlights ?? []).join('\n'));
    setResSnippetTitle(item.snippetTitle ?? '');
    setResSnippet(item.snippet ?? '');
    play('click');
  };

  const startEditAccount = (item: AccountOffer) => {
    setEditingAccId(item.id);
    setAccTitle(item.title);
    setAccLogo(item.logo);
    setAccCategory(item.category);
    setAccStatus(item.status);
    setAccSummary(item.summary);
    setAccPrefill(item.telegramPrefill);
    play('click');
  };

  const refreshAdminData = async () => {
    setBusy(true);
    try {
      const [sessionRes, accRes, resRes] = await Promise.all([
        adminFetch('/api/admin/session', { cache: 'no-store' }),
        adminFetch('/api/admin/accounts', { cache: 'no-store' }),
        adminFetch('/api/admin/resources', { cache: 'no-store' }),
      ]);
      const sessionJson = (await sessionRes.json()) as {
        ok: boolean;
        data?: { authConfigured: boolean; authenticated: boolean; supabase: CatalogHealth };
      };
      if (sessionJson.ok && sessionJson.data) {
        setAuthConfigured(sessionJson.data.authConfigured);
        if (!sessionJson.data.authenticated) {
          setSessionEnded(true);
          window.location.replace('/admin');
          return;
        }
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
    const input = passwordInput.current;
    if (!input || !input.value.trim() || loginLock.current) return;
    loginLock.current = true;
    setLoginBusy(true);
    setLoginError('');
    const body = JSON.stringify({ passcode: input.value.trim() });
    input.value = '';
    try {
      const res = await adminFetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      if (res.ok && (await res.json()).data?.authenticated) {
        play('success');
        window.location.replace('/admin');
        return;
      }
      setLoginError(res.status === 429 ? 'Bạn thử quá nhiều lần. Hãy đợi ít phút.' : 'Đăng nhập không thành công.');
      play('error');
    } catch {
      setLoginError('Không thể kết nối. Vui lòng thử lại.');
      play('error');
    }
    loginLock.current = false;
    setLoginBusy(false);
  };

  const handleLogout = async () => {
    if (writeLock.current || uploadLock.current) return;
    writeLock.current = true;
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/logout', { method: 'POST' });
      if (!res.ok || (await res.json()).data?.authenticated !== false) throw new Error('Logout failed');
      setSessionEnded(true);
      window.location.replace('/admin');
    } catch {
      setNotice({ type: 'error', text: 'Chưa đăng xuất được. Kiểm tra kết nối và thử lại.' });
      writeLock.current = false;
      setBusy(false);
    }
  };

  const handleSeedDatabase = async () => {
    if (writeLock.current || uploadLock.current) return;
    writeLock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/seed', { method: 'POST' });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { accountsSeeded: number; resourcesSeeded: number };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        setNotice({ type: 'error', text: 'Không thể đồng bộ dữ liệu mẫu.' });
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
      writeLock.current = false;
      setBusy(false);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resSummary.trim() || busy || uploadLock.current) return;
    if ([resExternalUrl, resDownloadUrl].some((url) => url.trim() && !isSafeExternalUrl(url.trim()))) {
      setNotice({ type: 'error', text: 'Hãy nhập đường dẫn HTTPS hợp lệ.' });
      return;
    }
    if (writeLock.current || uploadLock.current) return;
    writeLock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingResId ? { id: editingResId } : {}),
          ...(editingResSlug ? { slug: editingResSlug } : {}),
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
        setNotice({ type: 'error', text: 'Không thể lưu tài nguyên.' });
        play('error');
        return;
      }
      const saved = json.data;
      setResources((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
      setNotice({
        type: 'success',
        text: editingResId
          ? `Đã cập nhật "${saved.title}".`
          : `Đã lưu "${saved.title}" lên Supabase.`,
      });
      resetResourceForm();
      play('success');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi lưu tài nguyên.' });
      play('error');
    } finally {
      writeLock.current = false;
      setBusy(false);
    }
  };

  const handleDeleteResource = async (item: FreeResource) => {
    if (writeLock.current || uploadLock.current) return;
    writeLock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch(`/api/admin/resources?id=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setNotice({ type: 'error', text: 'Không thể xóa tài nguyên.' });
        play('error');
        return;
      }
      setResources((prev) => prev.filter((r) => r.id !== item.id));
      if (editingResId === item.id) resetResourceForm();
      setNotice({ type: 'success', text: `Đã xóa "${item.title}".` });
      play('click');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi xóa tài nguyên.' });
      play('error');
    } finally {
      writeLock.current = false;
      setBusy(false);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accTitle.trim() || !accSummary.trim() || busy) return;
    if (writeLock.current || uploadLock.current) return;
    writeLock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingAccId ? { id: editingAccId } : {}),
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
        setNotice({ type: 'error', text: 'Không thể lưu tài khoản.' });
        play('error');
        return;
      }
      const saved = json.data;
      setAccounts((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
      setNotice({
        type: 'success',
        text: editingAccId
          ? `Đã cập nhật "${saved.title}".`
          : `Đã lưu "${saved.title}" lên Supabase.`,
      });
      resetAccountForm();
      play('success');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi lưu tài khoản.' });
      play('error');
    } finally {
      writeLock.current = false;
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (item: AccountOffer) => {
    if (writeLock.current || uploadLock.current) return;
    writeLock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch(`/api/admin/accounts?id=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setNotice({ type: 'error', text: 'Không thể xóa tài khoản.' });
        play('error');
        return;
      }
      setAccounts((prev) => prev.filter((a) => a.id !== item.id));
      if (editingAccId === item.id) resetAccountForm();
      setNotice({ type: 'success', text: `Đã xóa "${item.title}".` });
      play('click');
    } catch {
      setNotice({ type: 'error', text: 'Lỗi mạng khi xóa tài khoản.' });
      play('error');
    } finally {
      writeLock.current = false;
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
    const safeName =
      filename.replace(/[^a-z0-9._-]/gi, '-').replace(/^\.+/, '').slice(0, 100) || 'export.json';
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.rel = 'noopener noreferrer';
    a.download = safeName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    play('success');
  };

  if (sessionEnded) return null;

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 pb-20 pt-6 sm:px-8 sm:pt-8">
      {/* Top admin bar */}
      <header className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-center">
        <div className="flex items-center gap-3.5">
          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-skyaccent-soft/45 bg-white">
            <Image src="/avatar.jpg" alt="Admin Tín Aka Dev" fill sizes="48px" className="object-cover" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-[-0.035em] text-ink-primary sm:text-2xl">
                Quản trị nội dung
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
                {!authenticated ? 'Đăng nhập' : health.supabaseConfigured && tablesReady
                  ? 'Supabase: Đã nối'
                  : health.supabaseConfigured
                    ? 'Supabase: Chưa tạo bảng'
                    : 'Supabase: Chưa cấu hình'}
              </span>
            </div>
            <p className="text-xs text-ink-secondary sm:text-sm">
              {tablesReady && authenticated && (
                <>{resources.length} tài nguyên · {accounts.length} loại tài khoản</>
              )}
              {authenticated && health.supabaseConfigured && !tablesReady && 'Chạy SQL khởi tạo để tạo hai bảng dữ liệu.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trang chủ</span>
          </Link>
          <Link
            href="/tai-khoan"
            className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <span>Tài khoản</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          <Link
            href="/tai-nguyen"
            className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
          >
            <span>Tài nguyên</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
          {authenticated && (
            <button
              type="button"
              disabled={busy || uploadingFile}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-3.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/20"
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
              'mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm',
              notice.type === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-100'
            )}
          >
            <div className="flex items-center gap-2.5">
              {notice.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Đóng thông báo"
              className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Auth Gate */}
        {!authenticated ? (
          <div className="space-y-6">
            <div className="liquid-glass mx-auto max-w-md rounded-[18px] p-6 sm:p-8">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-skyaccent-soft/35 bg-skyaccent/15 text-skyaccent-soft">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-ink-primary">Đăng nhập quản trị</h2>
                  <p className="text-xs text-ink-secondary">
                    Đăng nhập để sửa tài khoản và tài nguyên.
                  </p>
                </div>
              </div>

              {!authConfigured ? (
                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
                  Đăng nhập quản trị hiện chưa khả dụng.
                </div>
              ) : (
                <form method="post" action="/api/admin/login" onSubmit={(e) => void handleLogin(e)} className="space-y-4">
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
                      ref={passwordInput}
                      maxLength={128}
                      disabled={loginBusy}
                      onChange={() => setLoginError('')}
                      placeholder="Nhập mật khẩu quản trị"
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
          </div>
        ) : (
          <>
            {/* Work-App Overview Row (KPIs + Compact Distribution Chart, inspired by Fragma rc26) */}
            <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-5">
                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-medium text-ink-muted">Tài nguyên DB</p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {resources.length}
                  </p>
                  <p className="mt-1 text-[11px] text-skyaccent-soft">9 định dạng hỗ trợ</p>
                </div>

                <div className="liquid-glass-subtle rounded-2xl p-4">
                  <p className="text-xs font-medium text-ink-muted">Tài khoản DB</p>
                  <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
                    {accounts.length}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-secondary">Ẩn giá · @zzzbyu</p>
                </div>

                <div className="liquid-glass-subtle col-span-2 flex flex-col justify-between rounded-2xl p-4 sm:col-span-1">
                  <p className="text-xs font-medium text-ink-muted">Thao tác nhanh</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={busy || uploadingFile}
                      onClick={() => void refreshAdminData()}
                      className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-2.5 text-[11px] font-medium text-ink-primary hover:border-skyaccent-soft/40 disabled:opacity-50"
                    >
                      <RefreshCw className={cn('h-3 w-3', busy && 'animate-spin')} aria-hidden="true" />
                      <span>Tải lại</span>
                    </button>
                    {tablesReady && (
                      <button
                        type="button"
                        disabled={busy || uploadingFile}
                        onClick={() => void handleSeedDatabase()}
                        className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-1 rounded-full border border-skyaccent-soft/40 bg-skyaccent/15 px-2.5 text-[11px] font-semibold text-skyaccent-soft hover:bg-skyaccent hover:text-[#09090b] disabled:opacity-50"
                      >
                        <UploadCloud className="h-3 w-3" aria-hidden="true" />
                        <span>Nạp mẫu</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Compact Bar Chart (Format or Category Distribution — pure CSS, 0 JS chart lib) */}
              <div className="liquid-glass-subtle rounded-2xl p-4 lg:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-skyaccent" aria-hidden="true" />
                    <span className="text-xs font-semibold text-ink-primary">
                      {tab === 'accounts'
                        ? 'Phân bố tài khoản theo nhóm'
                        : 'Phân bố tài nguyên theo định dạng'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-ink-muted">
                    {tab === 'accounts' ? `${accounts.length} mục` : `${resources.length} mục`}
                  </span>
                </div>

                {tab === 'accounts' ? (
                  <div className="grid grid-cols-5 items-end gap-2 pt-1">
                    {accountCategoryStats.map((s) => (
                      <button
                        key={s.category}
                        type="button"
                        onClick={() =>
                          setAccFilterCat((prev) => (prev === s.category ? 'all' : s.category))
                        }
                        className="group flex flex-col items-center gap-1.5 text-center"
                      >
                        <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                          {s.count}
                        </span>
                        <div className="flex h-12 w-full items-end rounded-lg bg-white/[0.04] p-1">
                          <span
                            style={{ height: `${Math.max(s.count ? 18 : 6, s.pct)}%` }}
                            className={cn(
                              'w-full rounded-md transition-all duration-300',
                              accFilterCat === s.category
                                ? 'bg-skyaccent'
                                : 'bg-skyaccent/45 group-hover:bg-skyaccent/75'
                            )}
                          />
                        </div>
                        <span className="truncate text-[10px] text-ink-secondary">{s.label}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-9 items-end gap-1.5 pt-1">
                    {resourceFormatStats.map((s) => (
                      <button
                        key={s.format}
                        type="button"
                        onClick={() =>
                          setResFilterFmt((prev) => (prev === s.format ? 'all' : s.format))
                        }
                        className="group flex flex-col items-center gap-1 text-center"
                      >
                        <span className="font-mono text-[10px] tabular-nums text-ink-secondary">
                          {s.count}
                        </span>
                        <div className="flex h-12 w-full items-end rounded-md bg-white/[0.04] p-0.5">
                          <span
                            style={{ height: `${Math.max(s.count ? 18 : 6, s.pct)}%` }}
                            className={cn(
                              'w-full rounded-sm transition-all duration-300',
                              resFilterFmt === s.format
                                ? 'bg-skyaccent'
                                : 'bg-skyaccent/45 group-hover:bg-skyaccent/75'
                            )}
                          />
                        </div>
                        <span className="font-mono text-[9px] text-ink-secondary">{s.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Admin Tabs */}
            <div
              role="tablist"
              aria-label="Chọn khu vực quản trị"
              className="liquid-glass-subtle no-scrollbar mb-6 inline-flex w-fit max-w-full overflow-x-auto rounded-full p-1"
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
                  'inline-flex min-h-[44px] md:min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm',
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
                  'inline-flex min-h-[44px] md:min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm',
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
                  'inline-flex min-h-[44px] md:min-h-[42px] shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm',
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-ink-primary">
                      {editingResId
                        ? 'Chỉnh sửa tài nguyên'
                        : 'Thêm Skill AI / Tài liệu / Link / Phần mềm'}
                    </h2>
                    {editingResId && (
                      <button
                        type="button"
                        disabled={uploadingFile}
                        onClick={resetResourceForm}
                        className="inline-flex min-h-[44px] md:min-h-[32px] items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs text-ink-secondary hover:text-ink-primary"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hủy sửa</span>
                      </button>
                    )}
                  </div>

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
                            'min-h-[44px] md:min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors',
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
                            'min-h-[44px] md:min-h-[38px] rounded-lg border px-3 font-mono text-xs font-semibold transition-colors',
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

                  {/* Upload trực tiếp file hoặc cả thư mục từ máy lên Supabase Storage */}
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-ink-primary/90">
                      Tải file / thư mục trực tiếp từ máy (tối đa 50MB — tự điền link tải)
                    </span>
                    <div
                      onClick={() => {
                        if (!uploadingFile && !busy) fileInputRef.current?.click();
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverFile(true);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setDragOverFile(false);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverFile(false);
                        void handleDropUpload(e.dataTransfer);
                      }}
                      className={cn(
                        'flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed px-4 py-4 text-center transition-colors',
                        dragOverFile
                          ? 'border-skyaccent bg-skyaccent/15 text-ink-primary'
                          : 'border-white/20 bg-white/[0.03] text-ink-secondary hover:border-skyaccent-soft/45 hover:bg-white/[0.05]'
                      )}
                    >
                      <input
                        ref={fileInputRef}
                        id="res-file-upload"
                        type="file"
                        disabled={uploadingFile || busy}
                        onChange={(e) => {
                          const picked = e.target.files?.[0];
                          if (picked) void handleLocalFileUpload(picked);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                      <input
                        ref={folderInputRef}
                        id="res-folder-upload"
                        type="file"
                        multiple
                        disabled={uploadingFile || busy}
                        onChange={(e) => {
                          const list = e.target.files;
                          if (list && list.length > 0) {
                            try {
                              const payload = extractFolderFromFileList(list);
                              void handleFolderUpload(payload.folderName, payload.entries);
                            } catch (err) {
                              setNotice({
                                type: 'error',
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : 'Không thể đọc thư mục đã chọn.',
                              });
                              play('error');
                            }
                          }
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                      {uploadingFile ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin text-skyaccent" aria-hidden="true" />
                          <span className="text-xs font-medium text-skyaccent-soft">
                            {uploadStatusText || 'Đang tải file lên Supabase Storage...'}
                          </span>
                        </>
                      ) : uploadedFileName ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                          <span className="text-xs font-medium text-emerald-200">
                            Đã tải lên: {uploadedFileName} ({resFileSize})
                          </span>
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={(e) => {
                                e.stopPropagation();
                                fileInputRef.current?.click();
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/45 hover:bg-white/[0.1]"
                            >
                              <UploadCloud className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
                              Chọn file khác
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={(e) => {
                                e.stopPropagation();
                                folderInputRef.current?.click();
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/45 hover:bg-white/[0.1]"
                            >
                              <FolderUp className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
                              Chọn thư mục khác
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="h-5 w-5 text-skyaccent" aria-hidden="true" />
                          <span className="text-xs font-medium text-ink-primary">
                            Kéo thả file / cả thư mục vào đây
                          </span>
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={(e) => {
                                e.stopPropagation();
                                fileInputRef.current?.click();
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-medium text-ink-primary transition-colors hover:border-skyaccent-soft/45 hover:bg-white/[0.1]"
                            >
                              <UploadCloud className="h-3.5 w-3.5 text-skyaccent" aria-hidden="true" />
                              Chọn file
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={(e) => {
                                e.stopPropagation();
                                folderInputRef.current?.click();
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3.5 text-xs font-medium text-skyaccent-soft transition-colors hover:bg-skyaccent/25"
                            >
                              <FolderUp className="h-3.5 w-3.5" aria-hidden="true" />
                              Chọn thư mục
                            </button>
                          </div>
                          <span className="text-[11px] text-ink-muted">
                            Hỗ trợ ALL FILE ≤ 50MB · thư mục tự nén .zip
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="res-external" className="block text-xs font-medium text-ink-primary/90">
                        Link web (https://...)
                      </label>
                      <input
                        id="res-external"
                        type="url"
                        maxLength={500}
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
                        maxLength={500}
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
                      disabled={busy || uploadingFile || !tablesReady}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{editingResId ? 'Cập nhật lên Supabase' : 'Lưu lên Supabase'}</span>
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

                {/* Preview + Filtered DB List */}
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
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink-primary">
                        Đang lưu trong DB ({filteredResources.length}/{resources.length})
                      </h3>
                      {resources.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadJson('free-resources-backup.json', resources)}
                          className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-1 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 text-xs font-semibold text-skyaccent-soft"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sao lưu JSON</span>
                        </button>
                      )}
                    </div>

                    {/* Advanced filter bar (Search + Format select) */}
                    <div className="mb-3 flex gap-2">
                      <div className="relative flex-1">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={resSearch}
                          onChange={(e) => setResSearch(e.target.value)}
                          placeholder="Lọc nhanh..."
                          aria-label="Lọc danh sách tài nguyên"
                          className="min-h-[44px] md:min-h-[38px] w-full rounded-xl border border-white/15 bg-white/[0.04] pl-8 pr-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/65 focus:outline-none"
                        />
                      </div>
                      <select
                        value={resFilterFmt}
                        onChange={(e) => setResFilterFmt(e.target.value as 'all' | ResourceFormat)}
                        aria-label="Lọc theo định dạng"
                        className="min-h-[44px] md:min-h-[38px] rounded-xl border border-white/15 bg-[#121216] px-2.5 font-mono text-xs text-ink-primary focus:border-skyaccent/65 focus:outline-none"
                      >
                        <option value="all">Mọi loại</option>
                        {RESOURCE_FORMATS.map((fmt) => (
                          <option key={fmt} value={fmt}>
                            {RESOURCE_FORMAT_META[fmt].shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    {filteredResources.length === 0 ? (
                      <p className="py-4 text-xs leading-relaxed text-ink-secondary">
                        {resources.length === 0
                          ? 'Bảng free_resources đang trống. Bấm "Nạp mẫu" hoặc thêm mục mới.'
                          : 'Không có bản ghi khớp bộ lọc hiện tại.'}
                      </p>
                    ) : (
                      <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                        {filteredResources.map((item) => (
                          <li
                            key={item.id}
                            className={cn(
                              'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5',
                              editingResId === item.id
                                ? 'border-skyaccent-soft/50 bg-skyaccent/10'
                                : 'border-white/12 bg-white/[0.04]'
                            )}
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
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={busy || uploadingFile}
                                onClick={() => startEditResource(item)}
                                aria-label={`Sửa ${item.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-white/10 hover:text-skyaccent-soft disabled:opacity-40"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={busy || uploadingFile}
                                onClick={() => void handleDeleteResource(item)}
                                aria-label={`Xóa ${item.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-ink-primary">
                      {editingAccId
                        ? 'Chỉnh sửa sản phẩm tài khoản'
                        : 'Thêm sản phẩm tài khoản (không công khai giá)'}
                    </h2>
                    {editingAccId && (
                      <button
                        type="button"
                        onClick={resetAccountForm}
                        className="inline-flex min-h-[44px] md:min-h-[32px] items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs text-ink-secondary hover:text-ink-primary"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hủy sửa</span>
                      </button>
                    )}
                  </div>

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
                            'min-h-[44px] md:min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors',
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
                    disabled={busy || uploadingFile || !tablesReady}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-skyaccent px-5 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{editingAccId ? 'Cập nhật lên Supabase' : 'Lưu lên Supabase'}</span>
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
                            src={catalogLogo(accountPreview.logo)}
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
                      <div className="mt-4 inline-flex min-h-[44px] md:min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-skyaccent-soft/35 bg-skyaccent/15 text-xs font-semibold text-skyaccent-soft">
                        <span>Liên hệ giá · {TELEGRAM_STORE_CONTACT.handle}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                    </div>
                  </div>

                  <div className="liquid-glass rounded-[22px] p-5 sm:p-6">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-ink-primary">
                        Đang lưu trong DB ({filteredAccounts.length}/{accounts.length})
                      </h3>
                      {accounts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadJson('account-offers-backup.json', accounts)}
                          className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-1 rounded-full border border-skyaccent-soft/35 bg-skyaccent/15 px-3 text-xs font-semibold text-skyaccent-soft"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sao lưu JSON</span>
                        </button>
                      )}
                    </div>

                    {/* Advanced filter bar */}
                    <div className="mb-3 flex gap-2">
                      <div className="relative flex-1">
                        <Search
                          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={accSearch}
                          onChange={(e) => setAccSearch(e.target.value)}
                          placeholder="Tìm tài khoản..."
                          aria-label="Lọc danh sách tài khoản"
                          className="min-h-[44px] md:min-h-[38px] w-full rounded-xl border border-white/15 bg-white/[0.04] pl-8 pr-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-skyaccent/65 focus:outline-none"
                        />
                      </div>
                      <select
                        value={accFilterCat}
                        onChange={(e) => setAccFilterCat(e.target.value as 'all' | AccountCategory)}
                        aria-label="Lọc theo danh mục"
                        className="min-h-[44px] md:min-h-[38px] rounded-xl border border-white/15 bg-[#121216] px-2.5 text-xs text-ink-primary focus:border-skyaccent/65 focus:outline-none"
                      >
                        <option value="all">Tất cả</option>
                        <option value="ai">AI</option>
                        <option value="design">Thiết kế</option>
                        <option value="study">Học tập</option>
                        <option value="media">Giải trí</option>
                        <option value="custom">Khác</option>
                      </select>
                    </div>

                    {filteredAccounts.length === 0 ? (
                      <p className="py-4 text-xs leading-relaxed text-ink-secondary">
                        {accounts.length === 0
                          ? 'Bảng account_offers đang trống. Bấm "Nạp mẫu" hoặc thêm sản phẩm mới.'
                          : 'Không có sản phẩm khớp bộ lọc hiện tại.'}
                      </p>
                    ) : (
                      <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                        {filteredAccounts.map((item) => (
                          <li
                            key={item.id}
                            className={cn(
                              'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5',
                              editingAccId === item.id
                                ? 'border-skyaccent-soft/50 bg-skyaccent/10'
                                : 'border-white/12 bg-white/[0.04]'
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <Image
                                src={catalogLogo(item.logo)}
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
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={busy || uploadingFile}
                                onClick={() => startEditAccount(item)}
                                aria-label={`Sửa ${item.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-white/10 hover:text-skyaccent-soft disabled:opacity-40"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={busy || uploadingFile}
                                onClick={() => void handleDeleteAccount(item)}
                                aria-label={`Xóa ${item.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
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
                      SQL Schema Supabase (chạy 1 lần duy nhất)
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Dán vào Vercel Query (bỏ tick Read-only) hoặc Supabase SQL Editor rồi bấm Run.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyText('sql-schema', schemaSql ?? '')}
                    className="inline-flex min-h-[44px] md:min-h-[42px] items-center gap-2 rounded-full bg-skyaccent px-4 text-xs font-semibold text-[#09090b] transition-colors hover:bg-skyaccent-soft"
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
                  <code>{schemaSql ?? ''}</code>
                </pre>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
