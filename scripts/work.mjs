// The session determines the actor. Never accept a sender, org, role or recipient from a form.
export async function work(db, uid, command = {}) {
  return scoped(db, uid, (tx) => perform(tx, uid, command));
}
export async function scoped(db, uid, fn) {
  return db.transaction(async (tx) => {
    if (db.pgliteOnly) await tx.exec("set local role authenticated");
    await tx.query("select set_config('maxx.actor',$1,true)", [uid]);
    return fn(tx);
  });
}
export async function perform(tx, uid, command = {}, guideOnly = false) {
  if (guideOnly && command.type !== undefined) throw Error("Read only");
  const rows = async (query, params = []) =>
    (await tx.query(query, params)).rows;
  const memberships = await rows(
    "select m.org_id,m.kind,m.display_name,o.name from maxx.memberships m join maxx.organizations o on o.id=m.org_id where m.user_id=$1 and m.active",
    [uid],
  );
  if (memberships.length !== 1) throw Error("Access denied");
  const m = memberships[0],
    org = m.org_id;
  const contacts = await rows(
    "select peer_id,peer_name from maxx.contacts where org_id=$1 and user_id=$2 limit 2",
    [org, uid],
  );
  const peer = contacts.length === 1 ? contacts[0] : null;
  if (command.type === "message") {
    const body = typeof command.body === "string" ? command.body.trim() : "";
    if (!peer || !body || body.length > 500) throw Error("Invalid message");
    await rows(
      "insert into maxx.messages(org_id,sender_id,recipient_id,body) values($1,$2,$3,$4)",
      [org, uid, peer.peer_id, body],
    );
  } else if (command.type === "task") {
    const [task] = await rows(
      "select category from maxx.tasks where org_id=$1 and id=$2 and assignee_id=$3",
      [org, command.id, uid],
    );
    if (
      !task ||
      typeof command.done !== "boolean" ||
      (m.kind === "client"
        ? task.category !== "brief"
        : !["training", "onboarding", "kickoff"].includes(task.category))
    )
      throw Error("Invalid task");
    if (
      task.category === "training" &&
      (!command.done || command.answer !== "wait")
    )
      throw Error("Approval required");
    const changed = await rows(
      "update maxx.tasks set completed_at=case when $1 then now() else null end where org_id=$2 and id=$3 and assignee_id=$4 returning id",
      [command.done, org, command.id, uid],
    );
    if (changed.length !== 1) throw Error("Task unavailable");
  } else if (command.type !== undefined) throw Error("Unsupported command");
  return {
    name: m.name,
    contact: peer?.peer_name ?? null,
    seats: await rows(
      "select id,title,stage,schedule from maxx.seats where org_id=$1 order by title",
      [org],
    ),
    tasks: await rows(
      "select id,seat_id,title,category,details,completed_at is not null as done from maxx.tasks where org_id=$1 order by title",
      [org],
    ),
    resources: await rows(
      "select title,content,cap_allowed,source_url from maxx.resources where org_id=$1" +
        (guideOnly ? " and published and cap_allowed" : "") +
        " order by title",
      [org],
    ),
    messages:
      !guideOnly && peer
        ? (
            await rows(
              "select id,body,sender_id=$2 as mine from maxx.messages where org_id=$1 and ((sender_id=$2 and recipient_id=$3) or (sender_id=$3 and recipient_id=$2)) order by created_at desc,id desc limit 50",
              [org, uid, peer.peer_id],
            )
          ).reverse()
        : [],
  };
}
