// Private, disposable, in-memory PostgreSQL. Never connects to a Supabase project.
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
export const id = (n) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
export async function fixtures() {
  const db = new PGlite();
  await db.exec(`create role anon; create role service_role; create role authenticated;
 create schema auth; grant usage on schema auth to authenticated;
 create function auth.uid() returns uuid language sql stable as
 $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`);
  for (const file of ["001-foundation", "002-read-policies"])
    await db.exec(
      await readFile(
        new URL("../database/" + file + ".sql", import.meta.url),
        "utf8",
      ),
    );
  await db.exec(`
 insert into maxx.organizations(id,name) values ('${id(10)}','Northstar Studio'),('${id(20)}','Second Studio');
 insert into maxx.memberships values
 ('${id(10)}','${id(1)}','Alex Morgan','client',true),
 ('${id(10)}','${id(2)}','Bea Cruz','employee',true),
 ('${id(10)}','${id(3)}','Other employee','employee',true),
 ('${id(10)}','${id(4)}','Inactive','client',false),
 ('${id(20)}','${id(5)}','Other client','client',true);
 insert into maxx.seats(org_id,id,title,employee_id) values
 ('${id(10)}','${id(11)}','A','${id(2)}'),('${id(10)}','${id(12)}','B',null),('${id(20)}','${id(21)}','C',null);
 insert into maxx.tasks(org_id,assignee_id,seat_id,title,category) values
 ('${id(10)}','${id(2)}','${id(11)}','Assigned','training'),('${id(10)}','${id(2)}','${id(12)}','Reassigned','training');
 insert into maxx.resources(org_id,title,content,audience,published) values
 ('${id(10)}','A','a','client',true),('${id(10)}','B','b','employee',true),('${id(10)}','C','c','both',false);
 insert into maxx.messages(org_id,sender_id,recipient_id,body) values ('${id(10)}','${id(1)}','${id(2)}','Private');`);
  return db;
}
export function asUser(db, uid, fn) {
  return db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [uid]);
    return fn(tx);
  });
}
