-- Allow authenticated recipients of an external casting URL to read that
-- single casting even before they have a participant row. The UUID in the
-- WhatsApp link acts as an unguessable, read-only invitation reference.
create or replace function public.get_casting_for_invite(_casting_id uuid)
returns setof public.castings
language sql
stable
security definer
set search_path = public
as $$
  select c.*
  from public.castings c
  where c.id = _casting_id
    and auth.uid() is not null
  limit 1;
$$;

revoke all on function public.get_casting_for_invite(uuid) from public, anon;
grant execute on function public.get_casting_for_invite(uuid) to authenticated;
