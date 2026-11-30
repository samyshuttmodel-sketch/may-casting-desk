
create type public.app_role as enum ('admin','booker','model');
create type public.model_status as enum ('pendente','aprovado','reprovado','ajustes');
create type public.casting_status as enum ('rascunho','aberto','convites_enviados','inscricoes_abertas','em_selecao','selecionados','reserva','finalizado','cancelado');
create type public.participation_status as enum ('inscrito','convite_recebido','aguardando_resposta','disponivel','indisponivel','selecionado','pre_selecionado','reserva','reprovado','confirmado','contratado','info_solicitada');
create type public.booking_status as enum ('pre_booking','aguardando_confirmacao','confirmado','em_andamento','realizado','aguardando_pagamento','pago','cancelado');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','booker'))
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.is_staff(uuid) to authenticated, service_role;

create policy "Ver próprios papéis ou admin vê todos" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));

-- signup: first user admin, others model
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  else
    insert into public.user_roles(user_id, role) values (new.id, 'model');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- MODELS
create table public.models (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  full_name text not null,
  artistic_name text,
  gender text,
  birth_date date,
  height_cm int,
  bust_cm int, waist_cm int, hips_cm int,
  dress_size text, shoe_size text,
  city text, state text,
  instagram text, whatsapp text,
  categories text[] not null default '{}',
  availability text not null default 'disponivel',
  bio text,
  avatar_path text,
  status model_status not null default 'pendente',
  review_notes text,
  pending_review boolean not null default false,
  guardian_name text, guardian_phone text, guardian_relation text,
  guardian_consent boolean not null default false,
  guardian_consent_at timestamptz,
  minor_reviewed boolean not null default false,
  data_consent boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index models_status_idx on public.models(status);
create index models_city_idx on public.models(city);
grant select, insert, update, delete on public.models to authenticated;
grant all on public.models to service_role;
alter table public.models enable row level security;
create policy "models select" on public.models for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff((select auth.uid()))));
create policy "models insert" on public.models for insert to authenticated
with check ((user_id = (select auth.uid()) and status = 'pendente') or (select public.is_staff((select auth.uid()))));
create policy "models update" on public.models for update to authenticated
using (user_id = (select auth.uid()) or (select public.is_staff((select auth.uid()))))
with check (user_id = (select auth.uid()) or (select public.is_staff((select auth.uid()))));
create policy "models delete" on public.models for delete to authenticated
using ((select public.has_role((select auth.uid()),'admin')));

create or replace function public.guard_model_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not public.is_staff(auth.uid()) then
    -- model cannot change review fields
    new.status := old.status;
    new.review_notes := old.review_notes;
    new.minor_reviewed := old.minor_reviewed;
    new.is_demo := old.is_demo;
    new.user_id := old.user_id;
    if old.status = 'ajustes' then
      new.status := 'pendente';
    end if;
    if old.status = 'aprovado' and (
      new.full_name is distinct from old.full_name or new.birth_date is distinct from old.birth_date or
      new.height_cm is distinct from old.height_cm or new.bust_cm is distinct from old.bust_cm or
      new.waist_cm is distinct from old.waist_cm or new.hips_cm is distinct from old.hips_cm or
      new.dress_size is distinct from old.dress_size or new.shoe_size is distinct from old.shoe_size or
      new.categories is distinct from old.categories or new.avatar_path is distinct from old.avatar_path) then
      new.pending_review := true;
    end if;
    if new.guardian_consent and not old.guardian_consent then new.guardian_consent_at := now(); end if;
  end if;
  return new;
end $$;
create trigger models_guard before update on public.models for each row execute function public.guard_model_update();

