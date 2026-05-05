alter table public.date_plans
  add column if not exists confirmed_date date;
