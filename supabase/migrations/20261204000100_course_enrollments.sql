-- Course applications: public intake, staff-only review.
-- The core schema (including app_role, user_roles and is_staff) must be installed first.
create extension if not exists pgcrypto;

create table if not exists public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 3 and 120),
  birth_date date not null,
  email text not null check (char_length(email) <= 255 and position('@' in email) > 1),
  phone text not null check (char_length(trim(phone)) between 8 and 30),
  course_track text not null check (course_track in ('adults', 'kids_teens')),
  guardian_name text,
  guardian_phone text,
  guardian_relation text,
  guardian_consent boolean not null default false,
  data_consent boolean not null default false check (data_consent = true),
  availability text check (availability is null or char_length(availability) <= 500),
  status text not null default 'pendente',
  staff_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint course_enrollments_age_track_check check (
    (course_track = 'adults' and birth_date <= (current_date - interval '18 years')::date)
    or
    (course_track = 'kids_teens' and birth_date <= (current_date - interval '5 years')::date
      and birth_date > (current_date - interval '18 years')::date)
  ),
  constraint course_enrollments_guardian_check check (
    (birth_date <= (current_date - interval '18 years')::date)
    or (guardian_consent = true and nullif(trim(guardian_name), '') is not null
      and nullif(trim(guardian_phone), '') is not null)
  )
);

-- Complete columns when this table was partially created by an earlier attempt.
alter table public.course_enrollments
  add column if not exists staff_notes text;
alter table public.course_enrollments
  add column if not exists updated_at timestamptz not null default now();

create index if not exists course_enrollments_created_at_idx
  on public.course_enrollments (created_at desc);
create index if not exists course_enrollments_track_status_idx
  on public.course_enrollments (course_track, status);

alter table public.course_enrollments
  drop constraint if exists course_enrollments_status_check;
alter table public.course_enrollments
  add constraint course_enrollments_status_check
  check (status in ('pendente', 'contatado', 'matriculado', 'lista_espera', 'recusado'));

-- Enforce age, guardian and consent rules on new submissions.
create or replace function public.validate_course_enrollment()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  age_years integer;
begin
  age_years := date_part('year', age(current_date, new.birth_date))::integer;

  if new.course_track = 'kids_teens' then
    if age_years < 5 or age_years >= 18 then
      raise exception 'A turma infantojuvenil atende pessoas de 5 a 17 anos.';
    end if;
    if coalesce(length(trim(new.guardian_name)), 0) < 3
      or coalesce(length(regexp_replace(coalesce(new.guardian_phone, ''), '[^0-9]', '', 'g')), 0) < 8
      or not new.guardian_consent then
      raise exception 'Dados e autorização do responsável legal são obrigatórios.';
    end if;
  elsif new.course_track = 'adults' then
    if age_years < 18 then
      raise exception 'O curso adulto exige idade mínima de 18 anos.';
    end if;
  else
    raise exception 'Modalidade de curso inválida.';
  end if;

  if not new.data_consent then
    raise exception 'O consentimento para tratamento dos dados é obrigatório.';
  end if;
  if new.status <> 'pendente' then
    raise exception 'Novas inscrições devem iniciar com status pendente.';
  end if;
  if new.staff_notes is not null then
    raise exception 'O campo interno da equipe não pode ser preenchido no formulário público.';
  end if;
  return new;
end;
$$;

drop trigger if exists course_enrollment_validate on public.course_enrollments;
create trigger course_enrollment_validate
before insert on public.course_enrollments
for each row execute function public.validate_course_enrollment();

alter table public.course_enrollments enable row level security;

drop policy if exists "Public can submit course enrollments" on public.course_enrollments;
drop policy if exists "Public can submit course enrollment" on public.course_enrollments;
create policy "Public can submit course enrollments"
  on public.course_enrollments for insert to anon, authenticated
  with check (data_consent = true and status = 'pendente' and staff_notes is null);

drop policy if exists "Staff can read course enrollments" on public.course_enrollments;
drop policy if exists "Staff can review course enrollments" on public.course_enrollments;
create policy "Staff can read course enrollments"
  on public.course_enrollments for select to authenticated
  using (public.is_staff(auth.uid()));

drop policy if exists "Staff can update course enrollments" on public.course_enrollments;
create policy "Staff can update course enrollments"
  on public.course_enrollments for update to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

revoke all on public.course_enrollments from public;
grant insert on public.course_enrollments to anon, authenticated;
grant select, update on public.course_enrollments to authenticated;
