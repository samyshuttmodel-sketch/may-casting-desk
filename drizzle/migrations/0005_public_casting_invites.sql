-- Public, read-only casting preview for external invitations.
-- Internal notes, creator IDs and operational metadata are never exposed.
create or replace function public.get_public_casting_invite(_casting_id uuid)
returns jsonb language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'id', c.id, 'title', c.title, 'client', coalesce(c.client, c.brand),
    'job_type', c.job_type, 'description', c.description, 'desired_profile', c.desired_profile,
    'gender_req', c.gender_req, 'age_min', c.age_min, 'age_max', c.age_max,
    'height_min', c.height_min, 'height_max', c.height_max, 'dress_size', c.dress_size,
    'categories', c.categories, 'city', c.city, 'location', c.location,
    'event_date', c.event_date, 'event_time', c.event_time,
    'fee', case when c.show_fee then c.fee else null end, 'show_fee', c.show_fee,
    'payment_method', c.payment_method, 'deadline', c.deadline,
    'status', c.status, 'mode', c.mode
  )
  from public.castings c
  where c.id = _casting_id and c.status not in ('rascunho','cancelado','finalizado')
  limit 1;
$$;
revoke execute on function public.get_public_casting_invite(uuid) from public;
grant execute on function public.get_public_casting_invite(uuid) to anon, authenticated;
