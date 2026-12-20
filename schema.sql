-- Run in Supabase SQL Editor. Authenticated users can only read/write their own row.
create table if not exists public.workspaces (user_id uuid primary key references auth.users(id) on delete cascade, workspace jsonb not null, updated_at timestamptz not null default now());
alter table public.workspaces enable row level security;
revoke all on public.workspaces from anon;
grant select, insert, update, delete on public.workspaces to authenticated;
drop policy if exists "Owner can read workspace" on public.workspaces;
create policy "Owner can read workspace" on public.workspaces for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Owner can insert workspace" on public.workspaces;
create policy "Owner can insert workspace" on public.workspaces for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Owner can update workspace" on public.workspaces;
create policy "Owner can update workspace" on public.workspaces for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Owner can delete workspace" on public.workspaces;
create policy "Owner can delete workspace" on public.workspaces for delete to authenticated using ((select auth.uid()) = user_id);
