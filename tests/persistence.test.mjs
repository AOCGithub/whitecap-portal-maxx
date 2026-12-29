import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { provision, client, employee } from "../scripts/hosted.mjs";
import { authenticate, authorized } from "../scripts/store.mjs";
import { revoke } from "../scripts/sessions.mjs";

test("persistent portal with restricted role and database restart", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "maxx-test-"));
  let db = new PGlite(dir);
  t.after(async () => {
    await db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  await db.exec(
    "create role anon; create role service_role; create role authenticated; create schema auth;create function auth.uid() returns uuid language sql as $$select null::uuid$$;",
  );
  for (const file of ["001-foundation", "002-read-policies", "005-hosted"])
    await db.exec(readFileSync("database/" + file + ".sql", "utf8"));
  await db.exec("set role maxx_portal");
  const [a, b] = await provision(db);
  const token = await authenticate(db, a.email, a.password);
  assert.ok(token);
  const second = await authenticate(db, b.email, b.password);
  assert.ok(second);
  assert.equal(await authenticate(db, a.email, "wrong"), null);
  const data = await authorized(db, token, client);
  await authorized(db, token, client, {
    type: "task",
    id: data.tasks[0].id,
    done: true,
  });
  await authorized(db, second, employee, {
    type: "message",
    body: "Persist this",
  });
  await assert.rejects(authorized(db, token, employee));
  await assert.rejects(db.query("update maxx.memberships set kind='client'"), {
    code: "42501",
  });
  await db.close();
  db = new PGlite(dir);
  await db.exec("set role maxx_portal");
  assert.deepEqual(await provision(db), []);
  const saved = await authorized(db, token, client);
  assert.ok(saved.tasks[0].done);
  assert.equal(saved.messages.at(-1).body, "Persist this");
  const profile = await authorized(db, token);
  const guide = await authorized(db, token, client, undefined, profile);
  assert.equal(guide.messages.length, 0);
  assert.ok(guide.resources.length > 0);
  assert.ok(guide.resources.every((row) => row.cap_allowed));
  assert.ok(!guide.resources.some((row) => row.title.includes("kickoff")));
  await assert.rejects(
    authorized(db, token, client, undefined, { ...profile, employee: true }),
  );
  await assert.rejects(
    authorized(db, token, client, undefined, { ...profile, org: "other" }),
  );
  await assert.rejects(authorized(db, second, client, undefined, profile));
  await revoke(db, token);
  await assert.rejects(authorized(db, token, client, undefined, profile));
  await assert.rejects(authorized(db, token, client));
  assert.ok(await authenticate(db, a.email, a.password));
  await db.exec(
    "reset role;update maxx.memberships set active=false where kind='employee';set role maxx_portal",
  );
  await assert.rejects(authorized(db, second, employee));
  assert.equal(await authenticate(db, b.email, b.password), null);
});
