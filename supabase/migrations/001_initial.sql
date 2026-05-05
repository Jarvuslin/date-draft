-- ============================================================
-- DATE DRAFT — Initial Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

-- USERS (extends auth.users)
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text unique not null,
  first_name  text not null,
  age         integer not null,
  created_at  timestamptz default now()
);

-- DATE_DRAFTS
create table if not exists public.date_drafts (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid references public.users(id) on delete cascade not null,
  activity    text not null,
  area        text not null,
  time_window text not null,
  status      text not null default 'open' check (status in ('open','matched','expired')),
  expires_at  timestamptz not null default now() + interval '7 days',
  created_at  timestamptz default now()
);

-- DRAFT_REQUESTS
create table if not exists public.draft_requests (
  id           uuid primary key default gen_random_uuid(),
  draft_id     uuid references public.date_drafts(id) on delete cascade not null,
  requester_id uuid references public.users(id) on delete cascade not null,
  status       text not null default 'pending' check (status in ('pending','accepted','expired')),
  created_at   timestamptz default now(),
  unique (draft_id, requester_id)
);

-- DATE_PLANS
create table if not exists public.date_plans (
  id              uuid primary key default gen_random_uuid(),
  draft_id        uuid references public.date_drafts(id) on delete cascade not null,
  creator_id      uuid references public.users(id) on delete cascade not null,
  matched_user_id uuid references public.users(id) on delete cascade not null,
  confirmed_venue text,
  confirmed_date  date,
  confirmed_time  text,
  created_at      timestamptz default now()
);

-- MESSAGES
create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  date_plan_id uuid references public.date_plans(id) on delete cascade not null,
  sender_id    uuid references public.users(id) on delete cascade not null,
  body         text not null,
  created_at   timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.users          enable row level security;
alter table public.date_drafts    enable row level security;
alter table public.draft_requests enable row level security;
alter table public.date_plans     enable row level security;
alter table public.messages       enable row level security;

-- USERS
create policy "users_select" on public.users
  for select to authenticated using (true);

create policy "users_insert" on public.users
  for insert to authenticated with check (auth.uid() = id);

create policy "users_update" on public.users
  for update to authenticated using (auth.uid() = id);

-- DATE_DRAFTS
create policy "drafts_select" on public.date_drafts
  for select to authenticated using (true);

create policy "drafts_insert" on public.date_drafts
  for insert to authenticated with check (auth.uid() = creator_id);

create policy "drafts_update" on public.date_drafts
  for update to authenticated using (auth.uid() = creator_id);

-- DRAFT_REQUESTS
create policy "requests_select" on public.draft_requests
  for select to authenticated using (
    requester_id = auth.uid()
    or draft_id in (select id from public.date_drafts where creator_id = auth.uid())
  );

create policy "requests_insert" on public.draft_requests
  for insert to authenticated with check (auth.uid() = requester_id);

create policy "requests_update" on public.draft_requests
  for update to authenticated using (
    draft_id in (select id from public.date_drafts where creator_id = auth.uid())
  );

-- DATE_PLANS
create policy "plans_select" on public.date_plans
  for select to authenticated using (
    creator_id = auth.uid() or matched_user_id = auth.uid()
  );

create policy "plans_insert" on public.date_plans
  for insert to authenticated with check (auth.uid() = creator_id);

create policy "plans_update" on public.date_plans
  for update to authenticated using (
    creator_id = auth.uid() or matched_user_id = auth.uid()
  );

-- MESSAGES
create policy "messages_select" on public.messages
  for select to authenticated using (
    date_plan_id in (
      select id from public.date_plans
      where creator_id = auth.uid() or matched_user_id = auth.uid()
    )
  );

create policy "messages_insert" on public.messages
  for insert to authenticated with check (
    auth.uid() = sender_id
    and date_plan_id in (
      select id from public.date_plans
      where creator_id = auth.uid() or matched_user_id = auth.uid()
    )
  );

-- ============================================================
-- ACCEPT REQUEST — atomic transaction function
-- Called via supabase.rpc('accept_draft_request', { p_request_id, p_draft_id })
-- Returns the new date_plan id
-- ============================================================
create or replace function public.accept_draft_request(
  p_request_id uuid,
  p_draft_id   uuid
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_requester_id uuid;
  v_creator_id   uuid;
  v_plan_id      uuid;
begin
  -- Verify the caller is the draft creator
  select creator_id into v_creator_id
  from public.date_drafts
  where id = p_draft_id;

  if v_creator_id is null then
    raise exception 'Draft not found';
  end if;

  if v_creator_id != auth.uid() then
    raise exception 'Unauthorized: only the draft creator can accept requests';
  end if;

  -- Get the requester
  select requester_id into v_requester_id
  from public.draft_requests
  where id = p_request_id and draft_id = p_draft_id;

  if v_requester_id is null then
    raise exception 'Request not found';
  end if;

  -- Accept this request
  update public.draft_requests
  set status = 'accepted'
  where id = p_request_id;

  -- Expire all other pending requests on this draft
  update public.draft_requests
  set status = 'expired'
  where draft_id = p_draft_id
    and id != p_request_id
    and status = 'pending';

  -- Mark draft as matched
  update public.date_drafts
  set status = 'matched'
  where id = p_draft_id;

  -- Create the date plan
  insert into public.date_plans (draft_id, creator_id, matched_user_id)
  values (p_draft_id, v_creator_id, v_requester_id)
  returning id into v_plan_id;

  return v_plan_id;
end;
$$;

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table public.messages;
