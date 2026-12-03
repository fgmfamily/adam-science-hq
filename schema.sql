-- Adam's Science HQ: one table, one row per login. Run this ONCE in Supabase > SQL Editor.
create table if not exists public.progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  json       text not null,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

-- Each logged-in user can only see and change their OWN row.
drop policy if exists "own row read"   on public.progress;
drop policy if exists "own row insert" on public.progress;
drop policy if exists "own row update" on public.progress;

create policy "own row read"   on public.progress for select to authenticated using (auth.uid() = user_id);
create policy "own row insert" on public.progress for insert to authenticated with check (auth.uid() = user_id);
create policy "own row update" on public.progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Nobody who is not logged in can touch it.
revoke all on public.progress from anon;
grant select, insert, update on public.progress to authenticated;
