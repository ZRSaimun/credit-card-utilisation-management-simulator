create table if not exists public.reminder_recipients (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reminder_cards (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.reminder_recipients(id) on delete cascade,
  card_name text not null,
  due_day smallint not null check (due_day between 1 and 31),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.dd_reminder_log (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.reminder_recipients(id) on delete cascade,
  reminder_date date not null,
  due_date date not null,
  card_names text[] not null,
  sent_at timestamptz not null default now(),
  unique (recipient_id, due_date)
);

alter table public.reminder_recipients enable row level security;
alter table public.reminder_cards enable row level security;
alter table public.dd_reminder_log enable row level security;


