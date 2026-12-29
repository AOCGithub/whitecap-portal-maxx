import { test } from "node:test";
import assert from "node:assert/strict";
import { routeCap } from "../scripts/cap.mjs";
import { answerTopic } from "../app/guide.mjs";
const reply = (topics) =>
  Response.json({
    status: "completed",
    output: [
      {
        type: "message",
        role: "assistant",
        content: [{ type: "output_text", text: JSON.stringify({ topics }) }],
      },
    ],
  });
test("Only question and fixed configuration go to OpenAI", async () => {
  let sent;
  const question = "When do I start and who can I contact?";
  const result = await routeCap(
    question,
    "private-actor",
    "fake-key",
    async (url, options) => {
      sent = { url, ...options };
      return reply(["kickoff", "contact"]);
    },
  );
  assert.deepEqual(result, ["kickoff", "contact"]);
  assert.equal(sent.url, "https://api.openai.com/v1/responses");
  assert.equal(sent.redirect, "error");
  const body = JSON.parse(sent.body);
  assert.equal(body.store, false);
  assert.equal(body.input, question);
  assert.equal(body.tools, undefined);
  assert.equal(body.text.format.strict, true);
  assert.doesNotMatch(sent.body, /private-actor|fake-key/);
});
test("Invalid output and provider failures keep the local path", async () => {
  for (const request of [
    () => reply(["https://example.org"]),
    () => reply(["next", "training", "contact"]),
    () => Response.json({ status: "incomplete" }),
    () => new Response("", { status: 429 }),
    () => {
      throw Error("network");
    },
  ])
    assert.equal(
      await routeCap("Who is my contact?", "failures", "fake", request),
      null,
    );
});
test("Skip common sensitive inputs, missing keys and excess requests", async () => {
  let calls = 0;
  const send = () => {
    calls++;
    return reply(["contact"]);
  };
  for (const q of [
    "my password",
    "sk-sample",
    "person@example.org",
    "https://example.org",
    "123456",
    "x".repeat(181),
  ])
    assert.equal(await routeCap(q, "private", "fake", send), null);
  await routeCap("next", "private", "", send);
  assert.equal(calls, 0);
  for (let i = 0; i < 7; i++) await routeCap("next", "limited", "fake", send);
  assert.equal(calls, 6);
});
test("Even a valid model topic cannot select the opposite role's answer", () => {
  const data = { tasks: [], seats: [], resources: [] };
  for (const [employee, topic] of [
    [true, "hiring"],
    [true, "discovery"],
    [false, "training"],
    [false, "kickoff"],
    [false, "prepare"],
  ])
    assert.match(answerTopic(topic, employee, data).text, /couldn’t verify/);
});
