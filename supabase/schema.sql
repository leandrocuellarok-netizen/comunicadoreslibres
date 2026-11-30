-- Comunicadores Libres: central editorial database
-- Run this entire script in Supabase SQL Editor.

create table if not exists public.articles (
  id text primary key,
  title text not null,
  category text not null,
  author text not null default 'Redacción',
  date date not null default current_date,
  excerpt text not null default '',
  body text not null default '',
  published boolean not null default false,
  featured boolean not null default false,
  image text,
  "imageAlt" text,
  "imageCredit" text,
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep the bootstrap schema aligned with the metadata fields written by src/App.tsx.
-- IF NOT EXISTS makes this safe to run against databases that already have these columns.
alter table public.articles
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists slug text,
  add column if not exists keywords text[] not null default '{}',
  add column if not exists og_image text,
  add column if not exists geo_region text,
  add column if not exists geo_place text;

alter table public.articles enable row level security;

drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles"
on public.articles for select
to anon, authenticated
using (
  published = true
  or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor'
);

drop policy if exists "Authenticated editors can insert articles" on public.articles;
create policy "Authenticated editors can insert articles"
on public.articles for insert
to authenticated
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor');

drop policy if exists "Authenticated editors can update articles" on public.articles;
create policy "Authenticated editors can update articles"
on public.articles for update
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor');

drop policy if exists "Authenticated editors can delete articles" on public.articles;
create policy "Authenticated editors can delete articles"
on public.articles for delete
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor');

-- Public image bucket. Only users with the editor app_metadata role may manage files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cl-article-images',
  'cl-article-images',
  true,
  8388608,
  ARRAY['image/jpeg','image/png','image/webp','image/avif']::text[]
)
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/avif']::text[];

drop policy if exists "Public can view article images" on storage.objects;
create policy "Public can view article images"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'cl-article-images');

drop policy if exists "Authenticated editors can upload article images" on storage.objects;
create policy "Authenticated editors can upload article images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'cl-article-images'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor'
);

drop policy if exists "Authenticated editors can update article images" on storage.objects;
create policy "Authenticated editors can update article images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'cl-article-images'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor'
)
with check (
  bucket_id = 'cl-article-images'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor'
);

drop policy if exists "Authenticated editors can delete article images" on storage.objects;
create policy "Authenticated editors can delete article images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'cl-article-images'
  and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'editor'
);
