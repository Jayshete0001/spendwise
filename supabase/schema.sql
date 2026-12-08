-- SpendWise schema. Run in Supabase Dashboard > SQL Editor > New query > Run.
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  currency text not null default 'INR' check (currency in ('INR','USD','EUR','GBP')),
  theme text not null default 'light' check (theme in ('light','dark')),
  date_format text not null default 'DD/MM/YYYY',
  starting_balance numeric(12,2) not null default 0,
  monthly_budget numeric(12,2) check (monthly_budget is null or monthly_budget >= 0),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- user_id null = shared read-only default category
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('income','expense')),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  amount numeric(12,2) not null check (amount > 0),
  type text not null check (type in ('income','expense')),
  category_id uuid references public.categories(id) on delete set null,
  transaction_date date not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  month date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(12,2) not null check (target_amount > 0),
  saved_amount numeric(12,2) not null default 0 check (saved_amount >= 0),
  target_date date,
  created_at timestamptz not null default now()
);

create index if not exists idx_tx_user on public.transactions(user_id);
create index if not exists idx_tx_date on public.transactions(transaction_date);
create index if not exists idx_tx_cat on public.transactions(category_id);
create index if not exists idx_cat_user on public.categories(user_id);
create index if not exists idx_budget_user on public.budgets(user_id);
create index if not exists idx_goal_user on public.savings_goals(user_id);

-- Default categories (user_id is null = shared, read-only)
insert into public.categories (user_id, name, type)
select null, n, t from (values
 ('Pocket Money','income'),('Scholarship','income'),('Part-time Job','income'),
 ('Freelancing','income'),('Family Support','income'),('Other Income','income'),
 ('Food','expense'),('Transportation','expense'),('Education','expense'),('Books','expense'),
 ('Accommodation','expense'),('Shopping','expense'),('Entertainment','expense'),('Health','expense'),
 ('Subscriptions','expense'),('Personal Care','expense'),('Other','expense')
) as d(n,t)
where not exists (select 1 from public.categories where user_id is null);

-- Auto-create a profile when someone signs up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
