-- Applied only in the isolated development database. No hosted grants.
begin;
set local search_path=pg_catalog;
create table maxx.contacts (
 org_id uuid, user_id uuid, peer_id uuid, peer_name text not null,
 primary key(org_id,user_id,peer_id), check(user_id<>peer_id),
 foreign key(org_id,user_id) references maxx.memberships(org_id,user_id),
 foreign key(org_id,peer_id) references maxx.memberships(org_id,user_id)
);
alter table maxx.contacts enable row level security;
create policy own_contacts on maxx.contacts for select to authenticated using (
 exists (select 1 from maxx.memberships m where m.org_id=contacts.org_id and m.user_id=contacts.user_id)
);
grant select on maxx.contacts to authenticated;

create policy complete_own_task on maxx.tasks for update to authenticated
using (assignee_id=(select maxx.uid())
 and exists (select 1 from maxx.memberships m where m.org_id=tasks.org_id)
 and (seat_id is null or exists (select 1 from maxx.seats s where s.org_id=tasks.org_id and s.id=tasks.seat_id)))
with check (assignee_id=(select maxx.uid()));
grant update(completed_at) on maxx.tasks to authenticated;
create policy contact_only on maxx.messages for insert to authenticated
with check (sender_id=(select maxx.uid()) and exists (
 select 1 from maxx.contacts c where c.org_id=messages.org_id and c.user_id=messages.sender_id and c.peer_id=messages.recipient_id
));
grant insert(org_id,sender_id,recipient_id,body) on maxx.messages to authenticated;
-- Remove access in both directions on deactivation. Reactivation needs explicit reassignment.
create function maxx.clear_contacts() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 delete from maxx.contacts where org_id=new.org_id and new.user_id in (user_id,peer_id);
 return new;
end $$;
create trigger disable_messaging after update of active on maxx.memberships
for each row when (not new.active) execute function maxx.clear_contacts();
commit;
