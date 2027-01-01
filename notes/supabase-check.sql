-- 權限檢查：把結果截圖即可
select tablename, policyname, cmd, roles::text, qual, with_check from pg_policies where tablename in ('saves','saves_history') order by tablename, cmd;
select table_name, grantee, string_agg(privilege_type, ',' order by privilege_type) as privileges
from information_schema.role_table_grants where table_name in ('saves','saves_history') and grantee in ('anon','authenticated') group by 1,2 order by 1,2;
