import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import postgres from "postgres";
import { enroll } from "./sessions.mjs";
export const org = "abb02768-e51c-4c1a-bbca-78064a819189";
export const client = "c142281e-299d-4961-9090-65bb56e476f1";
export const employee = "59faa983-56d4-4328-84ad-5684707b4365";
export function connect(password) {
  const sql = postgres({
    host: "aws-0-ap-southeast-1.pooler.supabase.com",
    port: 5432,
    database: "postgres",
    username: "maxx_portal.xztkviobtqznxooakqiz",
    password,
    ssl: {
      rejectUnauthorized: true,
      ca: readFileSync(
        resolve(process.cwd(), "scripts", "supabase-ca.crt"),
        "utf8"
      ),
    },
    max: 2,
    prepare: false,
    connect_timeout: 10,
    idle_timeout: 10,
    fetch_types: false,
  });
  const wrap = (conn) => ({
    query: async (q, p = []) => ({ rows: Array.from(await conn.unsafe(q, p)) }),
  });
  return {
    ...wrap(sql),
    transaction: (fn) => sql.begin((tx) => fn(wrap(tx))),
    close: () => sql.end({ timeout: 3 }),
  };
}
export async function provision(db) {
  return db.transaction(async (tx) => {
    const {
      rows: [role],
    } = await tx.query("select current_user as name");
    if (role.name !== "maxx_portal") throw Error("Unexpected database role");
    if (
      (await tx.query("select 1 from maxx.portal_accounts limit 1")).rows.length
    )
      return [];
    return [
      await enroll(tx, client, org, "client@example.test"),
      await enroll(tx, employee, org, "employee@example.test"),
    ];
  });
}
