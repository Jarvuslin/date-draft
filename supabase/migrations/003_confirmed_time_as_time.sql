alter table public.date_plans
  alter column confirmed_time type time
  using confirmed_time::time;
