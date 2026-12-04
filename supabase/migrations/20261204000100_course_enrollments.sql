-- Course applications: public intake, staff-only review.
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
  created_at timestamptz not null default now(),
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

create index if not exists course_enrollments_created_at_idx
  on public.course_enrollments (created_at desc);
create index if not exists course_enrollments_track_status_idx
  on public.course_enrollments (course_track, status);

-- Keep status values aligned with the staff dashboard.
alter table public.course_enrollments
  drop constraint if exists course_enrollments_status_check;
alter table public.course_enrollments
  add constraint course_enrollments_status_check
  check (status in ('pendente', 'contatado', 'matriculado', 'lista_espera', 'recusado'));

alter table public.course_enrollments enable row level security;

-- SECURITY DEFINER avoids depending on user_roles table RLS for staff checks.
create or replace function public.is_course_enrollment_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role::text in ('admin', 'booker')
  );
$;

revoke all on function public.is_course_enrollment_staff() from public;
grant execute on function public.is_course_enrollment_staff() to authenticated;

drop policy if exists "Public can submit course enrollments" on public.course_enrollments;
create policy "Public can submit course enrollments"
  on public.course_enrollments for insert to anon, authenticated
  with check (data_consent = true and status = 'pendente');

drop policy if exists "Staff can read course enrollments" on public.course_enrollments;
create policy "Staff can read course enrollments"
  on public.course_enrollments for select to authenticated
  using (
    public.is_course_enrollment_staff()
  );

drop policy if exists "Staff can update course enrollments" on public.course_enrollments;
create policy "Staff can update course enrollments"
  on public.course_enrollments for update to authenticated
  using (
    public.is_course_enrollment_staff()
  )
  with check (
    public.is_course_enrollment_staff()
  );

revoke all on public.course_enrollments from public;
grant insert on public.course_enrollments to anon, authenticated;
grant select, update on public.course_enrollments to authenticated;
