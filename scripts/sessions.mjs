import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
const hash = (pw, salt) =>
  derive(pw, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 });
const digest = (token) => createHash("sha256").update(token).digest("hex");

export async function enroll(tx, uid, org, email) {
  const password = randomBytes(18).toString("base64url");
  const salt = randomBytes(24).toString("hex");
  await tx.query(
    "insert into maxx.portal_accounts(user_id,org_id,email,salt,password_hash) values($1,$2,$3,$4,$5)",
    [uid, org, email, salt, (await hash(password, salt)).toString("hex")],
  );
  return { email, password };
}
export async function login(db, email, password) {
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !password ||
    password.length > 1024 ||
    email.length > 254
  )
    return null;
  return db.transaction(async (tx) => {
    const {
      rows: [a],
    } = await tx.query(
      "select *,locked_until>now() as blocked from maxx.portal_accounts where email=$1 for update",
      [email.trim().toLowerCase()],
    );
    if (a?.blocked) return null;
    const key = await hash(
      password,
      a?.salt ?? "000000000000000000000000000000000000000000000000",
    );
    if (!a) return null;
    if (!timingSafeEqual(key, Buffer.from(a.password_hash, "hex"))) {
      await tx.query(
        "update maxx.portal_accounts set failures=(failures+1)%5,locked_until=case when failures>=4 then now()+interval '5 minutes' end where user_id=$1",
        [a.user_id],
      );
      return null;
    }
    await tx.query(
      "update maxx.portal_accounts set failures=0,locked_until=null where user_id=$1",
      [a.user_id],
    );
    await tx.query("delete from maxx.portal_sessions where expires_at<=now()");
    const token = randomBytes(32).toString("base64url");
    await tx.query(
      "insert into maxx.portal_sessions(token_hash,user_id,expires_at) values($1,$2,now()+interval '30 minutes')",
      [digest(token), a.user_id],
    );
    return {
      token,
      user: { id: a.user_id, email: a.email, role: "authenticated" },
    };
  });
}
export async function session(db, token) {
  if (!token || !/^[-_A-Za-z0-9]{43}$/.test(token)) return null;
  const {
    rows: [u],
  } = await db.query(
    "select a.user_id as id,a.email,a.org_id from maxx.portal_sessions s join maxx.portal_accounts a using(user_id) where s.token_hash=$1 and s.expires_at>now()",
    [digest(token)],
  );
  return u ?? null;
}
export async function revoke(db, token) {
  await db.query("delete from maxx.portal_sessions where token_hash=$1", [
    digest(token),
  ]);
}
