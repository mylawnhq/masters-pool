-- 2027 pool: year-tagged entries, Venmo payment matching, and locked-down access.
--
-- Run once in the Supabase SQL editor. Run it AFTER the branch with the /2027 pages is
-- deployed and SUPABASE_SERVICE_ROLE_KEY + ADMIN_PASSWORD are set in Vercel.
--
-- After this runs, the public (anon) key can no longer read, insert, change or delete
-- rows in `entries` or `patrons`. The site reads the safe view `entries_public`, and all
-- writes go through the server with the service-role key.
-- Last year's client-side tools that used the public key stop working: the old /admin
-- Entries tab and the old /enter form.

begin;

-- 1. Entries belong to a year and carry the code that goes in the Venmo note.
alter table public.entries add column if not exists year integer;
update public.entries set year = 2026 where year is null;
alter table public.entries alter column year set not null;
alter table public.entries add column if not exists payment_code text;
alter table public.entries add column if not exists confirmed_at timestamptz;
alter table public.entries add column if not exists payment_note text;
create unique index if not exists entries_payment_code_key
  on public.entries (payment_code) where payment_code is not null;
-- One entry per patron per year, from 2027 on (older years are left as they are).
create unique index if not exists entries_year_email_key
  on public.entries (year, lower(email)) where year >= 2027;

-- 2. Every Venmo payment that has been applied, so a re-uploaded statement is never counted twice.
create table if not exists public.venmo_payments (
  txn_id      text primary key,
  year        integer not null,
  entry_id    text,
  paid_at     text,
  payer       text,
  note        text,
  amount      numeric(10, 2),
  applied_at  timestamptz not null default now()
);
alter table public.venmo_payments enable row level security;  -- no policies: server only

-- 3. Remove every public policy on the tables that hold personal details.
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('entries', 'patrons') loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
alter table public.entries enable row level security;
revoke all on public.entries, public.venmo_payments from anon, authenticated;
-- The patrons table only exists if last year's entry-flow SQL was run.
do $$
begin
  if to_regclass('public.patrons') is not null then
    alter table public.patrons enable row level security;
    revoke all on public.patrons from anon, authenticated;
  end if;
end $$;

-- 4. What the public site is allowed to see: confirmed entries, names and picks only.
create or replace view public.entries_public as
  select id, name, group1, group2a, group2b, group3a, group3b, group4,
         low_amateur, winning_score, status, year
  from public.entries
  where status = 'confirmed';
grant select on public.entries_public to anon, authenticated;

commit;
