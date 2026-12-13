-- Applied to the Credit project as migration 20261213023021.
-- Single-recipient pilot prerequisites. Existing personal delivery logs stay intact.
create table if not exists public.reminder_recipients (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.reminder_recipients enable row level security;
revoke all on public.reminder_recipients from public, anon, authenticated;
grant select,insert,update,delete on public.reminder_recipients to service_role;
