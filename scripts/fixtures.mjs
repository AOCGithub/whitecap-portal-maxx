// Private, disposable, in-memory PostgreSQL. Never connects to a Supabase project.
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
export const id = (n) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
export async function fixtures() {
  const db = new PGlite();
  await db.exec(`create role anon; create role service_role; create role authenticated;
 `);
  const sql = async (file) =>
    readFile(new URL("../database/" + file + ".sql", import.meta.url), "utf8");
  await db.exec(await sql("001-foundation"));
  // Local stand-in for the hosted identity function. Never create a shared auth schema.
  await db.exec(`create function maxx.uid() returns uuid language sql stable as
 $$select nullif(current_setting('maxx.actor',true),'')::uuid$$;`);
  await db.exec(
    (await sql("002-read-policies")).replaceAll("auth.uid()", "maxx.uid()"),
  );
  await db.exec(await sql("003-demo-work"));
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
 insert into maxx.messages(org_id,sender_id,recipient_id,body) values ('${id(10)}','${id(1)}','${id(2)}','Hi Bea, can we confirm your priorities before kickoff?');
 insert into maxx.contacts values ('${id(10)}','${id(1)}','${id(2)}','Bea Cruz'),('${id(10)}','${id(2)}','${id(1)}','Alex Morgan');`);
  db.pgliteOnly = true;
  return db;
}
export function asUser(db, uid, fn) {
  return db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('maxx.actor',$1,true)", [uid]);
    return fn(tx);
  });
}

export async function demoData(db) {
  await db.exec(`
 update maxx.seats set title='AI Digital Specialist',stage='service',schedule='Monday–Friday · 40 hours per week' where id='${id(11)}';
 update maxx.seats set title='AI Automation Developer',schedule='Monday–Friday · 40 hours per week' where id='${id(12)}';
 update maxx.tasks set title='Complete AI safety training' where title='Assigned';
 insert into maxx.tasks(org_id,assignee_id,seat_id,title,category,details) values
 ('${id(10)}','${id(1)}','${id(12)}','Review your role brief','brief','Map catalog workflows, build automations and document exceptions. Skills include API integration and workflow testing.'),
 ('${id(10)}','${id(2)}','${id(11)}','Review client brief','onboarding','Maintain the product catalog, check listing accuracy and report issues to the client lead.'),
 ('${id(10)}','${id(2)}','${id(11)}','Prepare for kickoff','kickoff','January 11, 2027 · 9 PM Manila / 8 AM New York');
 update maxx.resources set title='Preparing your role brief',content='Describe the priorities, skills and work schedule. Confirm the quote before recruitment. Reviewing the brief alone does not authorize sourcing.' where title='A';
 update maxx.resources set title='Working with your client',content='Your client sets daily priorities and reviews your work. Contact Whitecap for employment support.' where title='B';
 insert into maxx.resources(org_id,title,content,audience,published,cap_allowed,source_url) values
 ('${id(10)}','Who manages daily work?','The client sets priorities and reviews work. Whitecap provides employment support.','both',true,true,'https://whitecapteams.com/company-reference'),
 ('${id(10)}','What happens after discovery?','Clarify the role and quote with Whitecap before moving on to recruitment and selection.','client',true,true,'https://whitecapteams.com/how-it-works'),
 ('${id(10)}','How do I prepare for kickoff?','Check the assignment, confirm the schedule and bring questions about access to the kickoff.','employee',true,true,null);`);
}
