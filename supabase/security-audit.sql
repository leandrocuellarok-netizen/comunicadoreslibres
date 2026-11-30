-- Read-only Supabase security diagnostic for Comunicadores Libres.
-- Run in the Supabase SQL Editor. This query reports drift; it changes no data or policy.

with anonymous_write_policies as (
  select schemaname, tablename, policyname, cmd
  from pg_catalog.pg_policies
  where (
    (schemaname = 'public' and tablename = 'articles')
    or (schemaname = 'storage' and tablename = 'objects')
  )
    and upper(cmd) in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    and (
      'anon' = any(roles)
      or 'public' = any(roles)
    )
),
anonymous_write_grants as (
  select grantee, table_schema, table_name, privilege_type
  from information_schema.role_table_grants
  where lower(grantee) in ('anon', 'public')
    and (
      (table_schema = 'public' and table_name = 'articles')
      or (table_schema = 'storage' and table_name = 'objects')
    )
    and upper(privilege_type) in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'TRIGGER')
),
article_table as (
  select coalesce((
    select c.relrowsecurity
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'articles'
  ), false) as rls_enabled
),
image_bucket as (
  select
    exists (
      select 1
      from storage.buckets
      where id = 'cl-article-images'
    ) as bucket_exists,
    coalesce((
      select public
        and file_size_limit = 8388608
        and allowed_mime_types @> array[
          'image/jpeg', 'image/png', 'image/webp', 'image/avif'
        ]::text[]
      from storage.buckets
      where id = 'cl-article-images'
    ), false) as configuration_ok
)
select
  'anonymous_write_policies' as check_name,
  case when count(*) = 0 then 'PASS' else 'FAIL' end as status,
  coalesce(
    string_agg(format('%s.%s: %s (%s)', schemaname, tablename, policyname, cmd), '; '),
    'No anonymous or PUBLIC write policies found on articles or storage objects.'
  ) as detail
from anonymous_write_policies
union all
select
  'anonymous_write_grants',
  case when count(*) = 0 then 'PASS' else 'FAIL' end,
  coalesce(
    string_agg(format('%s.%s: %s granted to %s', table_schema, table_name, privilege_type, grantee), '; '),
    'No anonymous or PUBLIC write privileges found on articles or storage objects.'
  )
from anonymous_write_grants
union all
select
  'articles_rls',
  case when rls_enabled then 'PASS' else 'FAIL' end,
  case when rls_enabled then 'RLS is enabled on public.articles.'
       else 'RLS is disabled or the public.articles table is missing.' end
from article_table
union all
select
  'article_image_bucket',
  case when bucket_exists and configuration_ok then 'PASS' else 'FAIL' end,
  case
    when not bucket_exists then 'The cl-article-images bucket is missing.'
    when configuration_ok then 'Public bucket, 8 MiB limit, and JPG/PNG/WebP/AVIF MIME types verified.'
    else 'Bucket visibility, size limit, or allowed MIME types differ from the expected configuration.'
  end
from image_bucket;