-- MEDIA
create table public.model_media (
  id uuid primary key default gen_random_uuid(),
  model_id uuid not null references public.models(id) on delete cascade,
  kind text not null check (kind in ('polaroid','profissional','composite','video_apresentacao','video_passarela')),
  path text not null,
  created_at timestamptz not null default now()
);
create index model_media_model_idx on public.model_media(model_id);
grant select, insert, delete on public.model_media to authenticated;
grant all on public.model_media to service_role;
alter table public.model_media enable row level security;
create policy "media select" on public.model_media for select to authenticated
using (model_id in (select id from public.models where user_id = (select auth.uid())) or (select public.is_staff((select auth.uid()))));
create policy "media insert" on public.model_media for insert to authenticated
with check (model_id in (select id from public.models where user_id = (select auth.uid())) or (select public.is_staff((select auth.uid()))));
create policy "media delete" on public.model_media for delete to authenticated
using (model_id in (select id from public.models where user_id = (select auth.uid())) or (select public.is_staff((select auth.uid()))));

-- DOCUMENTS (metadata; files only readable by staff)
create table public.model_documents (
  id uuid primary key default gen_random_uuid(),
  model_id uuid not null references public.models(id) on delete cascade,
  kind text not null check (kind in ('rg','cpf','drt','passaporte','alvara','autorizacao','contrato','outro')),
  path text not null,
  status text not null default 'pendente' check (status in ('pendente','aprovado','reprovado')),
  notes text,
  created_at timestamptz not null default now()
);
create index model_documents_model_idx on public.model_documents(model_id);
grant select, insert, update, delete on public.model_documents to authenticated;
grant all on public.model_documents to service_role;
alter table public.model_documents enable row level security;
create policy "docs select" on public.model_documents for select to authenticated
using (model_id in (select id from public.models where user_id = (select auth.uid())) or (select public.is_staff((select auth.uid()))));
create policy "docs insert" on public.model_documents for insert to authenticated
with check ((status = 'pendente' and model_id in (select id from public.models where user_id = (select auth.uid()))) or (select public.is_staff((select auth.uid()))));
create policy "docs update" on public.model_documents for update to authenticated
using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "docs delete" on public.model_documents for delete to authenticated
using ((select public.is_staff((select auth.uid()))));

-- FAVORITES
create table public.model_favorites (
  user_id uuid not null,
  model_id uuid not null references public.models(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, model_id)
);
create index model_favorites_model_idx on public.model_favorites(model_id);
grant select, insert, delete on public.model_favorites to authenticated;
grant all on public.model_favorites to service_role;
alter table public.model_favorites enable row level security;
create policy "fav select" on public.model_favorites for select to authenticated using (user_id = (select auth.uid()) and (select public.is_staff((select auth.uid()))));
create policy "fav insert" on public.model_favorites for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_staff((select auth.uid()))));
create policy "fav delete" on public.model_favorites for delete to authenticated using (user_id = (select auth.uid()));

-- CASTINGS
create table public.castings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  client text, brand text, producer text,
  job_type text not null default 'outros',
  description text, desired_profile text,
  gender_req text,
  age_min int, age_max int, height_min int, height_max int,
  dress_size text, categories text[] not null default '{}',
  city text, location text,
  event_date date, event_time text,
  fee numeric(12,2), show_fee boolean not null default false,
  payment_method text,
  deadline date,
  notes text,
  mode text not null default 'aberto' check (mode in ('aberto','privado')),
  status casting_status not null default 'rascunho',
  is_demo boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index castings_status_idx on public.castings(status);
create index castings_date_idx on public.castings(event_date);

create table public.casting_participants (
  id uuid primary key default gen_random_uuid(),
  casting_id uuid not null references public.castings(id) on delete cascade,
  model_id uuid not null references public.models(id) on delete cascade,
  source text not null check (source in ('inscricao','convite')),
  status participation_status not null,
  availability_note text,
  model_message text,
  staff_notes text,
  is_favorite boolean not null default false,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (casting_id, model_id)
);
create index cp_model_idx on public.casting_participants(model_id);
create index cp_status_idx on public.casting_participants(status);

