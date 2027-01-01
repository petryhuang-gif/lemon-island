-- 第三輪：雲端存檔歷史版本 + 伺服器端防呆（在 Supabase → SQL Editor 貼上執行一次）
-- 1) 每次更新前，自動把舊版本存進 saves_history（最多留 200 版），萬一資料被蓋掉可以救回
-- 2) 伺服器檢查版本號必須 +1，且不能把資料改到別人帳號
create table if not exists public.saves_history (
  id bigserial primary key,
  user_id uuid not null,
  profile text not null,
  rev bigint,
  data jsonb not null,
  saved_at timestamptz not null default now()
);
alter table public.saves_history enable row level security;
drop policy if exists "hist_select_own" on public.saves_history;
create policy "hist_select_own" on public.saves_history for select to authenticated using (auth.uid() = user_id);
revoke all on public.saves_history from anon, authenticated;
grant select on public.saves_history to authenticated;

create or replace function public.saves_keep_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.rev <> old.rev + 1 then raise exception 'rev must increase by 1'; end if;
  new.user_id := old.user_id;
  new.profile := old.profile;
  insert into public.saves_history(user_id, profile, rev, data) values (old.user_id, old.profile, old.rev, old.data);
  delete from public.saves_history h where h.user_id = old.user_id and h.profile = old.profile
    and h.id not in (select id from public.saves_history where user_id = old.user_id and profile = old.profile order by id desc limit 200);
  return new;
end $$;
drop trigger if exists saves_history_trg on public.saves;
create trigger saves_history_trg before update on public.saves for each row execute function public.saves_keep_history();
revoke delete on public.saves from authenticated;

-- 檢查用（執行後看結果）：兩張表的 rls 都要是 true；saves 只有 authenticated 的 select/insert/update
select relname as table_name, relrowsecurity as rls_on from pg_class where relname in ('saves','saves_history');
