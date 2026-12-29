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
  await t.test(
    "retiring the legacy Maxx grants leaves shared roles without access",
    async () => {
      await db.exec(readFileSync("database/006-restrict-maxx.sql", "utf8"));
      for (const name of ["anon", "authenticated", "service_role"]) {
        await db.exec("set role " + name);
        await assert.rejects(db.query("select 1 from maxx.memberships"), {
          code: "42501",
        });
        await db.exec("reset role");
      }
    },
  );
  await db.exec("set role maxx_portal");
  const [a, b] = await provision(db);
  const token = await authenticate(db, a.email, a.password);
  assert.ok(token);
  const second = await authenticate(db, b.email, b.password);
  assert.ok(second);
  assert.equal(await authenticate(db, a.email, "wrong"), null);
  await t.test(
    "restricted portal role, RLS and both assigned workspaces",
    async () => {
      const {
        rows: [role],
      } = await db.query(
        "select current_user as name, rolsuper, rolbypassrls from pg_roles where rolname=current_user",
      );
      assert.deepEqual(role, {
        name: "maxx_portal",
        rolsuper: false,
        rolbypassrls: false,
      });
      const { rows: tables } = await db.query(
        "select relname,relrowsecurity from pg_class where relnamespace='maxx'::regnamespace and relkind='r'",
      );
      assert.equal(tables.length, 9);
      assert.ok(tables.every((t) => t.relrowsecurity));
      const c = await authorized(db, token, client);
      const e = await authorized(db, second, employee);
      assert.deepEqual(
        c.tasks.map((t) => t.category),
        ["brief"],
      );
      assert.deepEqual(e.tasks.map((t) => t.category).sort(), [
        "kickoff",
        "onboarding",
        "training",
      ]);
      assert.equal(e.seats.length, 1);
      assert.equal(e.seats[0].stage, "service");
      assert.equal(c.seats.length, 2);
      assert.ok(!e.resources.some((r) => r.title.includes("role brief")));
      assert.ok(!c.resources.some((r) => r.title.includes("kickoff")));
      await assert.rejects(
        authorized(db, second, employee, {
          type: "task",
          id: c.tasks[0].id,
          done: true,
        }),
      );
      await assert.rejects(
        authorized(db, token, client, {
          type: "task",
          id: e.tasks[0].id,
          done: true,
        }),
      );
      await assert.rejects(authorized(db, second, client));
      await assert.rejects(authorized(db, "invalid", employee));
    },
  );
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
  await t.test(
    "five failures lock a test account until the window ends",
    async () => {
      for (let i = 0; i < 4; i++)
        assert.equal(await authenticate(db, a.email, "wrong"), null);
      // One failure occurred before restarting the database.
      assert.equal(await authenticate(db, a.email, a.password), null);
      await db.query(
        "update maxx.portal_accounts set locked_until=now()-interval '1 second' where user_id=$1",
        [client],
      );
      assert.ok(await authenticate(db, a.email, a.password));
    },
  );
  await t.test(
    "expiration blocks reads even before session cleanup",
    async () => {
      const fresh = await authenticate(db, a.email, a.password);
      assert.ok(fresh);
      await db.exec(
        "reset role;update maxx.portal_sessions set expires_at=now()-interval '1 second' where user_id='" +
          client +
          "';set role maxx_portal",
      );
      await assert.rejects(authorized(db, fresh, client));
    },
  );
  await db.exec(
    "reset role;update maxx.memberships set active=false where kind='employee';set role maxx_portal",
  );
  await assert.rejects(authorized(db, second, employee));
  assert.equal(await authenticate(db, b.email, b.password), null);
});
