-- ====================================================================
-- READYBY PHASE 2 — SUPABASE DATABASE SCHEMA, RLS & PRIVATE STORAGE
-- ====================================================================
-- Run in Supabase SQL Editor or via `supabase db push`

create extension if not exists pgcrypto;

-- 1. User profiles & One-Time Hand Calibration (mm only — never stores hand photos)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  locale text not null default 'vi' check (locale in ('vi', 'en')),
  region_code text not null default 'VN' check (region_code in ('VN', 'US', 'EU', 'JP')),
  biological_sex text not null default 'unspecified' check (biological_sex in ('female', 'male', 'unspecified')),

  -- One-Time Hand Calibration (numeric mm only)
  fist_width_mm numeric(5,1),
  fist_length_mm numeric(5,1),
  calibrated_via text check (calibrated_via in ('VND_10000', 'US_QUARTER', 'EUR_1', 'JPY_100')),
  calibrated_at timestamptz,
  default_scale_ref text not null default 'USER_FIST' check (default_scale_ref in ('USER_FIST', 'VND_10000', 'US_QUARTER', 'EUR_1', 'JPY_100', 'NONE')),

  -- Personal baseline & smart hydration schedule
  height_cm numeric(5,1),
  birth_year int,
  activity_level text not null default 'light' check (activity_level in ('sedentary', 'light', 'moderate')),
  base_water_ml int not null default 1800,
  work_start_hour int not null default 9,
  work_end_hour int not null default 17,
  reminder_interval_min int not null default 90,
  created_at timestamptz not null default now()
);

-- 2. Active Event Countdown goals (Countdown-First)
create table if not exists public.countdown_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  goal_type text not null default 'weight_loss' check (goal_type in ('weight_loss', 'more_veggies', 'high_protein', 'low_sodium')),
  start_date date not null default current_date,
  target_date date not null,
  start_weight_kg numeric(5,2),
  target_weight_kg numeric(5,2),
  daily_kcal_target int not null,
  daily_protein_g int,
  daily_carbs_g int,
  daily_fat_g int,
  daily_fiber_g int not null default 25,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_goals_user on public.countdown_goals(user_id, is_active);

-- 3. Weight logs (morning fasted filter for accurate trends)
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  logged_date date not null default current_date,
  weight_kg numeric(5,2) not null,
  is_morning_fasted boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists idx_weight_logs_user_date on public.weight_logs(user_id, logged_date desc);

-- 4. Meals (AI Vision summary + Smart Rebalance coach notes)
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meal_date date not null default current_date,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  image_url text, -- Path inside private bucket `meal-images`
  scale_detected text check (scale_detected in ('USER_FIST', 'VND_10000', 'US_QUARTER', 'EUR_1', 'JPY_100')),
  confidence text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  privacy_warning boolean not null default false,
  user_note text,
  total_kcal int not null default 0,
  protein_g numeric(6,1) not null default 0,
  carbs_g numeric(6,1) not null default 0,
  fat_g numeric(6,1) not null default 0,
  fiber_g numeric(6,1) not null default 0,
  veggie_score smallint check (veggie_score between 1 and 5),
  high_sodium boolean not null default false,
  high_sugar boolean not null default false,
  low_veggie boolean not null default false,
  has_caffeine boolean not null default false,
  has_alcohol boolean not null default false,
  hydration_bonus_ml int not null default 0,
  coach_note text,
  next_meal_suggestion text,
  created_at timestamptz not null default now()
);
create index if not exists idx_meals_user_date on public.meals(user_id, meal_date desc);

-- 5. Meal items (individual food components + 1-tap clarification & text/voice add-ons)
create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  name text not null,
  estimated_portion text,
  portion_multiplier numeric(4,2) not null default 1.0,
  kcal int not null default 0,
  protein_g numeric(6,1) not null default 0,
  carbs_g numeric(6,1) not null default 0,
  fat_g numeric(6,1) not null default 0,
  fiber_g numeric(6,1) not null default 0,
  source text not null default 'photo' check (source in ('photo', 'clarification', 'text_voice'))
);
create index if not exists idx_meal_items_meal on public.meal_items(meal_id);

-- 6. Hydration logs (Smart Hydration + Multi-Beverage Ratios)
create table if not exists public.hydration_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  logged_date date not null default current_date,
  amount_ml int not null default 250, -- effective_hydration_ml
  raw_amount_ml int not null default 250,
  drink_type text not null default 'water' check (drink_type in ('water', 'tea', 'black_coffee', 'milk_soy', 'milk_tea', 'coconut_water')),
  hydration_ratio numeric(4,2) not null default 1.00,
  trigger_meal_id uuid references public.meals(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_hydration_user_date on public.hydration_logs(user_id, logged_date desc);

-- 7. Daily summaries (fast Home Dashboard & 7-day charts)
create table if not exists public.daily_summaries (
  user_id uuid not null references public.profiles(id) on delete cascade,
  summary_date date not null,
  total_kcal int not null default 0,
  protein_g numeric(6,1) not null default 0,
  carbs_g numeric(6,1) not null default 0,
  fat_g numeric(6,1) not null default 0,
  fiber_g numeric(6,1) not null default 0,
  water_target_ml int not null default 1800,
  water_logged_ml int not null default 0,
  avg_veggie_score numeric(3,1),
  rebalance_note text,
  primary key (user_id, summary_date)
);

-- ====================================================================
-- AUTO-CREATE PROFILE ON SUPABASE AUTH SIGNUP
-- ====================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'locale', 'vi')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ====================================================================
-- ROW LEVEL SECURITY (100% OF TABLES) + ROLE GRANTS
-- ====================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.countdown_goals,
  public.weight_logs,
  public.meals,
  public.meal_items,
  public.hydration_logs,
  public.daily_summaries
to authenticated;

alter table public.profiles enable row level security;
alter table public.countdown_goals enable row level security;
alter table public.weight_logs enable row level security;
alter table public.meals enable row level security;
alter table public.meal_items enable row level security;
alter table public.hydration_logs enable row level security;
alter table public.daily_summaries enable row level security;

-- profiles: owner only
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- countdown_goals: owner only
create policy "goals_all_own" on public.countdown_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- weight_logs: owner only
create policy "weight_logs_all_own" on public.weight_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- meals: owner only
create policy "meals_all_own" on public.meals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- meal_items: verified via parent meal ownership
create policy "meal_items_all_own" on public.meal_items
  for all
  using (
    exists (
      select 1 from public.meals m
      where m.id = meal_items.meal_id and m.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.meals m
      where m.id = meal_items.meal_id and m.user_id = auth.uid()
    )
  );

-- hydration_logs: owner only
create policy "hydration_logs_all_own" on public.hydration_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- daily_summaries: owner only
create policy "daily_summaries_all_own" on public.daily_summaries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ====================================================================
-- PRIVATE STORAGE BUCKET FOR MEAL IMAGES (<=800px, 30-day retention)
-- ====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'meal-images',
  'meal-images',
  false,
  2097152, -- 2 MB max per compressed <=800px JPEG
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "meal_images_owner_read" on storage.objects
  for select using (
    bucket_id = 'meal-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "meal_images_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'meal-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "meal_images_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'meal-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
