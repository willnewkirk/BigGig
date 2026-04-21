-- BigGig — initial schema
-- Paste this entire file into the Supabase SQL Editor (New Query → Run).
-- Safe to re-run? Mostly yes for DDL (uses `if not exists`), but seed inserts
-- will duplicate on re-run. If you need a clean slate, drop the project and
-- recreate it. We'll formalize versioned migrations later.

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";     -- for gen_random_uuid()
create extension if not exists "postgis";      -- geospatial queries on restaurants

-- ============================================================================
-- 2. ENUMS
-- ============================================================================
-- How an order got into the DB. Phase 1 is 'manual' only, but we reserve the
-- values now so later auto-capture methods don't need a schema migration.
do $$ begin
  create type order_source as enum ('manual', 'ocr', 'email', 'accessibility', 'api');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 3. TABLES
-- ============================================================================

-- 3a. users — profile extension of auth.users
create table if not exists public.users (
  id                      uuid primary key references auth.users(id) on delete cascade,
  email                   text not null,
  preferred_hourly_rate   numeric(6,2),     -- dollars/hour target
  target_per_mile         numeric(5,2),     -- dollars/mile target
  vehicle_mpg             numeric(5,2),
  local_gas_price         numeric(5,3),     -- dollars/gal
  state                   text,             -- 2-letter US state code
  native_language         text default 'en',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- 3b. platforms — lookup table, seeded with DoorDash
create table if not exists public.platforms (
  id          smallserial primary key,
  name        text not null unique,
  created_at  timestamptz not null default now()
);

insert into public.platforms (name) values ('DoorDash') on conflict do nothing;

-- 3c. user_platforms — which platforms a user is active on, plus per-platform settings
create table if not exists public.user_platforms (
  user_id                  uuid not null references public.users(id) on delete cascade,
  platform_id              smallint not null references public.platforms(id),
  tier                     text,             -- e.g. 'Top Dasher', 'Platinum', 'Gold', 'Silver', null
  acceptance_rate_target   numeric(4,1),     -- e.g. 70.0 (percent)
  active                   boolean not null default true,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  primary key (user_id, platform_id)
);

-- 3d. restaurants — shared across all users, keyed on Google place_id when available
create table if not exists public.restaurants (
  id               uuid primary key default gen_random_uuid(),
  google_place_id  text unique,                 -- null allowed, but if set must be unique
  name             text not null,
  address          text,
  city             text,
  state            text,
  lat              numeric(10,7),
  lng              numeric(10,7),
  location         geography(point, 4326),      -- auto-populated by trigger below
  created_at       timestamptz not null default now()
);

create index if not exists idx_restaurants_location on public.restaurants using gist (location);
create index if not exists idx_restaurants_name      on public.restaurants (name);

-- 3e. orders — one row per completed delivery
create table if not exists public.orders (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null references public.users(id) on delete cascade,
  platform_id               smallint not null references public.platforms(id),
  restaurant_id             uuid references public.restaurants(id) on delete set null,
  restaurant_name_freetext  text,                    -- if user didn't pick from Places
  accepted_at               timestamptz,
  picked_up_at              timestamptz,
  delivered_at              timestamptz not null default now(),
  pay_base                  numeric(6,2) not null default 0,
  pay_tip                   numeric(6,2) not null default 0,
  pay_promo                 numeric(6,2) not null default 0,
  miles                     numeric(6,2) not null default 0,
  wait_time_minutes         int,                     -- nullable; can be computed from timestamps
  total_minutes             int,                     -- duration accepted → delivered
  drop_off_zip              text,
  notes                     text,
  was_stacked               boolean not null default false,
  source                    order_source not null default 'manual',
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  -- Require either a linked restaurant or a free-text name
  constraint orders_restaurant_present
    check (restaurant_id is not null or restaurant_name_freetext is not null)
);

create index if not exists idx_orders_user_delivered
  on public.orders (user_id, delivered_at desc);
create index if not exists idx_orders_restaurant
  on public.orders (restaurant_id);

-- 3f. restaurant_reports — community data about wait times / parking / etc.
create table if not exists public.restaurant_reports (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references public.users(id) on delete cascade,
  restaurant_id            uuid not null references public.restaurants(id) on delete cascade,
  reported_at              timestamptz not null default now(),
  wait_time_minutes        int not null,
  order_ready_on_arrival   boolean,
  parking_difficulty       smallint check (parking_difficulty between 1 and 5),
  notes                    text,
  created_at               timestamptz not null default now()
);

create index if not exists idx_reports_restaurant on public.restaurant_reports (restaurant_id);

-- 3g. message_templates — global seeds + per-user custom
create table if not exists public.message_templates (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references public.users(id) on delete cascade,  -- null = global template
  category         text not null,     -- e.g. 'delay', 'arrival', 'dropoff'
  title            text not null,
  body_en          text not null,
  body_translated  text,
  language         text default 'en',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Seed some global templates (user_id null). [X] is a placeholder the UI will replace.
insert into public.message_templates (user_id, category, title, body_en) values
  (null, 'delay',   'Store running behind',
    'The store is running behind. Your food will be ready in approximately [X] minutes.'),
  (null, 'delay',   'Long wait update',
    'Hi! I''m at the restaurant and there''s a long wait. Current estimate: [X] minutes. Thanks for your patience!'),
  (null, 'arrival', 'On my way',
    'Got your food! On my way now, ETA [X] minutes.'),
  (null, 'dropoff', 'Delivered',
    'Delivered! Enjoy your meal.')
on conflict do nothing;

-- ============================================================================
-- 4. TRIGGERS
-- ============================================================================

-- 4a. updated_at helper
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_touch_updated_at on public.users;
create trigger users_touch_updated_at before update on public.users
  for each row execute function public.touch_updated_at();

drop trigger if exists user_platforms_touch_updated_at on public.user_platforms;
create trigger user_platforms_touch_updated_at before update on public.user_platforms
  for each row execute function public.touch_updated_at();

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at before update on public.orders
  for each row execute function public.touch_updated_at();

drop trigger if exists message_templates_touch_updated_at on public.message_templates;
create trigger message_templates_touch_updated_at before update on public.message_templates
  for each row execute function public.touch_updated_at();

-- 4b. auto-profile: when a new auth user is created, insert a public.users row
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4c. restaurant geography: keep `location` in sync with lat/lng
create or replace function public.set_restaurant_location()
returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location = st_setsrid(st_makepoint(new.lng, new.lat), 4326)::geography;
  end if;
  return new;
end;
$$;

drop trigger if exists restaurants_set_location on public.restaurants;
create trigger restaurants_set_location
  before insert or update of lat, lng on public.restaurants
  for each row execute function public.set_restaurant_location();

-- ============================================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================================
alter table public.users                enable row level security;
alter table public.platforms            enable row level security;
alter table public.user_platforms       enable row level security;
alter table public.restaurants          enable row level security;
alter table public.orders               enable row level security;
alter table public.restaurant_reports   enable row level security;
alter table public.message_templates    enable row level security;

-- 5a. users: read/update only your own row (insert is handled by the auth trigger)
drop policy if exists "users: read own"   on public.users;
drop policy if exists "users: update own" on public.users;
create policy "users: read own"   on public.users for select using (auth.uid() = id);
create policy "users: update own" on public.users for update using (auth.uid() = id);

-- 5b. platforms: any authenticated user can read; nobody writes from the client
drop policy if exists "platforms: read all" on public.platforms;
create policy "platforms: read all" on public.platforms
  for select to authenticated using (true);

-- 5c. user_platforms: full CRUD on your own rows only
drop policy if exists "user_platforms: crud own" on public.user_platforms;
create policy "user_platforms: crud own" on public.user_platforms
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5d. restaurants: shared read and insert; updates/deletes not allowed from the client
drop policy if exists "restaurants: read all"   on public.restaurants;
drop policy if exists "restaurants: insert any" on public.restaurants;
create policy "restaurants: read all"   on public.restaurants
  for select to authenticated using (true);
create policy "restaurants: insert any" on public.restaurants
  for insert to authenticated with check (true);

-- 5e. orders: full CRUD on your own rows only
drop policy if exists "orders: crud own" on public.orders;
create policy "orders: crud own" on public.orders
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5f. restaurant_reports: anyone authenticated can read (for aggregates),
--     but you can only insert/update/delete your own
drop policy if exists "reports: read all"    on public.restaurant_reports;
drop policy if exists "reports: insert own"  on public.restaurant_reports;
drop policy if exists "reports: update own"  on public.restaurant_reports;
drop policy if exists "reports: delete own"  on public.restaurant_reports;
create policy "reports: read all"   on public.restaurant_reports
  for select to authenticated using (true);
create policy "reports: insert own" on public.restaurant_reports
  for insert to authenticated with check (auth.uid() = user_id);
create policy "reports: update own" on public.restaurant_reports
  for update to authenticated using (auth.uid() = user_id);
create policy "reports: delete own" on public.restaurant_reports
  for delete to authenticated using (auth.uid() = user_id);

-- 5g. message_templates: see globals (user_id null) + your own; CRUD only your own
drop policy if exists "templates: read global or own" on public.message_templates;
drop policy if exists "templates: insert own"         on public.message_templates;
drop policy if exists "templates: update own"         on public.message_templates;
drop policy if exists "templates: delete own"         on public.message_templates;
create policy "templates: read global or own" on public.message_templates
  for select to authenticated using (user_id is null or auth.uid() = user_id);
create policy "templates: insert own" on public.message_templates
  for insert to authenticated with check (auth.uid() = user_id);
create policy "templates: update own" on public.message_templates
  for update to authenticated using (auth.uid() = user_id);
create policy "templates: delete own" on public.message_templates
  for delete to authenticated using (auth.uid() = user_id);

-- ============================================================================
-- Done. Verify with:
--   select schemaname, tablename, rowsecurity from pg_tables where schemaname='public';
-- All rows should show rowsecurity = true.
-- ============================================================================
