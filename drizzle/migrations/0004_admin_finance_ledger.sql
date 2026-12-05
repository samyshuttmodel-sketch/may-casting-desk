-- Admin-only agency finance ledger.
-- Idempotent because the initial table was provisioned directly before this
-- migration was added to the repository. Existing financial rows are preserved.
create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('entrada','saida')),
  category text not null,
  description text not null,
  counterparty text,
  amount numeric(12,2) not null check (amount > 0),
  due_date date,
  settled_at date,
  payment_method text,
  reference text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists finance_entries_direction_idx on public.finance_entries(direction);
create index if not exists finance_entries_due_date_idx on public.finance_entries(due_date);
create index if not exists finance_entries_settled_at_idx on public.finance_entries(settled_at);
create index if not exists finance_entries_category_idx on public.finance_entries(category);

alter table public.finance_entries enable row level security;
revoke all on public.finance_entries from anon, authenticated;
grant select, insert, update, delete on public.finance_entries to authenticated;
grant all on public.finance_entries to service_role;

drop policy if exists "finance admin select" on public.finance_entries;
drop policy if exists "finance admin insert" on public.finance_entries;
drop policy if exists "finance admin update" on public.finance_entries;
drop policy if exists "finance admin delete" on public.finance_entries;

create policy "finance admin select" on public.finance_entries
for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "finance admin insert" on public.finance_entries
for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "finance admin update" on public.finance_entries
for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "finance admin delete" on public.finance_entries
for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.set_finance_entry_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists finance_entries_updated_at on public.finance_entries;
create trigger finance_entries_updated_at
before update on public.finance_entries
for each row execute function public.set_finance_entry_updated_at();
