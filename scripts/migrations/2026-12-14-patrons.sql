-- Patron accounts for Mendoza's Masters Pool.
-- One row per person, keyed by email, carried from year to year. Sign-in is by a one-time code
-- (emailed, or issued by the Chairman). Safe to run more than once.

create extension if not exists pgcrypto;

create table if not exists public.patrons (
  id           uuid primary key default gen_random_uuid(),
  email        text not null check (email = lower(btrim(email)) and email like '%@%'),
  name         text,
  venmo        text,
  phone        text,
  created_at   timestamptz not null default now(),
  verified_at  timestamptz,           -- first time they proved they own the email
  last_seen_at timestamptz
);
create unique index if not exists patrons_email_key on public.patrons (email);

create table if not exists public.patron_signin_codes (
  id         bigint generated always as identity primary key,
  email      text not null,
  code_hash  text not null,           -- sha256 of the 6-digit code, never the code itself
  token_hash text,                    -- sha256 of the emailed link token
  issued_by  text not null default 'email' check (issued_by in ('email', 'admin')),
  attempts   int  not null default 0,
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists patron_signin_codes_email_idx on public.patron_signin_codes (email, created_at desc);
create index if not exists patron_signin_codes_token_idx on public.patron_signin_codes (token_hash);

alter table public.entries add column if not exists patron_id uuid references public.patrons (id);
create index if not exists entries_patron_idx on public.entries (patron_id);

-- Everyone who has ever entered becomes a patron, taking details from their most recent entry.
insert into public.patrons (email, name, venmo, phone)
select distinct on (lower(btrim(e.email))) lower(btrim(e.email)), e.name, e.venmo, e.phone
from public.entries e
where e.email is not null and btrim(e.email) like '%@%'
order by lower(btrim(e.email)), e.year desc, e.submitted_at desc nulls last
on conflict (email) do nothing;

update public.entries e set patron_id = p.id
from public.patrons p
where e.patron_id is null and e.email is not null and lower(btrim(e.email)) = p.email;

-- Server only. The website's public key can read and write none of this.
alter table public.patrons enable row level security;
alter table public.patron_signin_codes enable row level security;
revoke all on public.patrons, public.patron_signin_codes from anon, authenticated;
