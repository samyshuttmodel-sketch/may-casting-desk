-- Allow completed model profiles to pre-apply to open castings before agency approval.
-- The model remains pending in the agency review queue; this does not approve the profile.
create or replace function public.apply_to_casting(_casting_id uuid, _availability text, _message text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  mid uuid;
  c record;
  pid uuid;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para manifestar interesse neste casting.';
  end if;

  if length(trim(coalesce(_availability, ''))) < 3 or length(_availability) > 500 then
    raise exception 'Informe sua disponibilidade (3 a 500 caracteres).';
  end if;
  if length(coalesce(_message, '')) > 1000 then
    raise exception 'A mensagem deve ter no máximo 1000 caracteres.';
  end if;

  select id into mid
  from public.models
  where user_id = auth.uid()
    and status in ('pendente', 'ajustes', 'aprovado')
  limit 1;

  if mid is null then
    raise exception 'Complete seu cadastro de modelo para manifestar interesse neste casting.';
  end if;

  select * into c from public.castings where id = _casting_id;
  if c is null or c.mode <> 'aberto' or c.status not in ('aberto','inscricoes_abertas') then
    raise exception 'Casting não está aberto para inscrições.';
  end if;
  if c.deadline is not null and c.deadline < current_date then
    raise exception 'O prazo de inscrição terminou.';
  end if;

  insert into public.casting_participants(
    casting_id, model_id, source, status, availability_note, model_message, responded_at
  )
  values (
    _casting_id, mid, 'inscricao', 'inscrito',
    left(trim(_availability), 500), left(trim(coalesce(_message, '')), 1000), now()
  )
  on conflict (casting_id, model_id) do nothing
  returning id into pid;

  if pid is null then
    raise exception 'Você já possui uma participação registrada neste casting.';
  end if;

  return pid;
end;
$$;

-- Authenticated users with a model profile can view open public castings,
-- even while their profile is awaiting agency approval.
drop policy if exists "castings select" on public.castings;
create policy "castings select" on public.castings
for select to authenticated
using (
  (select public.is_staff((select auth.uid())))
  or (
    mode = 'aberto'
    and status in ('aberto','inscricoes_abertas')
    and exists (
      select 1 from public.models m
      where m.user_id = (select auth.uid())
        and m.status in ('pendente','ajustes','aprovado')
    )
  )
  or id in (select public.my_casting_ids())
);

revoke execute on function public.apply_to_casting(uuid,text,text) from public, anon;
grant execute on function public.apply_to_casting(uuid,text,text) to authenticated;
