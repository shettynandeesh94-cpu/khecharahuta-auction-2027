-- =========================================================================
-- ಖೇಚರಾಹುತ ಟ್ರೋಫಿ 2027 — Live Auction Public Viewer Sync Table
-- SAFE: Does NOT touch your live "players" registration table at all!
-- =========================================================================
-- Run once in: Supabase -> SQL Editor -> New query -> Run

create table if not exists public.auction_live_state (
  id text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.auction_live_state enable row level security;

-- Everyone (viewers with no login) can READ the live auction broadcast
drop policy if exists "Public can view live auction state" on public.auction_live_state;
create policy "Public can view live auction state"
  on public.auction_live_state
  for select
  to anon, authenticated
  using (true);

-- ONLY logged-in organizer can INSERT / UPDATE the live auction state
drop policy if exists "Authenticated organizer can insert live auction state" on public.auction_live_state;
create policy "Authenticated organizer can insert live auction state"
  on public.auction_live_state
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated organizer can update live auction state" on public.auction_live_state;
create policy "Authenticated organizer can update live auction state"
  on public.auction_live_state
  for update
  to authenticated
  using (true)
  with check (true);

-- Explicit SQL grants (safe for anon SELECT-only!)
grant usage on schema public to anon, authenticated;
grant select on public.auction_live_state to anon, authenticated;
grant insert, update on public.auction_live_state to authenticated;

-- Enable Realtime instant updates for all viewers
do $$
begin
  alter publication supabase_realtime add table public.auction_live_state;
exception
  when duplicate_object then null;
end $$;
