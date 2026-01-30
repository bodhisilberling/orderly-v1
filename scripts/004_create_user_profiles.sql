-- Create user profiles table
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  favorite_items uuid[] default '{}',
  dietary_preferences text[] default '{}',
  created_at timestamptz default now()
);

-- Enable RLS
alter table public.user_profiles enable row level security;

-- RLS policies
create policy "users_select_own" on public.user_profiles for select using (auth.uid() = id);
create policy "users_insert_own" on public.user_profiles for insert with check (auth.uid() = id);
create policy "users_update_own" on public.user_profiles for update using (auth.uid() = id);
create policy "users_delete_own" on public.user_profiles for delete using (auth.uid() = id);

-- Create order history view for users
create table if not exists public.user_order_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  restaurant_id uuid not null references restaurants(id),
  created_at timestamptz default now()
);

alter table public.user_order_history enable row level security;
create policy "users_view_own_history" on public.user_order_history for select using (auth.uid() = user_id);
create policy "users_insert_own_history" on public.user_order_history for insert with check (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
