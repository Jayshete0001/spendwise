-- SpendWise RLS policies. Run AFTER schema.sql.
alter table public.profiles      enable row level security;
alter table public.categories    enable row level security;
alter table public.transactions  enable row level security;
alter table public.budgets       enable row level security;
alter table public.savings_goals enable row level security;

-- profiles: id = auth.uid()
create policy "profiles_select" on public.profiles for select using (id = auth.uid());
create policy "profiles_insert" on public.profiles for insert with check (id = auth.uid());
create policy "profiles_update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete" on public.profiles for delete using (id = auth.uid());

-- categories: read defaults (user_id null) + own; write only own
create policy "cat_select" on public.categories for select using (user_id is null or user_id = auth.uid());
create policy "cat_insert" on public.categories for insert with check (user_id = auth.uid());
create policy "cat_update" on public.categories for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "cat_delete" on public.categories for delete using (user_id = auth.uid());

-- same four policies for the other user-owned tables
do $$ declare t text; begin
  foreach t in array array['transactions','budgets','savings_goals'] loop
    execute format('create policy "%1$s_select" on public.%1$s for select using (user_id = auth.uid())', t);
    execute format('create policy "%1$s_insert" on public.%1$s for insert with check (user_id = auth.uid())', t);
    execute format('create policy "%1$s_update" on public.%1$s for update using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create policy "%1$s_delete" on public.%1$s for delete using (user_id = auth.uid())', t);
  end loop;
end $$;
