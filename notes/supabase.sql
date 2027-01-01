-- 阿兩的冒險世界 V3：雲端存檔資料表（在 Supabase → SQL Editor 貼上執行一次）
create table if not exists public.saves (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  profile text not null default 'aliang',
  data jsonb not null,
  rev bigint not null default 1,
  device text,
  updated_at timestamptz not null default now(),
  primary key (user_id, profile)
);
alter table public.saves enable row level security;
drop policy if exists "saves_select_own" on public.saves;
drop policy if exists "saves_insert_own" on public.saves;
drop policy if exists "saves_update_own" on public.saves;
create policy "saves_select_own" on public.saves for select to authenticated using (auth.uid() = user_id);
create policy "saves_insert_own" on public.saves for insert to authenticated with check (auth.uid() = user_id);
create policy "saves_update_own" on public.saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.saves from anon;
grant select, insert, update on public.saves to authenticated;
