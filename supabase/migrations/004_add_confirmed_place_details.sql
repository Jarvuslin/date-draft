alter table public.date_plans
  add column if not exists confirmed_venue_address text,
  add column if not exists confirmed_google_place_id text,
  add column if not exists confirmed_latitude double precision,
  add column if not exists confirmed_longitude double precision;
