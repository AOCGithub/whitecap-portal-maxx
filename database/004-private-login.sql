-- New, private objects only. No shared Auth, role or project setting changes.
begin;
set local lock_timeout='2s';
set local search_path=pg_catalog;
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
commit;
