-- Private subscriber registry for the Comunicadores Libres weekly Radar.
-- Applied to the linked Supabase project as migration create_private_radar_subscribers.
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  is_active boolean not null default true,
  source text not null default 'comunicadores-libres',
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists newsletter_subscribers_active_created_idx
  on public.newsletter_subscribers (created_at desc)
  where is_active = true;

alter table public.newsletter_subscribers enable row level security;
revoke all on table public.newsletter_subscribers from anon, authenticated, public;
grant all on table public.newsletter_subscribers to service_role;

create or replace function public.enforce_newsletter_subscriber_limit()
returns trigger
language plpgsql
as $$
begin
  perform pg_advisory_xact_lock(hashtext('comunicadores_libres_newsletter_subscribers'));
  if (select count(*) from public.newsletter_subscribers where is_active = true) >= 20 then
    raise exception 'newsletter_capacity_reached';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_newsletter_subscriber_limit() from public, anon, authenticated;

drop trigger if exists newsletter_subscriber_capacity_guard on public.newsletter_subscribers;
create trigger newsletter_subscriber_capacity_guard
before insert on public.newsletter_subscribers
for each row execute function public.enforce_newsletter_subscriber_limit();
