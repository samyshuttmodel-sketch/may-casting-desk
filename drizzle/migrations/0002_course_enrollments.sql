create table public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 3 and 120),
  birth_date date not null,
  email text not null check (char_length(email) <= 255),
  phone text not null check (char_length(phone) between 8 and 30),
  course_track text not null check (course_track in ('kids_teens','adults')),
  guardian_name text,
  guardian_phone text,
  guardian_relation text,
  guardian_consent boolean not null default false,
  data_consent boolean not null default false,
  availability text,
  status text not null default 'pendente' check (status in ('pendente','contatado','matriculado','lista_espera','recusado')),
  staff_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint course_age_track_check check (
    (course_track = 'kids_teens' and birth_date > (current_date - interval '18 years')::date
      and birth_date <= (current_date - interval '5 years')::date
      and guardian_name is not null and char_length(trim(guardian_name)) >= 3
      and guardian_phone is not null and char_length(trim(guardian_phone)) >= 8
      and guardian_consent = true)
    or
    (course_track = 'adults' and birth_date <= (current_date - interval '18 years')::date)
  ),
  constraint course_data_consent_check check (data_consent = true)
);

create index course_enrollments_created_idx on public.course_enrollments(created_at desc);
create index course_enrollments_track_status_idx on public.course_enrollments(course_track, status);

alter table public.course_enrollments enable row level security;
grant insert on public.course_enrollments to anon, authenticated;
grant select, update on public.course_enrollments to authenticated;

create policy "Public can submit course enrollment"
on public.course_enrollments for insert to anon, authenticated
with check (
  status = 'pendente'
  and staff_notes is null
  and data_consent = true
  and (
    (course_track = 'kids_teens' and birth_date > (current_date - interval '18 years')::date
      and birth_date <= (current_date - interval '5 years')::date
      and guardian_name is not null and guardian_phone is not null and guardian_consent = true)
    or (course_track = 'adults' and birth_date <= (current_date - interval '18 years')::date)
  )
);

create policy "Staff can review course enrollments"
on public.course_enrollments for select to authenticated
using ((select public.is_staff((select auth.uid()))));

create policy "Staff can update course enrollments"
on public.course_enrollments for update to authenticated
using ((select public.is_staff((select auth.uid()))))
with check ((select public.is_staff((select auth.uid()))));
