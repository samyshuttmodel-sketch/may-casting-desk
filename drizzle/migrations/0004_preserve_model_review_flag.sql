-- Prevent a model from clearing the staff review flag through profile updates.
create or replace function public.guard_model_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  if not public.is_staff(auth.uid()) then
    -- Models cannot change staff-controlled review fields.
    new.status := old.status;
    new.review_notes := old.review_notes;
    new.minor_reviewed := old.minor_reviewed;
    new.is_demo := old.is_demo;
    new.user_id := old.user_id;
    new.pending_review := old.pending_review;

    if old.status = 'ajustes' then
      new.status := 'pendente';
    end if;

    if old.status = 'aprovado' and (
      new.full_name is distinct from old.full_name or
      new.birth_date is distinct from old.birth_date or
      new.height_cm is distinct from old.height_cm or
      new.bust_cm is distinct from old.bust_cm or
      new.waist_cm is distinct from old.waist_cm or
      new.hips_cm is distinct from old.hips_cm or
      new.dress_size is distinct from old.dress_size or
      new.shoe_size is distinct from old.shoe_size or
      new.categories is distinct from old.categories or
      new.avatar_path is distinct from old.avatar_path
    ) then
      new.pending_review := true;
    end if;

    if new.guardian_consent and not old.guardian_consent then
      new.guardian_consent_at := now();
    end if;
  end if;
  return new;
end
$$;
