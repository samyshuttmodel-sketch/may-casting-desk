-- Prevent public signups from receiving administrative privileges.
-- Existing roles are intentionally unchanged; provision trusted admins out of band.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_roles(user_id, role)
  values (new.id, 'model');
  return new;
end
$$;
