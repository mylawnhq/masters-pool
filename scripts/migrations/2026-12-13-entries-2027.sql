-- 2027 entry flow: tag entries by year and store each entry's Venmo payment code.
-- Run once in the Supabase SQL editor BEFORE setting entriesOpen: true in data/pool2027.js.

-- Existing rows are last year's entries.
alter table public.entries add column if not exists year integer not null default 2026;

-- Short code pre-filled into the Venmo note, used to match payments to entries.
alter table public.entries add column if not exists payment_code text;
create unique index if not exists entries_payment_code_key on public.entries (payment_code) where payment_code is not null;

-- New rows must say which year they belong to.
alter table public.entries alter column year drop default;
