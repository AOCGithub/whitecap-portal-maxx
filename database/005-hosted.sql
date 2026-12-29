-- One-time setup after 001 and 002. Requires administrator authorization for the single role.
begin;
set local search_path=pg_catalog;
set local lock_timeout='2s';
do $guard$
begin
 if exists (select from maxx.memberships) or exists(select from maxx.organizations)
 or (select count(*) from pg_policies where schemaname='maxx')<>6 then
 raise exception 'Expected the empty Maxx foundation'; end if;
end $guard$;
create role maxx_portal nologin noinherit;
alter role maxx_portal set search_path=pg_catalog,maxx;
alter role maxx_portal set statement_timeout='10s';
alter role maxx_portal connection limit 8;
create function maxx.uid() returns uuid language sql stable set search_path=pg_catalog as
$$select nullif(current_setting('maxx.actor',true),'')::uuid$$;
revoke all on function maxx.uid() from public;
grant execute on function maxx.uid() to maxx_portal;

create table maxx.portal_accounts(
 user_id uuid primary key,
 org_id uuid not null,
 email text not null unique check(email=lower(btrim(email))),
 salt text not null,
 password_hash text not null,
 failures integer not null default 0,
 locked_until timestamptz,
 foreign key(org_id,user_id) references maxx.memberships(org_id,user_id)
);
create table maxx.portal_sessions(
 token_hash text primary key,
 user_id uuid not null references maxx.portal_accounts(user_id) on delete cascade,
 expires_at timestamptz not null
);
create index portal_expiry on maxx.portal_sessions(expires_at);
alter table maxx.portal_accounts enable row level security;
alter table maxx.portal_sessions enable row level security;
revoke all on maxx.portal_accounts,maxx.portal_sessions from public,anon,authenticated,service_role;
create function maxx.end_portal_sessions() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 delete from maxx.portal_sessions where user_id=new.user_id;
 return new;
end $$;
revoke all on function maxx.end_portal_sessions() from public;
create trigger end_sessions after update of active,kind on maxx.memberships
for each row when (not new.active or new.kind<>old.kind) execute function maxx.end_portal_sessions();

create table maxx.contacts (
 org_id uuid, user_id uuid, peer_id uuid, peer_name text not null,
 primary key(org_id,user_id,peer_id), check(user_id<>peer_id),
 foreign key(org_id,user_id) references maxx.memberships(org_id,user_id),
 foreign key(org_id,peer_id) references maxx.memberships(org_id,user_id)
);
alter table maxx.contacts enable row level security;
create policy own_contacts on maxx.contacts for select to maxx_portal using (
 exists (select 1 from maxx.memberships m where m.org_id=contacts.org_id and m.user_id=contacts.user_id)
);
grant select on maxx.contacts to maxx_portal;

create policy complete_own_task on maxx.tasks for update to maxx_portal
using (assignee_id=(select maxx.uid())
 and exists (select 1 from maxx.memberships m where m.org_id=tasks.org_id)
 and (seat_id is null or exists (select 1 from maxx.seats s where s.org_id=tasks.org_id and s.id=tasks.seat_id)))
with check (assignee_id=(select maxx.uid()));
grant update(completed_at) on maxx.tasks to maxx_portal;
create policy contact_only on maxx.messages for insert to maxx_portal
with check (sender_id=(select maxx.uid()) and exists (
 select 1 from maxx.contacts c where c.org_id=messages.org_id and c.user_id=messages.sender_id and c.peer_id=messages.recipient_id
));
grant insert(org_id,sender_id,recipient_id,body) on maxx.messages to maxx_portal;
-- Remove access in both directions on deactivation. Reactivation needs explicit reassignment.
create function maxx.clear_contacts() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 delete from maxx.contacts where org_id=new.org_id and new.user_id in (user_id,peer_id);
 return new;
end $$;
create trigger disable_messaging after update of active on maxx.memberships
for each row when (not new.active) execute function maxx.clear_contacts();


create policy portal_own_active_membership on maxx.memberships for select to maxx_portal
using (active and user_id=(select maxx.uid()));

create policy portal_joined_organization on maxx.organizations for select to maxx_portal
using (exists (select 1 from maxx.memberships m where m.org_id=organizations.id));

create policy portal_visible_seat on maxx.seats for select to maxx_portal
using (exists (select 1 from maxx.memberships m where m.org_id=seats.org_id
 and (m.kind='client' or m.user_id=seats.employee_id)));

create policy portal_assigned_task on maxx.tasks for select to maxx_portal
using (assignee_id=(select maxx.uid())
 and exists (select 1 from maxx.memberships m where m.org_id=tasks.org_id)
 and (seat_id is null or exists (select 1 from maxx.seats s where s.org_id=tasks.org_id and s.id=tasks.seat_id)));

create policy portal_conversation_participant on maxx.messages for select to maxx_portal
using (exists (select 1 from maxx.memberships m where m.org_id=messages.org_id
 and m.user_id in (messages.sender_id,messages.recipient_id)));

create policy portal_published_for_role on maxx.resources for select to maxx_portal
using (published and exists (select 1 from maxx.memberships m where m.org_id=resources.org_id
 and (resources.audience='both' or resources.audience=m.kind)));

grant usage on schema maxx to maxx_portal;
grant select on maxx.memberships,maxx.organizations,maxx.seats,maxx.tasks,maxx.messages,maxx.resources to maxx_portal;

