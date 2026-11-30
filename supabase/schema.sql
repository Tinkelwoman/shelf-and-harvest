-- Shelf & Harvest — Supabase Postgres Schema
-- Run this once in your Supabase SQL Editor (Project -> SQL Editor -> New Query).

create table if not exists public.books (
  id text primary key,
  isbn13 text,
  title text not null,
  short_title text not null,
  author text not null,
  publisher text,
  year integer,
  cover_accent text not null default '#234B3A',
  source_stage text not null default 'toc_and_index',
  recipe_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.recipes (
  id text primary key,
  book_id text not null references public.books(id) on delete cascade,
  book_title text not null,
  title text not null,
  page integer not null,
  page_confidence text not null default 'high',
  section text not null default '',
  course text not null default 'main',
  season text not null default 'Year-Round',
  dietary text not null default 'vegetarian',
  dietary_note text,
  hidden_meat_caught boolean not null default false,
  blood_sugar_tier text not null default 'everyday',
  blood_sugar_note text not null default '',
  ingredients text[] not null default '{}',
  csa_produce text[] not null default '{}',
  source_detail text not null default 'toc_and_index',
  full_ingredients_text text,
  created_at timestamptz not null default now()
);

create table if not exists public.cooking_logs (
  recipe_id text primary key references public.recipes(id) on delete cascade,
  cooked_count integer not null default 0,
  last_cooked timestamptz,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  glucose_response text check (glucose_response is null or glucose_response in ('steady', 'okay_with_tweak', 'spiky')),
  notes text not null default '',
  updated_at timestamptz not null default now()
);

-- Fast array + filter indexes (handles 10,000+ recipes in milliseconds)
create index if not exists idx_recipes_book_id on public.recipes (book_id);
create index if not exists idx_recipes_dietary on public.recipes (dietary);
create index if not exists idx_recipes_blood_sugar on public.recipes (blood_sugar_tier);
create index if not exists idx_recipes_csa_gin on public.recipes using gin (csa_produce);
create index if not exists idx_recipes_ingredients_gin on public.recipes using gin (ingredients);

-- Enable RLS. For a private single-household Vercel deployment using SUPABASE_SERVICE_ROLE_KEY
-- exclusively on Next.js server API routes, leaving public anon read-only or restricted is safest.
alter table public.books enable row level security;
alter table public.recipes enable row level security;
alter table public.cooking_logs enable row level security;

-- Allow authenticated users (or service role on server API routes) full access
drop policy if exists "Authenticated household access on books" on public.books;
create policy "Authenticated household access on books"
  on public.books for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated household access on recipes" on public.recipes;
create policy "Authenticated household access on recipes"
  on public.recipes for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated household access on cooking_logs" on public.cooking_logs;
create policy "Authenticated household access on cooking_logs"
  on public.cooking_logs for all to authenticated using (true) with check (true);

create table if not exists public.household_state (
  id text primary key,
  active_csa text[] not null default '{}',
  saved_this_week text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.household_state
  add column if not exists saved_this_week text[] not null default '{}';

alter table public.household_state enable row level security;

drop policy if exists "Authenticated household access on household_state" on public.household_state;
create policy "Authenticated household access on household_state"
  on public.household_state for all to authenticated using (true) with check (true);
