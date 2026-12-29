import { session, login, revoke } from "./sessions.mjs";
import { perform } from "./work.mjs";

export async function authorized(db, token, actor, command, guideFor) {
  return db.transaction(async (tx) => {
    const u = await session(tx, token);
    if (!u || (actor && actor !== u.id)) throw Error("Invalid session");
    await tx.query("select set_config('maxx.actor',$1,true)", [u.id]);
    const { rows } = await tx.query(
      "select kind,display_name,org_id from maxx.memberships where user_id=$1 and active limit 2",
      [u.id],
    );
    if (rows.length !== 1) throw Error("Invalid membership");
    const m = rows[0];
    if (m.org_id !== u.org_id || !["client", "employee"].includes(m.kind))
      throw Error("Invalid account scope");
    if (guideFor) {
      if (
        !actor ||
        guideFor.org !== m.org_id ||
        guideFor.employee !== (m.kind === "employee")
      )
        throw Error("Membership changed");
      return perform(tx, u.id, undefined, true);
    }
    if (actor) return perform(tx, u.id, command);
    return {
      actor: u.id,
      employee: m.kind === "employee",
      person: m.display_name,
      org: m.org_id,
    };
  });
}
export async function authenticate(db, email, password) {
  const result = await login(db, email, password);
  if (!result) return null;
  try {
    await authorized(db, result.token);
    return result.token;
  } catch {
    await revoke(db, result.token);
    return null;
  }
}
