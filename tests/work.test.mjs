import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtures, demoData, asUser, id } from "../scripts/fixtures.mjs";
import { work } from "../scripts/work.mjs";

test("isolated portal workflows", async (t) => {
  const db = await fixtures();
  t.after(() => db.close());
  await demoData(db);
  const [client, employee] = await Promise.all([
    work(db, id(1)),
    work(db, id(2)),
  ]);
  const brief = client.tasks[0],
    lesson = employee.tasks.find((t) => t.category === "training");
  await t.test("role scoped resources and assignments", () => {
    assert.equal(client.seats.length, 2);
    assert.equal(employee.seats.length, 1);
    assert.equal(
      employee.resources.some((r) => r.title.includes("discovery")),
      false,
    );
    assert.equal(
      client.resources.some((r) => r.title.includes("kickoff")),
      false,
    );
  });
  await t.test("review persists without starting recruitment", async () => {
    await work(db, id(1), { type: "task", id: brief.id, done: true });
    const snapshot = await work(db, id(1));
    assert.equal(snapshot.tasks[0].done, true);
    assert.equal(
      snapshot.seats.find((s) => s.id === brief.seat_id).stage,
      "discovery",
    );
  });
  await t.test(
    "other user, other tenant and inactive access denied",
    async () => {
      for (const n of [1, 3, 4, 5, 6])
        await assert.rejects(
          work(db, id(n), {
            type: "task",
            id: lesson.id,
            done: true,
            answer: "wait",
          }),
        );
    },
  );
  await t.test("training needs correct answer", async () => {
    const command = { type: "task", id: lesson.id, done: true };
    await assert.rejects(work(db, id(2), command));
    await work(db, id(2), { ...command, answer: "wait" });
    assert.equal(
      (await work(db, id(2))).tasks.find((t) => t.id === lesson.id).done,
      true,
    );
  });
  await t.test(
    "only the assigned pair sees messages, sender derived from session",
    async () => {
      await work(db, id(2), {
        type: "message",
        body: "Ready",
        sender_id: id(1),
        recipient_id: id(3),
      });
      assert.equal((await work(db, id(1))).messages.at(-1).body, "Ready");
      assert.equal((await work(db, id(2))).messages.at(-1).mine, true);
      assert.deepEqual((await work(db, id(3))).messages, []);
      await assert.rejects(work(db, id(3), { type: "message", body: "Hello" }));
      await assert.rejects(
        work(db, id(2), { type: "message", body: " ".repeat(10) }),
      );
    },
  );
  await t.test(
    "SQL rejects unauthorized recipient and role edits",
    async () => {
      await assert.rejects(
        asUser(db, id(2), (tx) =>
          tx.query(
            "insert into maxx.messages(org_id,sender_id,recipient_id,body) values ($1,$2,$3,'No')",
            [id(10), id(2), id(3)],
          ),
        ),
        { code: "42501" },
      );
      await assert.rejects(
        asUser(db, id(2), (tx) =>
          tx.query("update maxx.tasks set category='brief'"),
        ),
        { code: "42501" },
      );
    },
  );
  await t.test("deactivation removes messaging contact", async () => {
    await db.query(
      "update maxx.memberships set active=false where user_id=$1",
      [id(2)],
    );
    await assert.rejects(work(db, id(2)));
    await assert.rejects(work(db, id(1), { type: "message", body: "Hello" }));
  });
});
