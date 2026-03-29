-- User preferences (RLS: user can only read/write own row)
create table if not exists public.user_preferences (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  default_system text default 'dnd5e',
  sidebar_collapsed boolean default false,
  grid_type text default 'square',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.user_preferences enable row level security;

create policy "Users read own preferences"
  on public.user_preferences for select
  using (auth.uid() = id);

create policy "Users insert own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = id);

create policy "Users update own preferences"
  on public.user_preferences for update
  using (auth.uid() = id);