grant select, insert, update, delete on public.castings to authenticated;
grant all on public.castings to service_role;
grant select, insert, update, delete on public.casting_participants to authenticated;
grant all on public.casting_participants to service_role;
alter table public.castings enable row level security;
alter table public.casting_participants enable row level security;

create or replace function public.my_model_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.models where user_id = auth.uid() limit 1
$$;
create or replace function public.my_model_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.models where user_id = auth.uid() and status = 'aprovado')
$$;
create or replace function public.my_casting_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select cp.casting_id from public.casting_participants cp join public.models m on m.id = cp.model_id where m.user_id = auth.uid()
$$;
revoke execute on function public.my_model_id() from public, anon;
revoke execute on function public.my_model_approved() from public, anon;
revoke execute on function public.my_casting_ids() from public, anon;
grant execute on function public.my_model_id() to authenticated, service_role;
grant execute on function public.my_model_approved() to authenticated, service_role;
grant execute on function public.my_casting_ids() to authenticated, service_role;

create policy "castings select" on public.castings for select to authenticated
using ((select public.is_staff((select auth.uid())))
  or (mode = 'aberto' and status in ('aberto','inscricoes_abertas') and (select public.my_model_approved()))
  or id in (select public.my_casting_ids()));
create policy "castings insert" on public.castings for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "castings update" on public.castings for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "castings delete" on public.castings for delete to authenticated using ((select public.is_staff((select auth.uid()))));

create policy "cp select" on public.casting_participants for select to authenticated
using ((select public.is_staff((select auth.uid()))) or model_id = (select public.my_model_id()));
create policy "cp insert" on public.casting_participants for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "cp update" on public.casting_participants for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "cp delete" on public.casting_participants for delete to authenticated using ((select public.is_staff((select auth.uid()))));

