-- Applied to the Credit project as migration 20261213023029.
-- Explicit statement/collection dates only: never infer next month's deadline.
create table public.payment_reminder_deadlines (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.reminder_recipients(id) on delete cascade,
  card_name text not null check (length(card_name) between 1 and 100),
  due_date date not null,
  event_kind text not null check (event_kind in ('payment_due', 'direct_debit')),
  verified boolean not null default false,
  enabled boolean not null default true,
  user_marked_resolved boolean not null default false,
  created_at timestamptz not null default now(),
  unique(recipient_id, card_name, due_date, event_kind)
);
create index payment_reminder_deadlines_due on public.payment_reminder_deadlines(due_date) where enabled and verified and not user_marked_resolved;
create table public.payment_reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  deadline_id uuid not null references public.payment_reminder_deadlines(id) on delete cascade,
  due_date date not null,
  event_kind text not null check (event_kind in ('payment_due', 'direct_debit')),
  lead_days smallint not null check (lead_days in (14, 1, 0)),
  provider_message_id text not null,
  accepted_at timestamptz not null default now(),
  unique(deadline_id, due_date, event_kind, lead_days)
);
alter table public.payment_reminder_deadlines enable row level security;
alter table public.payment_reminder_deliveries enable row level security;
revoke all on public.payment_reminder_deadlines, public.payment_reminder_deliveries from public, anon, authenticated;
grant select, insert, update, delete on public.payment_reminder_deadlines, public.payment_reminder_deliveries to service_role;
comment on table public.payment_reminder_deliveries is 'Provider acceptance only; not proof of inbox delivery, reading or payment.';
