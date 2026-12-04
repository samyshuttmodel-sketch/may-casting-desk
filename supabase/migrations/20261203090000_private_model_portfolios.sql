-- Private, revocable model portfolio links.
-- Public visitors never receive direct SELECT access to these tables.
create extension if not exists pgcrypto;

create table if not exists public.model_portfolio_shares (
  id uuid primary key default gen_random_uuid(),
  model_id uuid not null references public.models(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint model_portfolio_share_token_hash_length check (char_length(token_hash) = 64)
);

create table if not exists public.model_portfolio_share_media (
  share_id uuid not null references public.model_portfolio_shares(id) on delete cascade,
  media_id uuid not null references public.model_media(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (share_id, media_id)
);

create index if not exists model_portfolio_shares_model_id_idx
  on public.model_portfolio_shares(model_id);
create index if not exists model_portfolio_share_media_sort_idx
  on public.model_portfolio_share_media(share_id, sort_order);

alter table public.model_portfolio_shares enable row level security;
alter table public.model_portfolio_share_media enable row level security;

drop policy if exists "Staff manage portfolio shares" on public.model_portfolio_shares;
create policy "Staff manage portfolio shares"
  on public.model_portfolio_shares
  for all to authenticated
  using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

drop policy if exists "Staff manage portfolio share media" on public.model_portfolio_share_media;
create policy "Staff manage portfolio share media"
  on public.model_portfolio_share_media
  for all to authenticated
  using (
    exists (
      select 1 from public.model_portfolio_shares s
      where s.id = share_id and public.is_staff(auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.model_portfolio_shares s
      where s.id = share_id and public.is_staff(auth.uid())
    )
  );

comment on table public.model_portfolio_shares is
  'Private share-link metadata. Tokens are stored only as SHA-256 hashes; public access is mediated by the portfolio Edge Function.';
comment on table public.model_portfolio_share_media is
  'Explicit allowlist of model_media records permitted in a shared portfolio. Never contains personal documents.';
