-- Add isolated journalist contributor permissions.
-- Existing editorial users keep the current editor policies.
alter table public.articles
  add column if not exists created_by uuid references auth.users(id) on delete set null;

create index if not exists articles_created_by_idx on public.articles(created_by);

drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles"
  on public.articles for select
  to anon, authenticated
  using (
    published = true
    or (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'editor'
    or (
      (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'contributor'
      and created_by = (select auth.uid())
      and published = false
    )
  );

create policy "Contributors can insert own drafts"
  on public.articles for insert
  to authenticated
  with check (
    (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'contributor'
    and created_by = (select auth.uid())
    and published = false
    and coalesce(featured, false) = false
  );

create policy "Contributors can update own drafts"
  on public.articles for update
  to authenticated
  using (
    (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'contributor'
    and created_by = (select auth.uid())
    and published = false
  )
  with check (
    (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'contributor'
    and created_by = (select auth.uid())
    and published = false
    and coalesce(featured, false) = false
  );

create policy "Contributors can upload own article images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'cl-article-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'contributor'
  );

create policy "Contributors can delete own article images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cl-article-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'contributor'
  );
