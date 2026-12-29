-- Maxx | Whitecap portal foundation. New schema only.
begin;
set local lock_timeout='2s';
set local search_path=pg_catalog;
create schema maxx;
create table maxx.organizations (
 id uuid primary key default gen_random_uuid(), name text not null check(btrim(name)<>''),
 created_at timestamptz not null default now());
create table maxx.memberships (
 org_id uuid references maxx.organizations(id), user_id uuid not null,
 display_name text not null, kind text not null check(kind in ('client','employee')),
 active boolean not null default true, primary key(org_id,user_id), unique(org_id,user_id,kind));
create index memberships_by_user on maxx.memberships(user_id,org_id);
create table maxx.seats (
 org_id uuid references maxx.organizations(id), id uuid default gen_random_uuid(),
 title text not null, stage text not null default 'discovery' check(stage in ('discovery','recruitment','service')),
 employee_id uuid, employee_kind text generated always as ('employee'::text) stored,
 schedule text, primary key(org_id,id),
 foreign key(org_id,employee_id,employee_kind) references maxx.memberships(org_id,user_id,kind));
create table maxx.tasks (
 org_id uuid, id uuid default gen_random_uuid(), assignee_id uuid not null, seat_id uuid,
 title text not null, details text, category text not null, due_at timestamptz, completed_at timestamptz,
 primary key(org_id,id), foreign key(org_id,assignee_id) references maxx.memberships(org_id,user_id),
 foreign key(org_id,seat_id) references maxx.seats(org_id,id));
create index tasks_by_member on maxx.tasks(org_id,assignee_id);
create table maxx.messages (
 org_id uuid, id uuid default gen_random_uuid(), sender_id uuid not null, recipient_id uuid not null,
 body text not null check(length(btrim(body)) between 1 and 5000), created_at timestamptz not null default now(),
 primary key(org_id,id), check(sender_id<>recipient_id),
 foreign key(org_id,sender_id) references maxx.memberships(org_id,user_id),
 foreign key(org_id,recipient_id) references maxx.memberships(org_id,user_id));
create index inbox on maxx.messages(org_id,recipient_id,created_at);
create index sent on maxx.messages(org_id,sender_id,created_at);
create table maxx.resources (
 org_id uuid references maxx.organizations(id), id uuid default gen_random_uuid(),
 title text not null, content text not null, source_url text,
 audience text not null check(audience in ('client','employee','both')),
 published boolean not null default false, cap_allowed boolean not null default false,
 primary key(org_id,id), check(not cap_allowed or published));
alter table maxx.organizations enable row level security;
alter table maxx.memberships enable row level security;
alter table maxx.seats enable row level security;
alter table maxx.tasks enable row level security;
alter table maxx.messages enable row level security;
alter table maxx.resources enable row level security;
do $check$
begin
 if exists(select 1 from pg_roles where rolname in ('anon','authenticated','service_role') and has_schema_privilege(oid,'maxx','usage')) then
 raise exception 'Unexpected schema access'; end if;
end $check$;
commit;
