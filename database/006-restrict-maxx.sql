-- Retire only the Maxx grants from 002. Keep RLS policies and shared Auth intact.
begin;
set local lock_timeout='2s';
set local search_path=pg_catalog;
revoke select on maxx.memberships,maxx.organizations,maxx.seats,maxx.tasks,maxx.messages,maxx.resources from authenticated;
revoke usage on schema maxx from authenticated;
do $check$
begin
 if not has_schema_privilege('maxx_portal','maxx','USAGE')
 or (select count(*) from pg_class where relnamespace='maxx'::regnamespace
 and relkind='r' and relrowsecurity and has_table_privilege('maxx_portal',oid,'SELECT'))<>9
 or exists(select 1 from pg_roles r where r.rolname in ('anon','authenticated','service_role')
 and (has_schema_privilege(r.oid,'maxx','USAGE')
 or exists(select 1 from pg_class c where c.relnamespace='maxx'::regnamespace
 and c.relkind='r' and has_any_column_privilege(r.oid,c.oid,'SELECT'))))
 then raise exception 'Maxx read permission checks failed'; end if;
end $check$;
commit;
