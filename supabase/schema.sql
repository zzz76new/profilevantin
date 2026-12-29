-- Schema cho Supabase / PostgreSQL (My Web Portfolio-ZZZ)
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

-- Bật Row Level Security (RLS) chuẩn bảo mật Supabase:
-- - Chỉ cho phép đọc công khai (SELECT).
-- - Mọi thao tác thêm/sửa/xóa chỉ thực hiện qua server API dùng service_role key.
alter table public.account_offers enable row level security;
alter table public.free_resources enable row level security;

drop policy if exists "Public read account_offers" on public.account_offers;
create policy "Public read account_offers"
  on public.account_offers
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read free_resources" on public.free_resources;
create policy "Public read free_resources"
  on public.free_resources
  for select
  to anon, authenticated
  using (true);