-- model actions via RPC
create or replace function public.apply_to_casting(_casting_id uuid, _availability text, _message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare mid uuid; c record; pid uuid;
begin
  select id into mid from public.models where user_id = auth.uid() and status = 'aprovado';
  if mid is null then raise exception 'Seu cadastro precisa estar aprovado para se inscrever.'; end if;
  select * into c from public.castings where id = _casting_id;
  if c is null or c.mode <> 'aberto' or c.status not in ('aberto','inscricoes_abertas') then raise exception 'Casting não está aberto para inscrições.'; end if;
  if c.deadline is not null and c.deadline < current_date then raise exception 'O prazo de inscrição terminou.'; end if;
  insert into public.casting_participants(casting_id, model_id, source, status, availability_note, model_message, responded_at)
  values (_casting_id, mid, 'inscricao', 'inscrito', left(_availability, 500), left(_message, 1000), now())
  returning id into pid;
  return pid;
end $$;
create or replace function public.respond_participation(_participation_id uuid, _response text, _message text)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid; p record;
begin
  mid := public.my_model_id();
  select * into p from public.casting_participants where id = _participation_id;
  if p is null or p.model_id <> mid then raise exception 'Participação não encontrada.'; end if;
  if _response not in ('disponivel','indisponivel','info_solicitada','recusado') then raise exception 'Resposta inválida.'; end if;
  if p.status not in ('convite_recebido','aguardando_resposta','inscrito','disponivel','indisponivel','info_solicitada') then raise exception 'Esta participação não aceita mais respostas.'; end if;
  update public.casting_participants set
    status = (case when _response = 'recusado' then 'indisponivel' else _response end)::participation_status,
    model_message = left(_message, 1000), responded_at = now(), updated_at = now()
  where id = _participation_id;
end $$;
revoke execute on function public.apply_to_casting(uuid,text,text) from public, anon;
revoke execute on function public.respond_participation(uuid,text,text) from public, anon;
grant execute on function public.apply_to_casting(uuid,text,text) to authenticated;
grant execute on function public.respond_participation(uuid,text,text) to authenticated;

-- BOOKINGS
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  casting_id uuid references public.castings(id) on delete set null,
  participant_id uuid references public.casting_participants(id) on delete set null,
  model_id uuid not null references public.models(id) on delete cascade,
  client text, brand text, project text not null,
  work_date date, arrival_time text, work_time text,
  location text, contact text,
  fee numeric(12,2) not null default 0,
  commission_pct numeric(5,2) not null default 30 check (commission_pct >= 0 and commission_pct <= 100),
  agency_amount numeric(12,2) generated always as (round(fee * commission_pct / 100, 2)) stored,
  model_net numeric(12,2) generated always as (fee - round(fee * commission_pct / 100, 2)) stored,
  payment_method text, payment_due date,
  wardrobe text, beauty text, production text, transport text, food text,
  briefing text, notes text, contract_path text,
  status booking_status not null default 'pre_booking',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_model_idx on public.bookings(model_id);
create index bookings_casting_idx on public.bookings(casting_id);
create index bookings_participant_idx on public.bookings(participant_id);
create index bookings_date_idx on public.bookings(work_date);
grant select, insert, update, delete on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "bookings select" on public.bookings for select to authenticated
using ((select public.is_staff((select auth.uid()))) or model_id = (select public.my_model_id()));
create policy "bookings insert" on public.bookings for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "bookings update" on public.bookings for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "bookings delete" on public.bookings for delete to authenticated using ((select public.is_staff((select auth.uid()))));

-- NOTIFICATIONS
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text,
  link text,
  casting_id uuid references public.castings(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  sent_by uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
create index notifications_casting_idx on public.notifications(casting_id);
create index notifications_booking_idx on public.notifications(booking_id);
grant select, insert, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "notif select" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notif insert" on public.notifications for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "notif update" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notif delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.notify_staff(_title text, _body text, _link text, _casting uuid default null)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, title, body, link, casting_id)
  select distinct user_id, _title, _body, _link, _casting from public.user_roles where role in ('admin','booker')
$$;
create or replace function public.notify_model(_model_id uuid, _title text, _body text, _link text, _casting uuid default null, _booking uuid default null)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, title, body, link, casting_id, booking_id)
  select user_id, _title, _body, _link, _casting, _booking from public.models where id = _model_id and user_id is not null
$$;
revoke execute on function public.notify_staff(text,text,text,uuid) from public, anon, authenticated;
revoke execute on function public.notify_model(uuid,text,text,text,uuid,uuid) from public, anon, authenticated;

create or replace function public.trg_models_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.user_id is not null then
    perform public.notify_staff('Novo cadastro de modelo', coalesce(new.artistic_name, new.full_name) || ' aguarda aprovação.', '/modelos/' || new.id);
  elsif tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      perform public.notify_model(new.id,
        case new.status when 'aprovado' then 'Cadastro aprovado' when 'reprovado' then 'Cadastro não aprovado' when 'ajustes' then 'Ajustes solicitados no seu cadastro' else 'Cadastro em análise' end,
        new.review_notes, '/perfil');
      if new.status = 'pendente' and old.status = 'ajustes' then
        perform public.notify_staff('Cadastro reenviado', coalesce(new.artistic_name, new.full_name) || ' enviou os ajustes.', '/modelos/' || new.id);
      end if;
    elsif new.pending_review and not old.pending_review then
      perform public.notify_staff('Alteração de perfil para revisar', coalesce(new.artistic_name, new.full_name) || ' alterou dados relevantes.', '/modelos/' || new.id);
    end if;
  end if;
  return new;
end $$;
create trigger models_notify after insert or update on public.models for each row execute function public.trg_models_notify();

create or replace function public.trg_docs_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select coalesce(artistic_name, full_name) into n from public.models where id = new.model_id;
  if not public.is_staff(auth.uid()) then
    perform public.notify_staff('Novo documento enviado', n || ' enviou ' || new.kind || '.', '/modelos/' || new.model_id);
  end if;
  return new;
end $$;
create trigger docs_notify after insert on public.model_documents for each row execute function public.trg_docs_notify();

create or replace function public.trg_cp_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare t text; n text;
begin
  select title into t from public.castings where id = new.casting_id;
  select coalesce(artistic_name, full_name) into n from public.models where id = new.model_id;
  if tg_op = 'INSERT' then
    if new.source = 'convite' then
      perform public.notify_model(new.model_id, 'Novo convite: ' || t, 'Você foi convidado(a). Responda informando sua disponibilidade.', '/castings/' || new.casting_id, new.casting_id);
    else
      perform public.notify_staff('Nova inscrição: ' || t, n || ' se inscreveu.', '/castings/' || new.casting_id, new.casting_id);
    end if;
  elsif new.status is distinct from old.status then
    if public.is_staff(auth.uid()) then
      perform public.notify_model(new.model_id, 'Atualização no casting ' || t, 'Seu status agora é: ' || replace(new.status::text, '_', ' ') || '.', '/castings/' || new.casting_id, new.casting_id);
    else
      perform public.notify_staff('Resposta de ' || n, t || ': ' || replace(new.status::text, '_', ' '), '/castings/' || new.casting_id, new.casting_id);
    end if;
  end if;
  return new;
end $$;
create trigger cp_notify after insert or update on public.casting_participants for each row execute function public.trg_cp_notify();

create or replace function public.trg_booking_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_model(new.model_id, 'Novo booking: ' || new.project, 'Confira data, local e instruções.', '/bookings/' || new.id, new.casting_id, new.id);
  elsif new.status is distinct from old.status or new.work_date is distinct from old.work_date or new.location is distinct from old.location or new.arrival_time is distinct from old.arrival_time then
    perform public.notify_model(new.model_id, 'Booking atualizado: ' || new.project, 'Status: ' || replace(new.status::text, '_', ' ') || '.', '/bookings/' || new.id, new.casting_id, new.id);
  end if;
  new.updated_at := now();
  return null;
end $$;
create trigger booking_notify after insert or update on public.bookings for each row execute function public.trg_booking_notify();

-- MESSAGE TEMPLATES
create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.message_templates to authenticated;
grant all on public.message_templates to service_role;
alter table public.message_templates enable row level security;
create policy "tpl select" on public.message_templates for select to authenticated using ((select public.is_staff((select auth.uid()))));
create policy "tpl insert" on public.message_templates for insert to authenticated with check ((select public.is_staff((select auth.uid()))));
create policy "tpl update" on public.message_templates for update to authenticated using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "tpl delete" on public.message_templates for delete to authenticated using ((select public.is_staff((select auth.uid()))));

insert into public.message_templates(kind, title, body) values
('convite','Convite para casting','Olá {nome}! Você foi convidado(a) para o casting {casting}. Confira os detalhes e responda com sua disponibilidade até o prazo.'),
('confirmacao','Confirmação de presença','Olá {nome}, sua participação em {casting} está confirmada. Chegue com 15 minutos de antecedência.'),
('selecao','Você foi selecionado(a)','Parabéns, {nome}! Você foi selecionado(a) para {casting}. Em breve enviaremos as instruções.'),
('reserva','Você está na reserva','Olá {nome}, você está na lista de reserva de {casting}. Avisaremos qualquer mudança.'),
('reprovacao','Retorno do casting','Olá {nome}, agradecemos sua participação em {casting}. Desta vez o cliente seguiu com outro perfil.'),
('instrucoes','Instruções do trabalho','Olá {nome}, seguem as instruções para {casting}: horário de chegada, local e o que levar.'),
('lembrete','Lembrete','Olá {nome}, lembrete: {casting} acontece em breve. Confirme se está tudo certo.'),
('documentos','Solicitação de documentos','Olá {nome}, precisamos que você envie os documentos pendentes pela sua área no MAY CASTING DESK.');
