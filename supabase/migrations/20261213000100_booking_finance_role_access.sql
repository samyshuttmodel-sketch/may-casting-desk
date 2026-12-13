-- Enforce role-specific visibility for booking financial data.
-- Admin receives full booking rows; bookers receive operational fields only;
-- each model receives only their own booking and its net fee.
create or replace function public.get_visible_bookings(_booking_id uuid default null)
returns setof jsonb
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when public.has_role((select auth.uid()), 'admin') then
        to_jsonb(b) || jsonb_build_object(
          'models', jsonb_build_object('full_name', m.full_name, 'artistic_name', m.artistic_name, 'whatsapp', m.whatsapp)
        )
      when public.has_role((select auth.uid()), 'booker') then
        (to_jsonb(b) - array['fee','commission_pct','agency_amount','model_net','payment_method','payment_due']::text[])
        || jsonb_build_object(
          'models', jsonb_build_object('full_name', m.full_name, 'artistic_name', m.artistic_name, 'whatsapp', m.whatsapp)
        )
      else
        (to_jsonb(b) - array['fee','commission_pct','agency_amount','payment_method','payment_due','contact','notes','created_by','contract_path']::text[])
        || jsonb_build_object(
          'models', jsonb_build_object('full_name', m.full_name, 'artistic_name', m.artistic_name, 'whatsapp', null)
        )
        || jsonb_build_object('model_net', b.model_net)
    end
  from public.bookings b
  join public.models m on m.id = b.model_id
  where (_booking_id is null or b.id = _booking_id)
    and (
      public.has_role((select auth.uid()), 'admin')
      or public.has_role((select auth.uid()), 'booker')
      or b.model_id = (select public.my_model_id())
    )
  order by b.work_date asc nulls last, b.created_at desc;
$$;

revoke all on function public.get_visible_bookings(uuid) from public, anon;
grant execute on function public.get_visible_bookings(uuid) to authenticated;

-- Prevent non-admin staff from inserting or changing cachê/commission values.
create or replace function public.guard_booking_financial_writes()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    if tg_op = 'INSERT' and (
      coalesce(new.fee, 0) <> 0
      or coalesce(new.commission_pct, 30) <> 30
      or new.payment_method is not null
      or new.payment_due is not null
    ) then
      raise exception 'Somente o administrador pode definir valores financeiros do booking.'
        using errcode = '42501';
    end if;

    if tg_op = 'UPDATE' and (
      new.fee is distinct from old.fee
      or new.commission_pct is distinct from old.commission_pct
      or new.payment_method is distinct from old.payment_method
      or new.payment_due is distinct from old.payment_due
    ) then
      raise exception 'Somente o administrador pode alterar valores financeiros do booking.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_booking_financial_writes() from public, anon, authenticated;
drop trigger if exists bookings_financial_write_guard on public.bookings;
create trigger bookings_financial_write_guard
before insert or update on public.bookings
for each row execute function public.guard_booking_financial_writes();

-- Remove table-wide SELECT and grant only non-financial columns.
-- Financial columns are returned solely by the authenticated, role-aware RPC.
revoke select on public.bookings from anon, authenticated;
grant select (
  id, casting_id, participant_id, model_id, client, brand, project,
  work_date, arrival_time, work_time, location, contact, wardrobe, beauty,
  production, transport, food, briefing, notes, contract_path, status,
  created_by, created_at, updated_at
) on public.bookings to authenticated;

-- Keep row-level restrictions in force for all directly selectable columns.
alter table public.bookings enable row level security;