revoke all on maxx.contacts from public,anon,authenticated,service_role;
revoke all on function maxx.clear_contacts() from public;
create policy server_accounts on maxx.portal_accounts for all to maxx_portal using (true)
with check ((email='client@example.test' and user_id='c142281e-299d-4961-9090-65bb56e476f1') or
(email='employee@example.test' and user_id='59faa983-56d4-4328-84ad-5684707b4365'));
grant select,insert(user_id,org_id,email,salt,password_hash), update(failures,locked_until) on maxx.portal_accounts to maxx_portal;
create policy server_sessions on maxx.portal_sessions for all to maxx_portal using (true) with check (true);
grant select,insert,delete on maxx.portal_sessions to maxx_portal;
-- Two fictional test identities only. Password hashes are provisioned by the local CLI.
insert into maxx.organizations(id,name) values ('abb02768-e51c-4c1a-bbca-78064a819189','Northstar Studio');
insert into maxx.memberships(org_id,user_id,display_name,kind)
 values ('abb02768-e51c-4c1a-bbca-78064a819189','c142281e-299d-4961-9090-65bb56e476f1','Alex Morgan','client'),('abb02768-e51c-4c1a-bbca-78064a819189','59faa983-56d4-4328-84ad-5684707b4365','Bea Cruz','employee');
insert into maxx.contacts values ('abb02768-e51c-4c1a-bbca-78064a819189','c142281e-299d-4961-9090-65bb56e476f1','59faa983-56d4-4328-84ad-5684707b4365','Bea Cruz'),('abb02768-e51c-4c1a-bbca-78064a819189','59faa983-56d4-4328-84ad-5684707b4365','c142281e-299d-4961-9090-65bb56e476f1','Alex Morgan');
insert into maxx.seats(org_id,id,title,employee_id) values ('abb02768-e51c-4c1a-bbca-78064a819189','99433444-10c3-4a47-a1d8-e5db6ff41626','A','59faa983-56d4-4328-84ad-5684707b4365'),('abb02768-e51c-4c1a-bbca-78064a819189','89b4cc39-e2c5-4433-8977-a45097b581e9','B',null);
insert into maxx.tasks(org_id,assignee_id,seat_id,title,category) values ('abb02768-e51c-4c1a-bbca-78064a819189','59faa983-56d4-4328-84ad-5684707b4365','99433444-10c3-4a47-a1d8-e5db6ff41626','Assigned','training');
insert into maxx.resources(org_id,title,content,audience,published) values
 ('abb02768-e51c-4c1a-bbca-78064a819189','A','a','client',true),('abb02768-e51c-4c1a-bbca-78064a819189','B','b','employee',true);

 update maxx.seats set title='AI Digital Specialist',stage='service',schedule='Monday–Friday · 40 hours per week' where id='99433444-10c3-4a47-a1d8-e5db6ff41626';
 update maxx.seats set title='AI Automation Developer',schedule='Monday–Friday · 40 hours per week' where id='89b4cc39-e2c5-4433-8977-a45097b581e9';
 update maxx.tasks set title='Complete AI safety training' where org_id='abb02768-e51c-4c1a-bbca-78064a819189' and title='Assigned';
 insert into maxx.tasks(org_id,assignee_id,seat_id,title,category,details) values
 ('abb02768-e51c-4c1a-bbca-78064a819189','c142281e-299d-4961-9090-65bb56e476f1','89b4cc39-e2c5-4433-8977-a45097b581e9','Review your role brief','brief','Map catalog workflows, build automations and document exceptions. Skills include API integration and workflow testing.'),
 ('abb02768-e51c-4c1a-bbca-78064a819189','59faa983-56d4-4328-84ad-5684707b4365','99433444-10c3-4a47-a1d8-e5db6ff41626','Review client brief','onboarding','Maintain the product catalog, check listing accuracy and report issues to the client lead.'),
 ('abb02768-e51c-4c1a-bbca-78064a819189','59faa983-56d4-4328-84ad-5684707b4365','99433444-10c3-4a47-a1d8-e5db6ff41626','Prepare for kickoff','kickoff','January 11, 2027 · 9 PM Manila / 8 AM New York');
 update maxx.resources set title='Preparing your role brief',content='Describe the priorities, skills and work schedule. Confirm the quote before recruitment. Reviewing the brief alone does not authorize sourcing.' where org_id='abb02768-e51c-4c1a-bbca-78064a819189' and title='A';
 update maxx.resources set title='Working with your client',content='Your client sets daily priorities and reviews your work. Contact Whitecap for employment support.' where org_id='abb02768-e51c-4c1a-bbca-78064a819189' and title='B';
 insert into maxx.resources(org_id,title,content,audience,published,cap_allowed,source_url) values
 ('abb02768-e51c-4c1a-bbca-78064a819189','Who manages daily work?','The client sets priorities and reviews work. Whitecap provides employment support.','both',true,true,'https://whitecapteams.com/company-reference'),
 ('abb02768-e51c-4c1a-bbca-78064a819189','What happens after discovery?','Clarify the role and quote with Whitecap before moving on to recruitment and selection.','client',true,true,'https://whitecapteams.com/how-it-works'),
 ('abb02768-e51c-4c1a-bbca-78064a819189','How do I prepare for kickoff?','Check the assignment, confirm the schedule and bring questions about access to the kickoff.','employee',true,true,null);
do $check$
begin
 if exists(select from pg_roles where rolname='maxx_portal' and (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication or rolinherit))
 or exists(select from pg_namespace n join pg_class c on c.relnamespace=n.oid
 where n.nspname not in ('maxx','information_schema','extensions') and n.nspname !~ '^pg_'
 and c.relkind in ('r','v','m','p','f') and has_schema_privilege('maxx_portal',n.oid,'USAGE')
 and has_any_column_privilege('maxx_portal',c.oid,'SELECT,INSERT,UPDATE,REFERENCES'))
 or exists(select from pg_namespace where nspname !~ '^pg_' and has_schema_privilege('maxx_portal',oid,'CREATE'))
 then raise exception 'Role exceeds scope'; end if;
end $check$;
commit;
