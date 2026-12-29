import test from "node:test";
import assert from "node:assert/strict";
import { fixtures, asUser, id } from "../scripts/fixtures.mjs";

test("maxx read policies in PostgreSQL", async (t) => {
  const db = await fixtures();
  t.after(() => db.close());
  const expected = [
    ["Client", 1, [1, 1, 2, 0, 1, 1]],
    ["Assigned employee", 2, [1, 1, 1, 1, 1, 1]],
    ["Unassigned employee", 3, [1, 1, 0, 0, 0, 1]],
    ["Inactive", 4, [0, 0, 0, 0, 0, 0]],
    ["Second client", 5, [1, 1, 1, 0, 0, 0]],
    ["No membership", 6, [0, 0, 0, 0, 0, 0]],
  ];
  for (const [label, n, counts] of expected)
    await t.test(label, () =>
      asUser(db, id(n), async (tx) => {
        const tables = [
          "memberships",
          "organizations",
          "seats",
          "tasks",
          "messages",
          "resources",
        ];
        for (const [i, name] of tables.entries()) {
          const { rows } = await tx.query("select * from maxx." + name);
          assert.equal(rows.length, counts[i], name);
          for (const row of rows)
            assert.equal(row.org_id ?? row.id, id(n === 5 ? 20 : 10));
          if (name === "resources" && rows.length)
            assert.equal(rows[0].audience, n === 1 ? "client" : "employee");
          if (name === "tasks" && rows.length)
            assert.equal(rows[0].title, "Assigned");
        }
      }),
    );
  await t.test("membership promotion blocked", () =>
    assert.rejects(
      asUser(db, id(2), (tx) =>
        tx.query("update maxx.memberships set kind='client'"),
      ),
      { code: "42501" },
    ),
  );
  await t.test("anonymous denied", () =>
    assert.rejects(
      db.transaction(async (tx) => {
        await tx.exec("set local role anon");
        await tx.query("select * from maxx.memberships");
      }),
      { code: "42501" },
    ),
  );
  await t.test("revocation removes access", async () => {
    await db.query(
      "update maxx.memberships set active=false where user_id=$1",
      [id(2)],
    );
    await asUser(db, id(2), async (tx) =>
      assert.equal((await tx.query("select * from maxx.seats")).rows.length, 0),
    );
  });
});
