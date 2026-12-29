-- Whitecap portal: authenticated read-only access. No changes to API exposure.
begin;
set local lock_timeout='2s';
set local search_path=pg_catalog;
do $guard$
begin
 if exists(select 1 from pg_policies where schemaname='maxx')
 or (select count(*) from pg_class where relnamespace='maxx'::regnamespace and relkind='r' and relrowsecurity)<>6
 then raise exception 'Unexpected maxx layout or policies. Review before applying.'; end if;
end $guard$;

create policy own_active_membership on maxx.memberships for select to authenticated
using (active and user_id=(select auth.uid()));

create policy joined_organization on maxx.organizations for select to authenticated
using (exists (select 1 from maxx.memberships m where m.org_id=organizations.id));

create policy visible_seat on maxx.seats for select to authenticated
using (exists (select 1 from maxx.memberships m where m.org_id=seats.org_id
 and (m.kind='client' or m.user_id=seats.employee_id)));

create policy assigned_task on maxx.tasks for select to authenticated
using (assignee_id=(select auth.uid())
 and exists (select 1 from maxx.memberships m where m.org_id=tasks.org_id)
 and (seat_id is null or exists (select 1 from maxx.seats s where s.org_id=tasks.org_id and s.id=tasks.seat_id)));

create policy conversation_participant on maxx.messages for select to authenticated
using (exists (select 1 from maxx.memberships m where m.org_id=messages.org_id
 and m.user_id in (messages.sender_id,messages.recipient_id)));

create policy published_for_role on maxx.resources for select to authenticated
using (published and exists (select 1 from maxx.memberships m where m.org_id=resources.org_id
 and (resources.audience='both' or resources.audience=m.kind)));

grant usage on schema maxx to authenticated;
grant select on maxx.memberships,maxx.organizations,maxx.seats,maxx.tasks,maxx.messages,maxx.resources to authenticated;
commit;
